// 遊んでいる間の画面：上に稜線の時計、下に電気の数字、雲の影に道しるべの札。欄や帯は置かない。
import { ridge, ridgeY, RIDGE } from './art.js';
import { big, steps, mult } from './format.js';
import { LEN, preview, hillAt, under } from '../core/sim.js';
const $ = (s, r = document) => r.querySelector(s); const root = $('#hud');
let P = {}; let tags = []; const memo = new Map(); let signT = 0; let signKey = '';
const text = (el, v) => { if (memo.get(el) !== v) { memo.set(el, v); el.textContent = v; } };
export function build(portraits) {
  P = portraits; root.innerHTML = `<div id="ridge">${ridge(0.753)}</div><div id="bestBox"><small>きょうの一発</small><b id="best">0</b></div>
  <button id="pause" data-act="pause" aria-label="ひと休み"><i></i><i></i></button><div id="tags"></div><div id="pops"></div><div id="sign"><span></span></div>
  <div id="volt"><div id="goal"><i></i><img alt=""><b></b></div><div id="formula"><span id="fS"></span><i>×</i><span id="fN"></span><em>段</em><span id="fM"></span></div><b id="num">0</b></div>
  <div id="stick"><i></i></div><div id="press"><svg viewBox="0 0 48 48"><path d="M27 5L11 27h10l-4 17 19-24H25l6-15z"/></svg></div>`;
  tags = Array.from({ length: 10 }, () => { const e = document.createElement('div'); e.className = 'tag'; e.innerHTML = '<img alt=""><b></b>'; $('#tags').append(e); return { e, img: $('img', e), b: $('b', e) }; }); $('#press').dataset.act = 'press-guide';
}
export const el = (id) => document.getElementById(id);
// 道しるべの1行。key が変わった時だけ出し直す
export function sign(key, html, hold = 0) { if (hold) signT = hold; else if (signT > 0 && key !== signKey) return; const s = el('sign'); if (key === signKey) return; signKey = key; s.classList.toggle('on', !!html); if (html) { s.firstElementChild.innerHTML = html; s.classList.remove('hop'); void s.offsetWidth; s.classList.add('hop'); } }
export function pop(x, y, html, cls = '') { const e = document.createElement('div'); e.className = `pop ${cls}`; e.innerHTML = html; e.style.left = `${Math.max(60, Math.min(innerWidth - 60, x))}px`; e.style.top = `${Math.max(70, Math.min(innerHeight - 150, y))}px`; el('pops').append(e); setTimeout(() => e.remove(), 1500); if (el('pops').children.length > 14) el('pops').firstChild.remove(); }
export function boom(V, rec) { const n = el('volt'); n.classList.remove('boom', 'rec'); void n.offsetWidth; n.classList.add('boom'); if (rec) n.classList.add('rec'); text(el('num'), big(V)); }
let boomT = 0; export const setBoom = (t) => { boomT = t; };
export function reset() { signKey = ''; signT = 0; boomT = 0; el('sign')?.classList.remove('on'); if (el('pops')) el('pops').innerHTML = ''; el('volt')?.classList.remove('boom', 'rec', 'risk'); }
const bossMark = (w) => { const u = w.bossAt / LEN; const g = root.querySelector('.rgBoss'); if (memo.get(g) !== u) { memo.set(g, u); g.setAttribute('transform', `translate(${u * 600},${ridgeY(u) - 14})`); } };
export function update(dt, w, view, pw) {
  bossMark(w);
  signT = Math.max(0, signT - dt); boomT = Math.max(0, boomT - dt);
  const u = Math.min(1, w.t / LEN); const sx = u * 600; const sy = ridgeY(u); const sun = el('sun'); sun.setAttribute('transform', `translate(${sx.toFixed(1)},${(sy - 3).toFixed(1)})`); sun.classList.toggle('moon', w.t > 247); sun.classList.toggle('late', w.t > LEN - 20);
  const d = `M${RIDGE.filter((p) => p[0] < sx).map((p) => p.join(',')).join('L')}L${sx.toFixed(1)},${sy.toFixed(1)}`; el('rgDone').setAttribute('d', d);
  text(el('best'), big(w.best));
  // 下の数字
  const V = el('volt'); let risk = false; const f = el('formula');
  if (w.mode === 'hold') { const p = preview(w); if (w.D.base) p.volts = Math.round((p.sum + (w.hold.dog ?? 0)) * p.step * p.mul); text(el('num'), big(p.volts, true)); goal(under(w), p.volts); text(el('fS'), big(p.sum + (w.D.base ? w.hold.dog ?? 0 : 0))); text(el('fN'), steps(p.step)); text(el('fM'), p.mul > 1 ? mult(p.mul) : ''); f.classList.add('on'); V.classList.remove('idle', 'boom', 'rec'); risk = w.hold.lay.layers > Math.floor(w.hold.safe); w.pv = p; } else if (w.mode === 'zap') { const z = w.zap; const n = z.res.steps.length; const i = Math.min(n - 1, Math.floor((z.t / z.dur) * n)); text(el('num'), big(z.res.steps[Math.max(0, i)].sum * z.res.step * z.res.mul, true)); V.classList.remove('idle'); } else if (boomT <= 0) { text(el('num'), big(pw)); f.classList.remove('on'); goal(null); V.classList.add('idle'); V.classList.remove('boom', 'rec'); }
  V.classList.toggle('risk', risk);
  // 雲の札：影の、目から遠い側のふちに立てる
  const list = w.clouds.filter((c) => !c.dead && Math.hypot(c.x, c.z) < w.pl.R + (c.boss ? 8 : 3)); const cam = view.cam.position; let i = 0; const at = []; const cur = w.mode === 'free' ? under(w, w.dog.x, w.dog.z) : under(w); const best = nearest(w, pw);
  for (const c of list.filter((q) => w.mode === 'free' || q !== cur).sort((a, b) => Math.hypot(a.x - w.G.x, a.z - w.G.z) - Math.hypot(b.x - w.G.x, b.z - w.G.z)).slice(0, w.mode === 'free' ? 8 : 4)) {
    const dx = c.x - cam.x; const dz = c.z - cam.z; const q = Math.hypot(dx, dz) || 1; const r = c === cur && w.mode !== 'free' ? 0 : c.R + 0.9; const x = c.x + (dx / q) * r; const z = c.z + (dz / q) * r; const R = w.pl.R; const l = Math.hypot(x, z); const k = l > R ? R / l : 1; let p = view.project(x * k, w.pl.h(x * k, z * k) + 0.7, z * k); const t = tags[i]; const ok = pw >= c.need; let edge = false;
    const M = 46; if (!p || p.x < M || p.x > innerWidth - M - 30 || p.y > innerHeight - 40 || p.y < 84) { if (c !== best || w.mode !== 'free') continue; edge = true; const a = Math.atan2(dx, dz) - Math.atan2(-Math.sin(view.yaw), -Math.cos(view.yaw)); const s = Math.sin(a); p = { x: -Math.sign(s) > 0 ? innerWidth - M - 14 : M + 14, y: innerHeight * 0.45, r: s > 0 ? -1 : 1 }; }
    const Z = innerWidth >= 1640 && innerHeight >= 860 ? 1.28 : 1; /* style.css の「大きい画面」と同じ */ for (let k2 = 0; k2 < 4; k2++) for (const [ax, ay] of at) if (Math.abs(ax - p.x) < 92 * Z && Math.abs(ay - p.y) < 36 * Z) p.y = ay - 37 * Z; at.push([p.x, p.y]); i++; const s = edge ? 1 : Math.max(0.72, Math.min(1.12, 24 / q)); t.e.className = `tag on${ok ? ' ok' : ''}${c === cur ? ' cur' : ''}${c.boss ? ' boss' : ''}${edge ? (p.r > 0 ? ' er' : ' el') : ''}`; t.e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${s.toFixed(2)})`; if (memo.get(t.img) !== c.k) { memo.set(t.img, c.k); t.img.src = P[c.k] ?? ''; } text(t.b, big(c.need));
  }
  for (; i < 10; i++) if (tags[i].e.className !== 'tag') tags[i].e.className = 'tag';
  void hillAt;
}
// ねらう雲に、あとどれだけか
function goal(c, v) { const g = el('goal'); g.classList.toggle('on', !!c); if (!c) return; const im = g.children[1]; if (memo.get(im) !== c.k) { memo.set(im, c.k); im.src = P[c.k] ?? ''; } text(g.children[2], big(c.need)); g.firstElementChild.style.transform = `scaleX(${Math.min(1, v / c.need).toFixed(3)})`; g.classList.toggle('ok', v >= c.need); }
export function nearest(w, pw) { let b = null; let bd = 1e9; for (const c of w.clouds) { if (c.dead || c.need > pw || Math.hypot(c.x, c.z) > w.pl.R + 1) continue; const d = Math.hypot(c.x - w.G.x, c.z - w.G.z); if (d < bd) { bd = d; b = c; } } return b; }
export function touch(stick, press, on) { const s = el('stick'); const p = el('press'); if (!s) return; root.classList.toggle('touch', on); if (!on) return; const live = stick.id !== null; s.classList.toggle('on', live); if (live) { s.style.left = `${stick.x0}px`; s.style.top = `${stick.y0}px`; const dx = stick.x - stick.x0; const dy = stick.y - stick.y0; const d = Math.hypot(dx, dy) || 1; const k = Math.min(1, 42 / d); s.firstElementChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; } else { s.style.left = ''; s.style.top = ''; s.firstElementChild.style.transform = ''; } p.classList.toggle('on', press); }
