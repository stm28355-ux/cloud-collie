// 心臓部。1/60 秒ずつ進む世界（画面なし・種つき）。同じ種と同じ入力なら、同じ結果になる。
// 入力 inp = { x, z（進む向き・長さ1まで）, hold（押しているか） }。起きたことは w.ev に積む（画面と音が読む）。
import { KINDS, GROW, GROW_SIRO, FULL, SPIRE, FEAR } from './kinds.js';
import { layout, chain, firstBase, nextBase, safeOf, radius, DH } from './stack.js';
import { placeOf, grad, bowl } from './places.js';
import { rand } from './rng.js';
import { WEATHER } from './weather.js';
export const DT = 1 / 60; export const LEN = 300; export const MAXN = 130; export const BOSS_AT = 226;
export const DOGS = {
  collie: { speed: 8.8, stage: 1, safe: 0, base: 0 },
  shiba: { speed: 10.4, stage: 0.8, safe: 0, base: 0 }, // 足が速い・早く積む
  corgi: { speed: 8.2, stage: 1.05, safe: 1.6, base: 0 }, // くずれにくい
  samoyed: { speed: 8.4, stage: 1, safe: 0, base: 0.35 }, // 自分の毛でも電気がたまる
};
const G9 = 20; const TAU = Math.PI * 2;
const hyp = Math.hypot; const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const TIER = [{ m: 1, n: 2, R: 3.6 }, { m: 3.6, n: 3, R: 4.8 }, { m: 13, n: 5, R: 6.4 }];
export const needAt = (t) => 55 * (1 + t / 14) ** 2.15 * Math.exp((Math.max(0, t - 60) / 80) ** 1.15); // 始めはゆるく、昼から先は、群れののびと同じ形でふえる

export function newRun({ place = 'hinata', seed = 1, party = [], dog = 'collie', sky = 'hare' } = {}) {
  const pl = placeOf(place); const W = WEATHER[sky] ?? {};
  const w = { v: 1, place: pl.id, pl, seed, sky, W, party, bossAt: W.boss ?? BOSS_AT, rs: (seed * 7919 + 13) >>> 0, t: 0, mode: 'free', cool: 0, id: 1, dogK: dog, D: DOGS[dog] ?? DOGS.collie, dog: { x: 0, z: 3, y: 0, vx: 0, vz: 0, dir: Math.PI, a: 0 }, G: { x: 0, z: 0 }, C: { x: 0, z: 0 }, spin: 0, sheep: [], clouds: [], wolves: [], strikes: [], later: [], hold: null, zap: null, gust: null, boss: null, best: 0, sum: 0, shots: 0, pops: 0, maxStep: 0, maxChain: 0, wolvesIn: 0, topples: 0, lost: 0, extra: 0, kinds: {}, nextCloud: 5, nextNiji: W.niji?.[0] ?? 118, nextWolf: W.wolf?.[0] ?? pl.wolf, nextGust: 26, nextStrike: W.mark?.[0] ?? 1e9, over: false, ev: [], maxN: 0, wool: 1 };
  for (const k of ['siro', 'siro', 'siro', 'siro', 'siro', 'siro', ...party]) addSheep(w, k, { x: rnd(w, -3, 3), z: rnd(w, -3, 2), m: 'walk' });
  // 始めの空：すぐ近くに小さい雲、まわりに5つ
  cloud(w, { k: 'siro', tier: 0, x: 0.5, z: -8, slow: 0.35 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + rnd(w, -0.4, 0.4); cloud(w, { x: Math.cos(a) * rnd(w, 13, 27), z: Math.sin(a) * rnd(w, 13, 27), tier: i === 4 ? 1 : 0 }); }
  return w;
}
export function rnd(w, a = 0, b = 1) { const [v, s] = rand(w.rs); w.rs = s; return a + v * (b - a); }
const pick = (w, list) => { let t = rnd(w, 0, list.reduce((a, b) => a + b[1], 0)); for (const [k, n] of list) { t -= n; if (t <= 0) return k; } return list[list.length - 1][0]; };
const gy = (w, x, z) => w.pl.h(x, z);

export function addSheep(w, k, o = {}) {
  w.kinds[k] = (w.kinds[k] ?? 0) + 1;
  if (w.sheep.length >= MAXN) { // 満員：同じ種類の羊と1つになって、大きくなる（数の効き目はそのまま）
    w.extra++; w.maxN = Math.max(w.maxN, w.sheep.length + w.extra); const small = (kk) => w.sheep.reduce((b, s) => (s.k === kk && s.m !== 'held' && (!b || s.n < b.n) ? s : b), null); const join = (a, g, n) => { a.g += g; a.n += n; };
    const a = small(k); if (a) { join(a, w.wool, 1); w.ev.push({ e: 'merge', id: a.id, k }); return null; }
    const cnt = {}; for (const s of w.sheep) cnt[s.k] = (cnt[s.k] ?? 0) + 1; const kk = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0]; let out = w.sheep.findIndex((s) => s.k === kk && s.m !== 'held' && s.m !== 'slot'); if (cnt[kk] < 2) return null; if (out < 0) { w.later.push({ at: 0.4, late: k, x: o.x, y: o.y, z: o.z }); w.kinds[k]--; w.extra--; return null; } /* みんな塔にいる時は、少し待ってから */
    const [o1] = w.sheep.splice(out, 1); const b = small(kk); if (b) join(b, o1.g, o1.n);
  }
  const x = o.x ?? 0; const z = o.z ?? 0;
  const s = { id: w.id++, k, x, z, y: o.y ?? gy(w, x, z), vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0, dir: rnd(w, 0, TAU), q: 0, g: w.wool, n: 1, m: o.m ?? 'air', t: 0, hop: 1, slot: null, from: null, b: 0, ph: rnd(w) };
  w.sheep.push(s); w.maxN = Math.max(w.maxN, w.sheep.length + w.extra); return s;
}
export const capOf = (s) => (s.k === 'kuro' ? Infinity : KINDS[s.k].cap * s.g);
export const isFull = (s) => s.q >= (KINDS[s.k].base ?? KINDS[s.k].cap) * s.g * 0.97;
export function cloud(w, o = {}) {
  const wd = (w.pl.wind[0] * Math.PI) / 180; const sp = w.pl.wind[1] * rnd(w, 0.7, 1.25) * (o.slow ?? 1) * (w.W.wind ?? 1);
  const tier = o.tier ?? w.W.tier ?? (rnd(w) < 0.5 ? 0 : rnd(w) < 0.68 ? 1 : 2); const T = TIER[tier];
  const k = o.k ?? pick(w, w.pl.sky.filter(([a, b]) => w.t >= a && w.t < b).map(([, , kk, n]) => [kk, n]));
  const off = rnd(w, -0.72, 0.72) * w.pl.R; const far = w.pl.R + 11;
  const c = { id: w.id++, k, tier, R: T.R, n: T.n, x: o.x ?? -Math.cos(wd) * far - Math.sin(wd) * off, z: o.z ?? -Math.sin(wd) * far + Math.cos(wd) * off, y: 12.5 + tier * 1.6 + rnd(w, -0.8, 0.8), vx: Math.cos(wd) * sp, vz: Math.sin(wd) * sp, t: 0, hurt: 0, dead: false };
  c.need0 = c.need = nice(needAt(w.t) * w.pl.k * (o.need ?? w.W.need ?? 1) * T.m * (k === 'niji' || k === 'hoshi' ? 1.6 : 1) * rnd(w, 0.8, 1.2)); w.clouds.push(c); return c;
}
const nice = (v) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.max(1, Math.round(v / p) * p); };

export const step = (w, inp) => {
  if (w.over) return w;
  const dt = DT; w.t += dt; w.cool = Math.max(0, w.cool - dt);
  const m = hyp(inp.x, inp.z); const ix = m > 1 ? inp.x / m : inp.x; const iz = m > 1 ? inp.z / m : inp.z; const on = Math.min(1, m);
  if (w.mode === 'free' && inp.hold && !w.cool && w.t < LEN) startHold(w);
  if (w.mode === 'hold' && (!inp.hold || w.t >= LEN)) release(w);
  dogStep(w, ix, iz, on, dt);
  if (w.mode === 'hold') holdStep(w, ix, iz, on, dt); else if (w.mode === 'zap') zapStep(w, dt);
  sheepStep(w, dt); cloudStep(w, dt); wolfStep(w, dt); skyStep(w, dt);
  for (const l of w.later) l.at -= dt;
  const due = w.later.filter((l) => l.at <= 0); if (due.length) { w.later = w.later.filter((l) => l.at > 0); for (const l of due) pop(w, l); }
  if (w.t >= LEN && w.mode === 'free' && !w.later.length && w.t >= LEN + 0.8) { w.over = true; w.ev.push({ e: 'over' }); }
  return w;
};

function wall(w, o, r) {
  const d = hyp(o.x, o.z); const R = w.pl.R - r; if (d > R) { o.x *= R / d; o.z *= R / d; }
  for (const L of [w.pl.trees, w.pl.rocks, w.pl.mills]) if (L) for (const p of L) { const dx = o.x - p.x; const dz = o.z - p.z; const q = hyp(dx, dz); const lim = p.r + r; if (q < lim && q > 1e-6) { o.x = p.x + (dx / q) * lim; o.z = p.z + (dz / q) * lim; } }
}
function dogStep(w, ix, iz, on, dt) {
  const d = w.dog;
  if (w.mode === 'hold' || w.mode === 'zap') {
    const rc = holdR(w); const sp = w.mode === 'zap' ? 1.5 : 10.5; d.a += Math.min(5.2, sp / rc) * dt;
    const tx = w.C.x + Math.cos(d.a) * rc; const tz = w.C.z + Math.sin(d.a) * rc; const k = 1 - Math.exp(-11 * dt); const px = d.x; const pz = d.z;
    d.x += (tx - d.x) * k; d.z += (tz - d.z) * k; d.vx = (d.x - px) / dt; d.vz = (d.z - pz) / dt;
  } else {
    const [sx, sz] = grad(w.pl, d.x, d.z); const v = w.D.speed * on; const down = 1 - 0.35 * clamp(ix * sx + iz * sz, -0.6, 0.8); const l = on > 0 ? 1 / Math.max(1e-6, hyp(ix, iz)) : 0;
    const k = 1 - Math.exp(-(on > 0.05 ? 9 : 12) * dt); d.vx += (ix * l * v * down - d.vx) * k; d.vz += (iz * l * v * down - d.vz) * k; d.x += d.vx * dt; d.z += d.vz * dt; wall(w, d, 0.5);
  }
  if (hyp(d.vx, d.vz) > 0.4) d.dir = Math.atan2(d.vx, d.vz);
  d.y = gy(w, d.x, d.z);
  if (w.mode === 'free') { const L = leash(w); const dx = d.x - w.G.x; const dz = d.z - w.G.z; const q = hyp(dx, dz); if (q > L) { const k = (q - L) / q; w.G.x += dx * k; w.G.z += dz * k; } }
}
export const leash = (w) => 2.1 + 0.42 * Math.sqrt(w.sheep.length);
export const holdR = (w) => (w.hold ? radius(w.hold.base) + 1.55 + (w.hold.lay.giants ? 0.5 : 0) : 3);
export const slopeAt = (w, x, z) => hyp(...grad(w.pl, x, z));
export const hillAt = (w, x, z) => Math.max(0, Math.round((gy(w, x, z) / 1.5) * 10) / 10);

const bySlot = (a, b) => KINDS[a.k].w - KINDS[b.k].w || a.id - b.id;
function startHold(w) {
  const near = w.sheep.filter((s) => (s.m === 'walk' || s.m === 'roll') && hyp(s.x - w.G.x, s.z - w.G.z) < 5 + 0.9 * Math.sqrt(w.sheep.length));
  if (near.length < 2) return;
  w.mode = 'hold'; w.C.x = w.dog.x; w.C.z = w.dog.z; wall(w, w.C, 1); const list = near.sort(bySlot);
  w.hold = { t: 0, st: 0, join: 0, base: firstBase(midN(list)), list, lay: null, wob: 0, lean: rnd(w, 0, TAU), stage: 0, warn: false, move: 0, safe: 99 };
  w.dog.a = Math.atan2(w.dog.vz, w.dog.vx) || 0; relay(w); w.ev.push({ e: 'hold', n: list.length });
}
const midN = (list) => { let n = 0; let j = 0; for (const s of list) { if (s.k === 'suji') j++; else if (s.k !== 'nyudo') n++; } return n + Math.max(0, j - SPIRE); };
function relay(w) { // 並べ直す。場所が変わった羊は、はねて移る
  const h = w.hold; h.lay = layout(h.list, h.base);
  for (const p of h.lay.slots) { const s = p.s; const o = s.slot; if (s.m !== 'slot' || !o || o.layer !== p.layer || hyp(o.x - p.x, o.z - p.z) > 0.2) { s.from = { x: s.x, y: s.y, z: s.z }; s.hop = -p.layer * 0.012; } s.m = 'slot'; s.slot = { x: p.x, y: p.y, z: p.z, layer: p.layer }; }
}
export const riskOf = (h) => Math.max(0, h.lay.layers - Math.floor(h.safe)); // 光る段
export const preview = (w) => (w.hold ? chain(w.hold.lay.slots, hillAt(w, w.C.x, w.C.z), riskOf(w.hold)) : null);
function holdStep(w, ix, iz, on, dt) {
  const h = w.hold; h.t += dt; h.st += dt * (on > 0.15 ? 0.25 : 1); h.join += dt; h.move = on;
  w.C.x += ix * 2.7 * dt; w.C.z += iz * 2.7 * dt; wall(w, w.C, radius(h.base) * 0.6 + 0.6); w.G.x = w.C.x; w.G.z = w.C.z; w.spin += 0.55 * dt;
  if (h.join > 0.25) { h.join = 0; const more = w.sheep.filter((s) => s.m === 'walk' && hyp(s.x - w.C.x, s.z - w.C.z) < 3.4 + 0.6 * Math.sqrt(w.sheep.length)); if (more.length) { h.list = [...h.list, ...more].sort(bySlot); relay(w); } }
  h.safe = safeOf(h.base, h.list, { slope: slopeAt(w, w.C.x, w.C.z), bowl: bowl(w.pl, w.C.x, w.C.z) }) + w.D.safe;
  const ratio = h.lay.layers / h.safe; const wait = (0.42 + 0.012 * h.lay.layers + Math.max(0, 0.4 - 0.02 * h.list.length)) * w.D.stage * (ratio > 1 ? 0.62 : 1); // 光る段に入ると、ぐんぐんのびる
  if (h.st > wait) { const nb = nextBase(midN(h.list), h.base); if (nb) { h.base = nb; h.stage++; h.st = 0; relay(w); w.ev.push({ e: 'stage', n: h.lay.step, over: h.lay.layers > h.safe }); } }
  // 電気：こすれてたまる
  const fear = 1 + FEAR * h.list.reduce((n, s) => n + (s.k === 'okami' ? s.n : 0), 0); const mill = millAt(w, w.C.x, w.C.z) ? 1.6 : 1;
  for (const s of h.list) { const K = KINDS[s.k]; const cap = capOf(s); const unit = (K.base ?? K.cap) * s.g; s.q = Math.min(cap, s.q + (unit / FULL) * K.rate * fear * mill * dt); }
  if (w.D.base) h.dog = Math.min(60, (h.dog ?? 0) + 6 * dt);
  const gust = w.gust && w.gust.t > 0 ? 0.12 : 0; const ex0 = Math.max(0, ratio - 1); const ex = 1.2 * (1 - Math.exp(-ex0 / 1.2)); // 羊が少ない時に、いきなりくずれない
  if (ex > 0 || gust) h.wob += (0.1 * (ex > 0 ? 1 : 0) + 0.62 * ex + gust * Math.min(1.5, ratio) + (ex > 0 ? 0.1 * on : 0)) * dt; else h.wob = Math.max(0, h.wob - 0.3 * dt);
  if (h.wob > 0.45 && !h.warn) { h.warn = true; w.ev.push({ e: 'creak' }); } if (h.wob < 0.3) h.warn = false;
  w.maxStep = Math.max(w.maxStep, h.lay.step + hillAt(w, w.C.x, w.C.z));
  if (h.wob >= 1) topple(w);
}
export const millAt = (w, x, z) => !!w.pl.mills?.some((p) => hyp(p.x - x, p.z - z) < 6.5);
function burst(w, list, out, up) { for (const s of list) { const a = Math.atan2(s.z - w.C.z, s.x - w.C.x) + rnd(w, -0.5, 0.5); const v = out * rnd(w, 0.5, 1.2); s.m = 'roll'; s.t = 0; s.b = 0; s.vx = Math.cos(a) * v; s.vz = Math.sin(a) * v; s.vy = up * rnd(w, 0.5, 1.1); s.slot = null; } }
function topple(w) {
  const h = w.hold; w.topples++; for (const s of h.list) s.q *= 0.5;
  burst(w, h.list, 3.2, 2); for (const s of h.list) { const u = (s.y - gy(w, w.C.x, w.C.z)) * 0.55; s.vx += Math.cos(h.lean) * u; s.vz += Math.sin(h.lean) * u; }
  w.mode = 'free'; w.hold = null; w.cool = 0.9; w.ev.push({ e: 'topple', n: h.list.length });
}
export function under(w, x = w.C.x, z = w.C.z) { let b = null; let bd = 1e9; for (const c of w.clouds) { if (c.dead) continue; const d = hyp(c.x - x, c.z - z) / (c.R + 0.9); if (d < 1 && d < bd) { b = c; bd = d; } } return b; }
function release(w) {
  const h = w.hold; const c = under(w); const res = preview(w);
  if (w.D.base) { res.sum += h.dog ?? 0; res.volts = Math.round(res.sum * res.step * res.mul * (1 + 0.004 * h.list.length)); }
  if (!c || (h.t < 0.35 && res.volts < c.need)) { /* ちょんと押しただけは「ワン」だけ。足りていれば打つ */ for (const s of h.list) { s.m = 'roll'; s.t = 0.2; s.b = 1; s.vx = s.slot.x * 1.5; s.vz = s.slot.z * 1.5; s.vy = 1; s.slot = null; } w.mode = 'free'; w.hold = null; w.cool = 0.15; w.ev.push({ e: 'bark', empty: h.t >= 0.35 }); return; }
  const dur = Math.min(1.25, 0.3 + 0.016 * h.list.length); w.mode = 'zap'; w.zap = { t: 0, dur, res, cloud: c.id }; w.ev.push({ e: 'zap', res, dur, n: h.list.length, cloud: c.id });
}
function zapStep(w, dt) {
  const z = w.zap; z.t += dt; if (z.t < z.dur) return;
  const h = w.hold; const V = z.res.volts; w.shots++; w.sum += V; const rec = V > w.best; w.best = Math.max(w.best, V);
  for (const s of h.list) { s.up = 1; if (s.k !== 'hoshi') s.q = 0; } for (const s of w.sheep) if (!h.list.includes(s)) s.up = 0;
  const c = w.clouds.find((q) => q.id === z.cloud) ?? under(w);
  w.ev.push({ e: 'bolt', V, rec, cloud: c?.id, n: h.list.length });
  burst(w, h.list, 4.2, 6.5); w.mode = 'free'; w.zap = null; w.hold = null; w.cool = 0.55;
  for (const q of [...w.wolves]) if (hyp(q.x - w.C.x, q.z - w.C.z) < 7.5) { w.wolves.splice(w.wolves.indexOf(q), 1); w.wolvesIn++; const s = addSheep(w, 'okami', { x: q.x, z: q.z, vy: 6, m: 'roll' }); w.ev.push({ e: 'convert', x: q.x, z: q.z, id: s?.id }); }
  if (c) strikeCloud(w, c, V);
}
function strikeCloud(w, c0, V) {
  let c = c0; let rest = V; let n = 0;
  while (c && n < 12) {
    if (c.boss) { let g = 0; while (rest >= c.need && g++ < 9) { rest -= c.need; w.later.push({ at: n * 0.24, id: c.id, n, shell: c.shell, x: c.x, y: c.y, z: c.z, V }); n++; c.shell++; c.need = c.need0 = shellNeed(w, c.shell); } c.need = Math.max(1, Math.round(c.need - rest)); c.hurt = 1; break; }
    if (rest < c.need) { c.need = Math.max(1, Math.round(c.need - rest)); c.hurt = 1; w.ev.push({ e: 'hurt', id: c.id, n }); break; }
    c.dead = true; const more = (n >= 1 ? 1 : 0) + Math.floor(Math.log10(Math.max(1, rest / c.need)) * 1.1);
    w.later.push({ at: n * 0.24, id: c.id, n, more, x: c.x, y: c.y, z: c.z, V: rest }); rest = (rest - c.need) * 0.7; n++;
    const from = c; let nx = null; let bd = 17; for (const q of w.clouds) { if (q.dead) continue; const d = hyp(q.x - from.x, q.z - from.z) - (q.boss ? 10 : 0); if (d < bd) { bd = d; nx = q; } } c = nx;
  }
  w.maxChain = Math.max(w.maxChain, n);
}
export const shellNeed = (w, i) => w.pl.boss[i] ?? w.pl.boss[w.pl.boss.length - 1] * 10 ** (i - w.pl.boss.length + 1);
function pop(w, l) {
  if (l.late) { addSheep(w, l.late, { x: l.x, z: l.z, y: l.y, vy: 1, m: 'air' }); return; }
  const c = w.clouds.find((q) => q.id === l.id); if (!c) return; w.pops++; w.wool *= GROW; for (const s of w.sheep) s.g *= s.k === 'siro' && s.up ? GROW_SIRO : GROW;
  const kinds = []; if (l.shell !== undefined) { kinds.push('nyudo', ...Array(3 + l.shell + (w.W.boss ? 3 : 0)).fill(['siro', 'inazuma', 'yuyake', 'niji', 'hoshi', 'kiri'][l.shell % 6])); } else { for (let i = 0; i < c.n + l.more; i++) kinds.push(c.k); w.clouds.splice(w.clouds.indexOf(c), 1); }
  w.ev.push({ e: 'pop', id: c.id, k: c.k, n: l.n, x: c.x, y: c.y, z: c.z, R: c.R, count: kinds.length, shell: l.shell, V: l.V, need: c.need0 });
  for (const k of kinds) { const a = rnd(w, 0, TAU); const d = rnd(w, 0, c.boss ? 6 : c.R * 0.8); addSheep(w, k, { x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, y: c.y + rnd(w, -1, 1), vx: Math.cos(a) * 1.5, vz: Math.sin(a) * 1.5, vy: rnd(w, 1, 5), m: 'air' }); }
}

function sheepStep(w, dt) {
  const L = w.sheep; const n = L.length; const tw = w.hold ?? null; let wi = 0; const nw = Math.max(1, L.reduce((a, s) => a + (s.m === 'walk' ? 1 : 0), 0)); const busy = !!w.hold;
  const ca = Math.cos(w.spin); const sa = Math.sin(w.spin); const top = tw ? Math.max(1, tw.lay.top) : 1; const cy = gy(w, w.C.x, w.C.z);
  const sway = tw ? (0.04 + 1.25 * tw.wob * tw.wob) * Math.sin(w.t * (3.4 + tw.wob * 3)) + tw.wob * 0.35 : 0;
  for (const s of L) {
    s.t += dt;
    if (s.m === 'slot') {
      const p = s.slot; const hgt = p.y / top; const b = sway * hgt ** 1.5 * Math.min(3, top * 0.32); const tx = w.C.x + (p.x * ca - p.z * sa) + Math.cos(tw.lean) * b; const tz = w.C.z + (p.x * sa + p.z * ca) + Math.sin(tw.lean) * b;
      const ty = (p.layer === 0 ? gy(w, tx, tz) : cy) + p.y; s.vx = tx - s.x; s.vz = tz - s.z;
      if (s.hop < 1) { s.hop = Math.min(1, s.hop + dt / 0.3); const u = Math.max(0, s.hop); const e = u * u * (3 - 2 * u); s.x = s.from.x + (tx - s.from.x) * e; s.z = s.from.z + (tz - s.from.z) * e; s.y = s.from.y + (ty - s.from.y) * e + Math.sin(Math.PI * u) * 0.75; } else { s.x = tx; s.z = tz; s.y = ty; }
      s.dir = Math.atan2(s.x - w.C.x, s.z - w.C.z) || s.dir; continue;
    }
    if (s.m === 'held') continue;
    if (s.m === 'air' || s.m === 'roll') {
      s.vy -= G9 * dt; s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt; const g = gy(w, s.x, s.z); wall(w, s, 0.4);
      if (s.y <= g) { s.y = g; if (s.vy < -2.4 && s.b < 3) { s.b++; const hit = -s.vy; s.vy *= -0.46; s.vx *= 0.7; s.vz *= 0.7; if (hit > 5) w.ev.push({ e: 'boing', id: s.id, v: hit, x: s.x, z: s.z }); } else { s.m = 'walk'; s.t = 0; s.vy = 0; } }
      continue;
    }
    // 群れ：犬の後ろの場所 G のまわりに、ひまわりの種の並びで集まる
    const i = wi++; const off = (busy ? radius(tw.base) + 2.6 + 0.12 * i ** 0.5 : 0.66 * Math.sqrt(i + 0.6)); const a = i * 2.39996 + w.spin * 0.2; const tx = w.G.x + Math.cos(a) * off + Math.sin(w.t * 0.7 + s.ph * 40) * 0.25; const tz = w.G.z + Math.sin(a) * off + Math.cos(w.t * 0.6 + s.ph * 55) * 0.25;
    const dx = tx - s.x; const dz = tz - s.z; const d = hyp(dx, dz); const max = 8.4 + Math.min(4, d * 0.12) - s.ph * 0.8; const v = d < 0.35 ? 0 : Math.min(max, d * 2.6); const k = 1 - Math.exp(-5.5 * dt);
    s.vx += ((d > 0 ? dx / d : 0) * v - s.vx) * k; s.vz += ((d > 0 ? dz / d : 0) * v - s.vz) * k; if (w.gust?.t > 0) { s.vx += w.gust.x * dt * 6; s.vz += w.gust.z * dt * 6; }
    s.x += s.vx * dt; s.z += s.vz * dt; const sp = hyp(s.vx, s.vz); if (sp > 0.5) s.dir = turn(s.dir, Math.atan2(s.vx, s.vz), 9 * dt);
    if (sp > 3.5) { const cap = s.k === 'kuro' ? 10 * s.g : capOf(s) * 0.5; if (s.q < cap) s.q += KINDS[s.k].cap > 1e6 ? 0.2 * dt * s.g : KINDS[s.k].cap * s.g * 0.05 * (w.W.run ?? 1) * dt; }
    wall(w, s, 0.42); s.y = gy(w, s.x, s.z);
  }
  // 重なりをほどく（歩いている羊だけ）
  const W = L.filter((s) => s.m === 'walk'); W.sort((a, b) => a.x - b.x); for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) { const a = W[i]; const b = W[j]; const dx = b.x - a.x; if (dx > 0.95) break; const dz = b.z - a.z; const q = dx * dx + dz * dz; if (q < 0.9 && q > 1e-6) { const d = Math.sqrt(q); const p = ((0.95 - d) / d) * 0.24; a.x -= dx * p; a.z -= dz * p; b.x += dx * p; b.z += dz * p; } }
  const d = w.dog; if (w.mode === 'free') for (const s of W) { const dx = s.x - d.x; const dz = s.z - d.z; const q = hyp(dx, dz); if (q < 1.05 && q > 1e-6) { s.x = d.x + (dx / q) * 1.05; s.z = d.z + (dz / q) * 1.05; } }
  if (n !== L.length) w.sheep = L;
}
export const turn = (a, b, m) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + clamp(d, -m, m); };

function cloudStep(w, dt) {
  for (const c of w.clouds) {
    c.t += dt; c.hurt = Math.max(0, c.hurt - dt * 1.5);
    if (c.boss) { const a = (w.t - w.bossAt) * 0.09 + c.a; const tx = Math.cos(a) * 11; const tz = Math.sin(a) * 11; const dx = tx - c.x; const dz = tz - c.z; const d = hyp(dx, dz) || 1; const v = Math.min(d, 4.2); c.x += (dx / d) * v * dt; c.z += (dz / d) * v * dt; continue; }
    if (!c.dead) { c.x += c.vx * dt; c.z += c.vz * dt; }
  }
  w.clouds = w.clouds.filter((c) => c.boss || c.dead || hyp(c.x, c.z) < w.pl.R + 14 || c.x * c.vx + c.z * c.vz < 0); // 出ていく雲だけ消す
  if (w.t >= w.nextNiji && w.t < LEN - 20) { w.nextNiji += w.W.niji?.[1] ?? 32; cloud(w, { k: 'niji', tier: 1 }); } // にじは、昼すぎから必ず来る
  w.nextCloud -= dt; const live = w.clouds.reduce((n, c) => n + (c.dead || c.boss ? 0 : 1), 0);
  if (w.nextCloud <= 0 && live < 11 && w.t < LEN - 12) { w.nextCloud = live < 6 ? 1.6 : 3; const c = cloud(w); if (w.W.flock) { w.nextCloud *= 4.6; for (let i = 1; i < w.W.flock; i++) { const a = (i / (w.W.flock - 1)) * TAU + c.id; const q = cloud(w, { tier: i % 2, x: c.x + Math.cos(a) * 8.5, z: c.z + Math.sin(a) * 8.5 }); q.vx = c.vx; q.vz = c.vz; } } if (live < 4 && !w.W.flock) { const k = rnd(w, 0.3, 0.6); c.x += Math.sign(c.vx) * Math.abs(c.vx / hyp(c.vx, c.vz)) * w.pl.R * k; c.z += (c.vz / hyp(c.vx, c.vz)) * w.pl.R * k; } }
  if (!w.boss && w.t >= w.bossAt) { const a = rnd(w, 0, TAU); w.boss = { id: w.id++, boss: true, k: 'nyudo', tier: 3, R: 12, n: 4, shell: 0, a, x: Math.cos(a) * (w.pl.R + 22), z: Math.sin(a) * (w.pl.R + 22), y: 20, vx: 0, vz: 0, t: 0, hurt: 0, dead: false, need: w.pl.boss[0], need0: w.pl.boss[0] }; w.clouds.push(w.boss); if (!w.W.mark) w.nextStrike = 13; w.ev.push({ e: 'boss' }); }
}
function skyStep(w, dt) {
  if (w.nextStrike < 1e8) { w.nextStrike -= dt; if (w.nextStrike <= 0 && w.t < LEN - 3) { w.nextStrike = w.boss ? 5.2 : w.W.mark?.[1] ?? 5.2; const a = rnd(w, 0, TAU); const d = rnd(w, 1.5, 8); const x = w.G.x + Math.cos(a) * d; const z = w.G.z + Math.sin(a) * d; w.strikes.push({ x, z, r: 3.3, t: 1.7 }); w.ev.push({ e: 'mark', x, z }); } }
  for (const s of w.strikes) { s.t -= dt; if (s.t <= 0) { let n = 0; for (const q of w.sheep) if (q.m !== 'held' && hyp(q.x - s.x, q.z - s.z) < s.r) { n++; q.q = Math.max(q.q, (KINDS[q.k].base ?? KINDS[q.k].cap) * q.g * 2.5); } if (w.hold && w.mode === 'hold' && hyp(w.C.x - s.x, w.C.z - s.z) < s.r + 0.6) { w.hold.wob += 0.18; } w.ev.push({ e: 'thunder', x: s.x, z: s.z, n }); } }
  w.strikes = w.strikes.filter((s) => s.t > 0);
  if (w.pl.gust) { w.nextGust -= dt; if (w.nextGust <= 0) { w.nextGust = 21; const a = (w.pl.wind[0] * Math.PI) / 180; w.gust = { x: Math.cos(a), z: Math.sin(a), wait: 1.8, t: 0 }; w.ev.push({ e: 'gustwarn' }); } if (w.gust) { if (w.gust.wait > 0) { w.gust.wait -= dt; if (w.gust.wait <= 0) { w.gust.t = 3.4; w.ev.push({ e: 'gust' }); } } else { w.gust.t -= dt; if (w.gust.t <= 0) w.gust = null; } } }
}

function wolfStep(w, dt) {
  w.nextWolf -= dt; if (w.nextWolf <= 0 && w.wolves.length < (w.W.wolf?.[2] ?? 3) && w.t < LEN - 15) { w.nextWolf = w.W.wolf?.[1] ?? 19; const a = rnd(w, 0, TAU); const x = Math.cos(a) * (w.pl.R - 1); const z = Math.sin(a) * (w.pl.R - 1); w.wolves.push({ id: w.id++, x, z, y: gy(w, x, z), vx: 0, vz: 0, dir: a, m: 'prowl', t: 0, wait: rnd(w, 4, 8), side: rnd(w) < 0.5 ? 1 : -1, prey: 0 }); w.ev.push({ e: 'wolf', x, z }); }
  const d = w.dog;
  for (const q of w.wolves) {
    q.t += dt; let tx = q.x; let tz = q.z; let v = 0; const flockR = 0.66 * Math.sqrt(w.sheep.length); const near = hyp(q.x - d.x, q.z - d.z);
    if (q.m === 'prowl') {
      if (w.mode !== 'free' && w.hold && riskOf(w.hold) >= 1) { const a = Math.atan2(q.z - w.C.z, q.x - w.C.x); const r = holdR(w) + 2.1; tx = w.C.x + Math.cos(a) * r; tz = w.C.z + Math.sin(a) * r; v = 6.5; q.look = 1; q.wait = Math.max(q.wait, 1.6); } else {
        q.look = 0; const a = Math.atan2(q.z - w.G.z, q.x - w.G.x) + q.side * 0.35; const r = flockR + 7.5; tx = w.G.x + Math.cos(a) * r; tz = w.G.z + Math.sin(a) * r; v = 7; q.wait -= dt;
        if (q.wait <= 0) { let b = null; let bd = 1e9; for (const s of w.sheep) if (s.m === 'walk' && s.k !== 'nyudo' && s.k !== 'okami') { const e = hyp(s.x - q.x, s.z - q.z); if (e < bd) { bd = e; b = s; } } if (b && bd < 26) { q.m = 'dash'; q.prey = b.id; q.t = 0; w.ev.push({ e: 'dash', id: q.id }); } else q.wait = 2; }
      }
      if (near < 1.7 && w.mode === 'free') flee(w, q);
    } else if (q.m === 'dash') {
      const s = w.sheep.find((p) => p.id === q.prey); if (!s || s.m === 'slot' || s.m === 'air' || q.t > 5) { q.m = 'prowl'; q.wait = 3; } else { tx = s.x; tz = s.z; v = 10.2; if (hyp(s.x - q.x, s.z - q.z) < 0.9) { q.m = 'carry'; s.m = 'held'; w.ev.push({ e: 'grab', id: s.id }); } }
      if (near < 1.8 && w.mode === 'free') flee(w, q);
    } else if (q.m === 'carry') {
      const s = w.sheep.find((p) => p.id === q.prey); const r = hyp(q.x, q.z) || 1; tx = (q.x / r) * 99; tz = (q.z / r) * 99; v = 4.9;
      if (!s) q.m = 'flee'; else { s.x = q.x + Math.sin(q.dir) * 0.8; s.z = q.z + Math.cos(q.dir) * 0.8; s.y = q.y + 0.35; s.dir = q.dir + 1.57; if (near < 2.1 && w.mode === 'free') { s.m = 'roll'; s.vy = 5; s.vx = d.vx * 0.3; s.vz = d.vz * 0.3; s.b = 0; w.ev.push({ e: 'save', id: s.id }); flee(w, q); } else if (r > w.pl.R - 1.6) { w.sheep.splice(w.sheep.indexOf(s), 1); w.lost++; q.gone = true; w.ev.push({ e: 'lost', x: q.x, z: q.z }); } }
    } else if (q.m === 'flee') { const r = hyp(q.x, q.z) || 1; tx = q.x + (q.x - d.x) + (q.x / r) * 6; tz = q.z + (q.z - d.z) + (q.z / r) * 6; v = 9.5; if (r > w.pl.R - 1.6) q.gone = true; }
    const dx = tx - q.x; const dz = tz - q.z; const e = hyp(dx, dz); const sp = e < 0.3 ? 0 : Math.min(v, e * 3); const k = 1 - Math.exp(-6 * dt); q.vx += ((e ? dx / e : 0) * sp - q.vx) * k; q.vz += ((e ? dz / e : 0) * sp - q.vz) * k; q.x += q.vx * dt; q.z += q.vz * dt; wall(w, q, 0.5); q.y = gy(w, q.x, q.z);
    if (hyp(q.vx, q.vz) > 0.6) q.dir = turn(q.dir, Math.atan2(q.vx, q.vz), 10 * dt); else if (q.look) q.dir = turn(q.dir, Math.atan2(w.C.x - q.x, w.C.z - q.z), 6 * dt);
  }
  w.wolves = w.wolves.filter((q) => !q.gone);
}
function flee(w, q) { if (q.m === 'flee') return; q.m = 'flee'; w.ev.push({ e: 'shoo', x: q.x, z: q.z }); }
// いまの群れで、くずれない高さまで積んで満タンにした時の力（雲に届くかの目安。影のふちの色と下の数字が使う）
export function power(w) {
  const list = [...w.sheep].filter((s) => s.m !== 'held').sort(bySlot); const n = midN(list); if (list.length < 2) return 0; const at = w.hold ? w.C : w.dog; const env = { slope: slopeAt(w, at.x, at.z), bowl: bowl(w.pl, at.x, at.z) }; let b = firstBase(n); let guard = 0;
  while (guard++ < 60) { const nb = nextBase(n, b); if (!nb || Math.ceil(n / nb) > safeOf(nb, list, env) + w.D.safe) break; b = nb; }
  const lay = layout(list.map((s) => ({ id: s.id, k: s.k, n: s.n, q: s.k === 'kuro' ? Math.max(s.q, 14 * s.g) : s.k === 'hoshi' ? Math.max(s.q, capOf(s) * 0.4) : capOf(s) })), b);
  return chain(lay.slots, hillAt(w, at.x, at.z), 0).volts;
}
