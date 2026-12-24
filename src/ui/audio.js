// 音はその場で作る（WebAudio）。山の牧場の音：カウベル・アルプホルン・ツィター・手回しオルガンの3拍子、犬と羊の声、静電気。
// 音量は効果音（volume）と、流れる音（bgm）の2本。
let ctx = null; let fx = null; let bg = null; let bgF = null; let noise = null; let set = { volume: 0.6, bgm: 0.45, mute: false };
const N = (m) => 440 * 2 ** ((m - 69) / 12); const R = (a, b) => a + Math.random() * (b - a);
export function setAudio(o) { set = { ...set, ...o }; if (fx) fx.gain.value = set.mute ? 0 : set.volume * 0.9; if (bg) bg.gain.value = set.mute ? 0 : set.bgm * 0.55; }
export function wake() {
  if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; use(new AC()); }
  if (ctx.state === 'suspended') ctx.resume();
}
// 音の測り（tools/sound.mjs）は、録音用の入れ物を渡して同じ音を作る
export function use(c) { ctx = c; const co = ctx.createDynamicsCompressor(); co.threshold.value = -14; co.ratio.value = 5; co.connect(ctx.destination); fx = ctx.createGain(); fx.connect(co); bg = ctx.createGain(); bgF = ctx.createBiquadFilter(); bgF.type = 'lowpass'; bgF.frequency.value = 9000; bgF.connect(bg); bg.connect(co); const n = ctx.sampleRate * 1.5; noise = ctx.createBuffer(1, n, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; setAudio(set); }
export const ready = () => !!ctx && (ctx.state === 'running' || 'startRendering' in ctx);
function env(out, t, a, d, v) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g; }
function osc(out, type, f, t, a, d, v, to = 0, tt = 0) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + (tt || a + d)); o.connect(env(out, t, a, d, v)); o.start(t); o.stop(t + a + d + 0.05); return o; }
function hiss(out, t, a, d, v, type, f, q = 1, to = 0) { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + a + d); b.Q.value = q; s.connect(b); b.connect(env(out, t, a, d, v)); s.start(t, Math.random()); s.stop(t + a + d + 0.05); }
// ---- 楽器 ----
const bell = (out, t, m, v) => { const f = N(m); osc(out, 'square', f, t, 0.001, 0.09, v * 0.25); osc(out, 'sine', f, t, 0.001, 0.38, v); osc(out, 'sine', f * 1.48, t, 0.001, 0.24, v * 0.6); osc(out, 'sine', f * 2.63, t, 0.001, 0.12, v * 0.35); }; // カウベル
const zither = (out, t, m, v, d = 0.9) => { const f = N(m); osc(out, 'triangle', f, t, 0.002, d, v); osc(out, 'sine', f * 2.003, t, 0.001, d * 0.5, v * 0.45); osc(out, 'sine', f * 3.01, t, 0.001, d * 0.2, v * 0.25); };
const horn = (out, t, m, d, v) => { const f = N(m); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.09); g.gain.setValueAtTime(v * 0.9, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * 3.4, t + 0.14); g.connect(out); lp.connect(g); for (const [ty, k, q] of [['sawtooth', 1, 0.5], ['sine', 1, 0.8], ['sine', 2, 0.25]]) { const o = ctx.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f * k * 0.985, t); o.frequency.linearRampToValueAtTime(f * k, t + 0.07); const a = ctx.createGain(); a.gain.value = q; o.connect(a); a.connect(lp); o.start(t); o.stop(t + d + 0.05); } };
const organ = (out, t, ms, d, v) => { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2100; lp.connect(env(out, t, 0.018, d, v)); for (const m of ms) for (const dt of [-6, 6]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = N(m); o.detune.value = dt; const g = ctx.createGain(); g.gain.value = 0.2; o.connect(g); g.connect(lp); o.start(t); o.stop(t + d + 0.1); } };
const voice = (out, t, f0, f1, d, v, forms, trem = 0) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + d); const e = env(out, t, 0.03, d, v); const am = ctx.createGain(); am.gain.value = 1; if (trem) { const l = ctx.createOscillator(); l.frequency.value = trem; const lg = ctx.createGain(); lg.gain.value = 0.55; l.connect(lg); lg.connect(am.gain); l.start(t); l.stop(t + d + 0.1); } am.connect(e); for (const [f, q, g] of forms) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const gg = ctx.createGain(); gg.gain.value = g; o.connect(b); b.connect(gg); gg.connect(am); } o.start(t); o.stop(t + d + 0.1); };
const baa = (t, k = 1, v = 0.5) => voice(fx, t, 300 * k, 262 * k, R(0.32, 0.5), v, [[760 * k ** 0.5, 5, 1.5], [1350 * k ** 0.5, 7, 1.1], [2500, 8, 0.4]], R(19, 25)); // めえ
const wan = (t, k = 1, v = 0.8) => { voice(fx, t, 330 * k, 520 * k, 0.05, v * 0.7, [[700, 3, 1.4], [1500, 4, 0.9]]); voice(fx, t + 0.05, 520 * k, 190 * k, 0.13, v, [[850, 3, 1.6], [1700, 4, 1]]); hiss(fx, t + 0.03, 0.01, 0.07, v * 0.25, 'bandpass', 1500, 1.2); }; // ワン
const SC = [0, 2, 4, 7, 9]; const up = (i, base = 55) => base + 12 * Math.floor(i / 5) + SC[((i % 5) + 5) % 5];
let last = {}; const gate = (k, ms) => { const t = performance.now(); if (t - (last[k] ?? -1e9) < ms) return false; last[k] = t; return true; };
export const DOGV = { collie: 1, shiba: 1.22, corgi: 1.1, samoyed: 0.82 };
// ---- 鳴らす音の表 ----
export const SOUNDS = {
  cow: ({ i = 0 }) => bell(fx, ctx.currentTime, up([0, 2, 4, 2][i % 4], 72), 0.2), // 走る犬の、金のカウベル
  tap: () => { const t = ctx.currentTime; osc(fx, 'triangle', 620, t, 0.001, 0.07, 0.35, 420); hiss(fx, t, 0.001, 0.02, 0.2, 'highpass', 2500); }, // 木の板
  go: () => { const t = ctx.currentTime; [55, 62, 67, 71].forEach((m, i) => horn(fx, t + i * 0.14, m, i === 3 ? 0.9 : 0.2, 0.3)); wan(t + 0.62, 1, 0.5); },
  hold: () => { const t = ctx.currentTime; hiss(fx, t, 0.1, 0.3, 0.16, 'bandpass', 700, 1, 2200); bell(fx, t, 79, 0.12); },
  stage: ({ n = 0, over = 0 }) => { const t = ctx.currentTime; const m = up(Math.min(24, n), 50); zither(fx, t, m, 0.42, 0.45); zither(fx, t + 0.05, m + (over ? 7 : 12), over ? 0.34 : 0.16, 0.4); if (over) osc(fx, 'square', N(m + 12), t, 0.002, 0.08, 0.06); },
  full: () => { const t = ctx.currentTime; bell(fx, t, 84, 0.3); bell(fx, t + 0.09, 91, 0.26); },
  creak: () => { if (!gate('creak', 500)) return; const t = ctx.currentTime; for (let i = 0; i < 9; i++) osc(fx, 'sawtooth', R(150, 260) + i * 14, t + i * R(0.028, 0.045), 0.002, 0.03, 0.17); baa(t + 0.12, 1.35, 0.3); },
  topple: ({ n = 6 }) => { const t = ctx.currentTime; for (let i = 0; i < Math.min(12, 4 + n / 6); i++) osc(fx, 'sine', R(120, 200), t + i * 0.055, 0.002, 0.12, 0.42, 60); hiss(fx, t, 0.02, 0.6, 0.3, 'lowpass', 900, 0.7, 200); for (let i = 0; i < 3; i++) baa(t + 0.1 + i * 0.13, R(0.9, 1.5), 0.4); },
  bark: ({ dog, v = 0.8 }) => wan(ctx.currentTime, DOGV[dog] ?? 1, v),
  // 下から上へ、羊の数だけ音がのぼる
  zap: ({ dur, n, dog }) => { const t = ctx.currentTime; wan(t, DOGV[dog] ?? 1, 0.9); const k = Math.min(26, Math.max(5, n)); for (let i = 0; i < k; i++) { const at = t + 0.03 + (i / k) * dur; zither(fx, at, up(i + Math.max(0, 14 - Math.round(k / 2)), 48), 0.2 + 0.2 * (i / k), 0.25); if (i % 2) hiss(fx, at, 0.001, 0.025, 0.16, 'highpass', 4200); } hiss(fx, t, dur, 0.05, 0.13, 'bandpass', 500, 2, 5200); },
  bolt: ({ V = 100, rec }) => { const t = ctx.currentTime; const k = Math.min(1, 0.45 + Math.log10(1 + V) * 0.07); hiss(fx, t, 0.001, 0.12, 0.9 * k, 'highpass', 1800); hiss(fx, t, 0.004, 0.5 + k * 0.7, 0.85 * k, 'lowpass', 2600, 0.6, 120); osc(fx, 'sine', 130, t, 0.002, 0.5, 0.8 * k, 38); const ch = rec ? [55, 62, 67, 71, 74, 79] : [55, 62, 67, 71]; ch.forEach((m, i) => zither(fx, t + 0.05 + i * 0.03, m, 0.24, 1.2)); },
  pop: ({ n = 0, count = 2, big = 0 }) => { const t = ctx.currentTime; const b = Math.min(15, n * 2); osc(fx, 'sine', 210, t, 0.002, 0.16, 0.6, 520); hiss(fx, t, 0.002, 0.2, 0.35, 'bandpass', 900, 0.8, 2600); for (let i = 0; i < Math.min(5, count); i++) bell(fx, t + 0.04 + i * 0.055, up(b + i, 67), 0.26); if (big) [43, 50, 55, 59, 62].forEach((m) => horn(fx, t + 0.1, m + 12, 1.3, 0.16)); },
  hurt: () => { const t = ctx.currentTime; osc(fx, 'sine', 190, t, 0.002, 0.24, 0.5, 90); hiss(fx, t, 0.002, 0.16, 0.25, 'lowpass', 800); },
  boing: ({ v = 6 }) => { if (!gate('boing', 45)) return; const t = ctx.currentTime; const f = R(230, 340); osc(fx, 'sine', f, t, 0.003, 0.17, 0.2 + Math.min(0.2, v * 0.012), f * 1.7, 0.09); if (Math.random() < 0.22) baa(t + 0.03, R(0.9, 1.5), 0.24); },
  baa: () => baa(ctx.currentTime, R(0.85, 1.4), 0.24),
  wolf: () => { const t = ctx.currentTime; const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(240, t); o.frequency.linearRampToValueAtTime(520, t + 0.4); o.frequency.setValueAtTime(520, t + 0.9); o.frequency.linearRampToValueAtTime(330, t + 1.5); const v = ctx.createOscillator(); v.frequency.value = 5.5; const vg = ctx.createGain(); vg.gain.value = 9; v.connect(vg); vg.connect(o.frequency); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + 0.35); g.gain.linearRampToValueAtTime(0.0001, t + 1.55); o.connect(g); g.connect(fx); o.start(t); v.start(t); o.stop(t + 1.6); v.stop(t + 1.6); },
  grab: () => { const t = ctx.currentTime; baa(t, 1.6, 0.7); baa(t + 0.3, 1.7, 0.6); },
  save: () => { const t = ctx.currentTime; wan(t, 1.1, 0.7); [67, 71, 74, 79].forEach((m, i) => zither(fx, t + 0.08 + i * 0.06, m, 0.36, 0.4)); },
  shoo: () => { const t = ctx.currentTime; wan(t, 1, 0.8); voice(fx, t + 0.14, 700, 420, 0.2, 0.4, [[1100, 4, 1.4], [2100, 5, 0.8]]); },
  lost: () => { const t = ctx.currentTime; baa(t, 1.2, 0.35); [62, 58, 55].forEach((m, i) => horn(fx, t + 0.1 + i * 0.2, m, 0.24, 0.2)); },
  convert: () => { const t = ctx.currentTime; voice(fx, t, 520, 900, 0.22, 0.5, [[1000, 4, 1.4], [2000, 5, 0.8]], 34); [59, 66, 71, 78].forEach((m, i) => zither(fx, t + 0.2 + i * 0.05, m, 0.36, 0.5)); },
  mark: () => { const t = ctx.currentTime; for (let i = 0; i < 4; i++) osc(fx, 'triangle', N(74 + i * 2), t + i * 0.36, 0.004, 0.15, 0.24); },
  thunder: () => { const t = ctx.currentTime; hiss(fx, t, 0.001, 0.1, 0.8, 'highpass', 1500); hiss(fx, t, 0.01, 1.3, 0.8, 'lowpass', 1500, 0.6, 90); },
  boss: () => { const t = ctx.currentTime; hiss(fx, t, 0.5, 1.6, 0.5, 'lowpass', 400, 0.7, 90); [[31, 0, 1.4], [38, 0.5, 1.2], [37, 1.6, 1.8]].forEach(([m, a, d]) => horn(fx, t + a, m + 12, d, 0.42)); },
  gustwarn: () => { const t = ctx.currentTime; hiss(fx, t, 0.9, 0.7, 0.2, 'bandpass', 500, 3, 1300); }, gust: () => hiss(fx, ctx.currentTime, 0.4, 3, 0.36, 'bandpass', 600, 1.4, 1500),
  stamp: ({ n = 0 }) => { const t = ctx.currentTime; osc(fx, 'sine', 150, t, 0.001, 0.12, 0.8, 70); hiss(fx, t, 0.001, 0.05, 0.4, 'lowpass', 1800); [0, 4, 7, 12].forEach((m, i) => bell(fx, t + 0.12 + i * 0.08, 72 + n * 2 + m, 0.3)); },
  over: () => { const t = ctx.currentTime; [[55, 0, 0.5], [59, 0.45, 0.5], [62, 0.9, 0.5], [67, 1.35, 1.8], [59, 1.35, 1.8]].forEach(([m, a, d]) => horn(fx, t + a, m, d, 0.24)); for (let i = 0; i < 5; i++) bell(fx, t + 1.5 + i * 0.2, 79 + [0, 4, 7, 4, 12][i], 0.12); },
  count: ({ n = 0 }) => zither(fx, ctx.currentTime, up(n, 60), 0.25, 0.18),
};
// 音ごとの大きさの直し（tools/sound.mjs で測って決めた）。よく鳴る音と危ない合図が、当たった音に負けないように
const TRIM = { tap: 4, hold: 4.5, stage: 1.7, creak: 2.6, hurt: 3.6, boing: 1.8, baa: 2, mark: 2.4, thunder: 3.4, gustwarn: 5, gust: 2.4, count: 2.4, grab: 1.5 }; const trims = {};
export function play(kind, o = {}) { if (!ready() || set.mute || !SOUNDS[kind]) return; const main = fx; if (TRIM[kind]) { const g = trims[kind]; if (g?.context === ctx) fx = g; else { fx = trims[kind] = ctx.createGain(); fx.gain.value = TRIM[kind]; fx.connect(main); } } SOUNDS[kind](o); fx = main; }
// ---- 積んでいる間のうなり（電気の量で高くなる） ----
let hum = null;
export function charge(on, k = 0, over = false) {
  if (!ready()) return; const t = ctx.currentTime;
  if (on && !hum) { const o = ctx.createOscillator(); o.type = 'sawtooth'; const o2 = ctx.createOscillator(); o2.type = 'square'; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5; const g = ctx.createGain(); g.gain.value = 0.0001; o.connect(f); o2.connect(f); f.connect(g); g.connect(fx); o.start(); o2.start(); hum = { o, o2, f, g }; bgF.frequency.cancelScheduledValues(t); bgF.frequency.setTargetAtTime(700, t, 0.15); }
  if (hum && on) { const p = 55 * 2 ** (k * 1.5); hum.o.frequency.setTargetAtTime(p, t, 0.08); hum.o2.frequency.setTargetAtTime(p * (over ? 1.5 : 2.005), t, 0.08); hum.f.frequency.setTargetAtTime(240 + 1500 * k, t, 0.08); hum.g.gain.setTargetAtTime(0.045 + 0.05 * k, t, 0.1); if (Math.random() < 0.05 + k * 0.25) hiss(fx, t, 0.001, 0.018, 0.09 + 0.13 * k, 'highpass', R(3000, 6500)); }
  if (hum && !on) { hum.g.gain.setTargetAtTime(0.0001, t, 0.03); hum.o.stop(t + 0.25); hum.o2.stop(t + 0.25); hum = null; bgF.frequency.setTargetAtTime(9000, t, 0.25); }
}
// ---- 流れる音：3拍子。時刻で楽器と調子が変わる ----
// 旋律は [音, 拍]。A と B を、時刻ごとに違う楽器で
const A = [[74, 2], [71, 1], [67, 2], [69, 1], [71, 1], [72, 1], [74, 1], [76, 3], [74, 2], [71, 1], [69, 2], [71, 1], [72, 1], [71, 1], [69, 1], [67, 3]];
const B = [[79, 2], [78, 1], [76, 2], [74, 1], [76, 1], [74, 1], [71, 1], [74, 3], [72, 2], [76, 1], [71, 2], [74, 1], [69, 1], [71, 1], [66, 1], [67, 3]];
const CH = { A: ['G', 'G', 'G', 'C', 'G', 'D', 'D', 'G'], B: ['G', 'C', 'C', 'G', 'C', 'G', 'D', 'G'] }; const NT = { G: [43, [59, 62, 67]], C: [48, [60, 64, 67]], D: [50, [57, 62, 66]], Em: [40, [59, 64, 67]], Am: [45, [60, 64, 69]], B7: [47, [57, 63, 66]] };
const EV = { G: 'Em', C: 'Am', D: 'B7' };
let seq = null; export const music = { mode: 'off' };
export function setMusic(mode) { if (music.mode === mode) return; music.mode = mode; }
export function tick() {
  if (!ready() || document.hidden) return; const t = ctx.currentTime; if (music.mode === 'off') { seq = null; return; } if (!seq || seq.at < t - 0.5) seq = { at: t + 0.1, bar: 0 };
  while (seq.at < t + 0.35) { const m = music.mode; const bpm = { title: 126, map: 112, morning: 120, day: 144, eve: 116, storm: 168, night: 100 }[m] ?? 126; const b = 60 / bpm; bar(seq.at, b, seq.bar, m); seq.at += b * 3; seq.bar++; }
}
function bar(t, b, i, m) {
  const part = Math.floor(i / 8) % 4; const P = part === 1 || part === 2 ? 'B' : 'A'; const k = i % 8; const dark = m === 'eve' || m === 'storm'; const name = dark && Math.floor(i / 8) % 2 === 0 ? EV[CH[P][k]] : CH[P][k]; const [bass, ch] = NT[name]; const o = bgF;
  // 伴奏
  if (m === 'storm') { for (let j = 0; j < 6; j++) osc(o, 'sawtooth', N(bass - 12 + (j % 2 ? 7 : 0)), t + (j * b) / 2, 0.004, b * 0.38, 0.13); if (k % 2 === 0) horn(o, t, bass + 12, b * 2.6, 0.14); organ(o, t + b * 2, ch, b * 0.3, 0.09); } else {
    osc(o, 'triangle', N(bass), t, 0.006, b * 1.1, m === 'morning' ? 0.24 : 0.36); if (m !== 'morning' || i >= 8) for (const q of [1, 2]) (m === 'eve' || m === 'night' ? (tt) => ch.forEach((c, j) => zither(o, tt + j * 0.02, c, 0.07, 0.6)) : (tt) => organ(o, tt, ch, b * 0.42, 0.1))(t + b * q); }
  // 旋律：その小節に始まる音だけ
  let at = 0; for (const [n, d] of P === 'A' ? A : B) { if (at >= k * 3 && at < k * 3 + 3) { const tt = t + (at - k * 3) * b; const nn = dark && [71, 78, 66].includes(n) && name !== 'B7' ? n : n; const rest = Math.floor(i / 8) % 5 === 4; if (!rest) { if (m === 'morning' || m === 'title') horn(o, tt, nn - 12, d * b * 0.95, 0.17); else if (m === 'storm') { horn(o, tt, nn - 12, d * b * 0.9, 0.16); } else if (m === 'night') zither(o, tt, nn, 0.15, 1.4); else { zither(o, tt, nn, 0.2, 0.7); if (m === 'day' && P === 'B') organ(o, tt, [nn], d * b * 0.85, 0.12); } } } at += d; }
  if ((m === 'morning' || m === 'day' || m === 'title' || m === 'map') && k % 4 === 3) { bell(o, t + b * R(0.8, 1), 79, 0.06); bell(o, t + b * R(1.7, 2), 74, 0.05); }
}
