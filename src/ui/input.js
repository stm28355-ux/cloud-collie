// 操作：キーボード（＋マウス）・指・コントローラー。どれも同じ形に直す：画面の上での向き（x, y）と、押しているか（hold）。
const down = new Set(); const mouse = { l: false, r: false, x: 0, y: 0 };
export const state = { device: globalThis.matchMedia?.('(hover: none) and (pointer: coarse)').matches ? 'touch' : 'keys', enabled: false };
export const cam = { yaw: 0, pitch: 0 }; // 目を回した量（読む側が 0 に戻す）
export const on = { any: null, menu: null };
export const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 }; let press = null;
const HOLD = ['Space', 'KeyJ', 'Enter', 'KeyZ']; const MOVE = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const has = (...l) => l.some((k) => down.has(k));
let latch = 0; // 1コマより短い押しを落とさない
export const clear = () => { down.clear(); mouse.l = mouse.r = false; stick.id = press = null; latch = 0; };
export function start(cv) {
  addEventListener('keydown', (e) => {
    if (!state.enabled) return; if (HOLD.includes(e.code) || MOVE.includes(e.code)) e.preventDefault(); if (e.repeat) return;
    down.add(e.code); state.device = 'keys'; if (HOLD.includes(e.code)) latch = 2; on.any?.(e.code);
  });
  addEventListener('keyup', (e) => down.delete(e.code)); addEventListener('blur', clear); document.addEventListener('visibilitychange', () => document.hidden && clear());
  addEventListener('contextmenu', (e) => { if (state.enabled) e.preventDefault(); });
  cv.addEventListener('pointerdown', (e) => {
    if (!state.enabled) return; e.preventDefault();
    if (e.pointerType === 'touch') { state.device = 'touch'; if (e.clientX < innerWidth * 0.5) { if (stick.id === null) Object.assign(stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }); } else if (press === null) { press = e.pointerId; latch = 2; } try { cv.setPointerCapture(e.pointerId); } catch { /* なし */ } on.any?.('touch'); return; }
    mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 0) { mouse.l = true; latch = 2; if (state.device === 'touch') state.device = 'keys'; } if (e.button === 2) mouse.r = true; on.any?.('mouse');
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') { if (e.pointerId === stick.id) { stick.x = e.clientX; stick.y = e.clientY; const dx = stick.x - stick.x0; const dy = stick.y - stick.y0; const d = Math.hypot(dx, dy); if (d > 64) { stick.x0 = stick.x - (dx / d) * 64; stick.y0 = stick.y - (dy / d) * 64; } } return; }
    if (mouse.r) { cam.yaw -= (e.clientX - mouse.x) * 0.006; cam.pitch += (e.clientY - mouse.y) * 0.003; } mouse.x = e.clientX; mouse.y = e.clientY;
  });
  const up = (e) => { if (e.pointerType === 'touch') { if (e.pointerId === stick.id) stick.id = null; if (e.pointerId === press) press = null; return; } if (e.button === 0 || e.type === 'pointercancel') mouse.l = false; if (e.button === 2 || e.type === 'pointercancel') mouse.r = false; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
let was = {}; let padOn = null;
export function read(dt) {
  const o = { x: 0, y: 0, hold: false }; if (!state.enabled) return o;
  o.x = (has('ArrowRight', 'KeyD') ? 1 : 0) - (has('ArrowLeft', 'KeyA') ? 1 : 0); o.y = (has('ArrowDown', 'KeyS') ? 1 : 0) - (has('ArrowUp', 'KeyW') ? 1 : 0); o.hold = has(...HOLD) || mouse.l || press !== null || latch > 0; if (latch) latch--;
  cam.yaw += ((has('KeyQ') ? 1 : 0) - (has('KeyE') ? 1 : 0)) * 2.2 * dt;
  if (stick.id !== null) { const dx = stick.x - stick.x0; const dy = stick.y - stick.y0; const d = Math.hypot(dx, dy); if (d > 7) { const k = Math.min(1, (d - 4) / 38) / d; o.x = dx * k; o.y = dy * k; } }
  const g = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected);
  if (g) { const b = (i) => !!g.buttons[i]?.pressed; const [ax = 0, ay = 0, rx = 0, ry = 0] = g.axes; const m = Math.hypot(ax, ay); if (m > 0.35 || g.buttons.some((q) => q.pressed)) state.device = 'pad';
    if (state.device === 'pad') { if (m > 0.22) { o.x = ax; o.y = ay; } if (b(14)) o.x = -1; if (b(15)) o.x = 1; if (b(12)) o.y = -1; if (b(13)) o.y = 1; o.hold ||= b(0) || b(1) || b(7) || b(5); if (Math.abs(rx) > 0.2) cam.yaw -= rx * 2.4 * dt; if (Math.abs(ry) > 0.2) cam.pitch += ry * 0.9 * dt; if (b(9) && !was[9]) on.menu?.(); was = { 9: b(9) }; } padOn = g; }
  return o;
}
export const buzz = (s, ms) => { if (state.device === 'pad') padOn?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s * 0.6 })?.catch?.(() => {}); else if (state.device === 'touch') navigator.vibrate?.(Math.round(ms * s * 0.35)); };
// 入力を小さい番号に直す（同じ番号の列を入れれば、同じ回が組み立て直せる）。0 = 止まる、1〜192 = 64向き×3段の強さ。押しは +200
export function encode(x, z, hold) { const m = Math.min(1, Math.hypot(x, z)); const l = m < 0.12 ? 0 : m < 0.5 ? 1 : m < 0.85 ? 2 : 3; const a = ((Math.round((Math.atan2(z, x) / (Math.PI * 2)) * 64) % 64) + 64) % 64; return (l ? 1 + a * 3 + (l - 1) : 0) + (hold ? 200 : 0); }
export function decode(c) { const hold = c >= 200; const n = hold ? c - 200 : c; if (!n) return { x: 0, z: 0, hold }; const a = (Math.floor((n - 1) / 3) / 64) * Math.PI * 2; const l = [0.34, 0.68, 1][(n - 1) % 3]; return { x: Math.cos(a) * l, z: Math.sin(a) * l, hold }; }
