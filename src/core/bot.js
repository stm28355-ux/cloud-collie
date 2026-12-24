// 人のつもりのボット。画面に見える物（雲の影・種類・数字・ぐらつき）だけで決める。
// skill：want（種類を選ぶ強さ）・greed（ぐらつきをどこまで許すか）・lag（決めるまでの遅れ）・slip（狙いのずれ）
import { step, under, preview, isFull, DT, LEN, hillAt, slopeAt } from './sim.js';
import { rand } from './rng.js';
export const SKILLS = {
  casual: { want: 0, greed: 0.05, full: 0.35, lag: 0.7, slip: 0.28, wolf: 0.3, over: 1 }, // 近い雲へまっすぐ。ぐらついたらすぐ離す
  normal: { want: 0.5, greed: 0.35, full: 0.75, lag: 0.45, slip: 0.18, wolf: 0.6, over: 1.2 },
  greedy: { want: 0, greed: 0.7, full: 0.97, lag: 0.3, slip: 0.12, wolf: 0.6, over: 1.2 }, // 種類は見ない・満タンまで積む
  picky: { want: 1, greed: 0.05, full: 0.35, lag: 0.3, slip: 0.12, wolf: 0.6, over: 1 }, // 種類は選ぶ・すぐ離す
  keen: { want: 0.45, greed: 0.3, full: 0.6, lag: 0.25, slip: 0.08, wolf: 1, over: 1.1, multi: 0.35, end: 0.5 }, // 近くに雲が集まった所を選び、足りたら離す。終わりだけ欲ばる
};
const VALUE = { siro: 1, ame: 2, inazuma: 1.8, yuyake: 3.5, niji: 8, kuro: 1.8, kiri: 3.5, hoshi: 3.5, suji: 2.5, yuki: 2.5, nyudo: 4 };
export function makeBot(name, seed = 1, only = null) {
  const K = SKILLS[name]; let rs = seed * 31 + 7; const r = () => { const [v, s] = rand(rs); rs = s; return v; }; let goal = null; let think = 0; let off = [0, 0]; let rel = 0; let last = 100;
  return (w) => {
    think -= DT; const inp = { x: 0, z: 0, hold: false };
    if (w.mode === 'zap') return { ...inp, hold: false };
    if (w.mode === 'hold') {
      const c = under(w); const h = w.hold; const pv = preview(w); const full = h.list.reduce((n, s) => n + (isFull(s) ? 1 : 0), 0) / h.list.length; const last = w.t > 262;
      const ratio = h.lay.layers / h.safe; const near = w.wolves.some((q) => Math.hypot(q.x - w.C.x, q.z - w.C.z) < 7);
      if (!c) { const g = w.clouds.find((q) => q.id === goal && !q.dead); if (g && h.t < 5) { const dx = g.x - w.C.x; const dz = g.z - w.C.z; const d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, hold: h.wob < 0.7 }; } return inp; }
      const enough = pv.volts >= c.need * K.over && h.t > 1.2 && full >= K.full; const limit = h.wob > (last && K.end ? K.end : K.greed) + 0.12;
      const wait = K.lure && w.wolves.length && !near && h.wob < 0.3 && h.t < 6;
      if (rel > 0) { rel -= DT; return rel <= 0 ? inp : { ...inp, hold: true }; }
      if (((enough && !c.boss && !last) || limit) && !wait) rel = K.lag * 0.5 + 0.02;
      const dx = c.x - w.C.x; const dz = c.z - w.C.z; const far = Math.hypot(dx, dz) > c.R * 0.75; return { x: far ? dx * 0.3 : 0, z: far ? dz * 0.3 : 0, hold: true };
    }
    // おおかみがくわえたら追う
    const carry = w.wolves.find((q) => q.m === 'carry'); if (carry && K.wolf > 0.5) { const dx = carry.x - w.dog.x; const dz = carry.z - w.dog.z; const d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, hold: false }; }
    let g = w.clouds.find((q) => q.id === goal && !q.dead);
    if (!g || think <= 0) {
      think = 2.5 + K.lag; const pow = last * 1.5; let b = -1e9; g = null;
      for (const c of w.clouds) { if (c.dead || Math.hypot(c.x, c.z) > w.pl.R + 1) continue; const d = Math.hypot(c.x - w.G.x, c.z - w.G.z); const reach = c.need <= pow ? 1 : c.need <= pow * 4 ? 0.45 : 0.06; const val = (only ? (c.k === only ? 3 : 0.4) : 1 + K.want * (VALUE[c.k] - 1)) * (c.n ** (0.4 + K.want * 0.5)) * reach * (c.boss ? 9 : 1); const mul = K.multi ? 1 + K.multi * Math.min(5, w.clouds.reduce((n, q) => n + (q !== c && !q.dead && Math.hypot(q.x - c.x, q.z - c.z) < 16 ? 1 : 0), 0)) : 1; const sc = (val * mul) / (5 + d) + r() * 0.02 * (1 - K.want); if (sc > b) { b = sc; g = c; } }
      goal = g?.id ?? null; const a = r() * 6.28; off = [Math.cos(a) * K.slip, Math.sin(a) * K.slip];
    }
    if (!g) return inp;
    const lead = 0.8; const px = g.x + g.vx * lead + off[0] * g.R; const pz = g.z + g.vz * lead + off[1] * g.R; const dx = px - w.G.x; const dz = pz - w.G.z; const d = Math.hypot(dx, dz);
    const inside = Math.hypot(g.x - w.dog.x, g.z - w.dog.z) < g.R * 0.72; const ready = w.sheep.filter((s) => s.m === 'walk' && Math.hypot(s.x - w.G.x, s.z - w.G.z) < 4 + 0.8 * Math.sqrt(w.sheep.length)).length / w.sheep.length;
    if (inside && ready > 0.75) return { x: 0, z: 0, hold: true }; if (inside) return inp;
    const tx = px - w.dog.x; const tz = pz - w.dog.z; const t = Math.hypot(tx, tz) || 1; last = Math.max(w.best * 0.8, 60); return { x: tx / t, z: tz / t, hold: false };
  };
}
export function play(w, bot, onStep) { let guard = 0; while (!w.over && guard++ < (LEN + 20) * 60) { step(w, bot(w)); onStep?.(w); w.ev.length = 0; } return w; }
