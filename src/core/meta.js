// 回をまたぐ進み：場所ごとの印（3つ）・印の数で開く物・羊の帖・柵（始めに連れていく羊）。乱数なし。
import { PLACES } from './places.js';
import { ORDER } from './kinds.js';
export const SAVE_VERSION = 1;
// 印：[数える物, 要る数]
export const BADGES = {
  hinata: [['maxN', 100], ['best', 3e6], ['wolvesIn', 6]],
  suribachi: [['kindN', 9], ['best', 1e7], ['maxStep', 21]],
  fusha: [['maxChain', 5], ['best', 3e7], ['maxStep', 26]],
  koori: [['maxN', 250], ['best', 1e8], ['shells', 5]],
};
// 印の合計がこの数になると開く物
export const GIFTS = [
  { n: 1, place: 'suribachi' }, { n: 2, dog: 'shiba' }, { n: 3, pen: 1 }, { n: 4, place: 'fusha' }, { n: 5, dog: 'corgi' }, { n: 6, pen: 1 },
  { n: 7, place: 'koori' }, { n: 8, dog: 'samoyed' }, { n: 9, pen: 1 }, { n: 10, pen: 1 }, { n: 11, pen: 1 }, { n: 12, bell: 1 },
];
export const PEN0 = 1;
export const newMeta = () => ({ v: SAVE_VERSION, badges: Object.fromEntries(PLACES.map((p) => [p.id, [0, 0, 0]])), best: {}, seen: { siro: 6 }, dog: 'collie', place: 'hinata', pen: [], runs: 0, tut: {}, news: [] });
export const total = (m) => Object.values(m.badges).reduce((a, b) => a + b.reduce((x, y) => x + y, 0), 0);
export const opened = (m, kind, id) => { const n = total(m); if (kind === 'pen') return PEN0 + GIFTS.filter((g) => g.pen && g.n <= n).length; if (kind === 'bell') return n >= 12; const g = GIFTS.find((q) => q[kind] === id); return !g || g.n <= n; };
export const needFor = (kind, id) => GIFTS.find((q) => q[kind] === id)?.n ?? 0;
// 柵に入れられる羊：一度でも群れに入った羊（しろは始めからいるので入れない）
export const penList = ORDER.filter((k) => k !== 'siro');
export function togglePen(m, k) {
  const at = m.pen.indexOf(k); if (at >= 0) return { ...m, pen: m.pen.filter((_, i) => i !== at) };
  if (!m.seen[k] || k === 'siro') return m; const max = opened(m, 'pen'); const pen = [...m.pen, k]; return { ...m, pen: pen.slice(-max) };
}
export const statOf = (w) => ({ best: w.best, maxN: w.maxN, wolvesIn: w.wolvesIn, maxStep: Math.floor(w.maxStep), maxChain: w.maxChain, shells: w.boss?.shell ?? 0, kindN: Object.keys(w.kinds).length, shots: w.shots, pops: w.pops });
// 1回が終わった：印・記録・羊の帖を進める。news = 新しく開いた物
export function finish(m, w) {
  const st = statOf(w); const p = w.place; const got = []; const before = total(m); const o = { ...m, runs: m.runs + 1, badges: { ...m.badges, [p]: [...m.badges[p]] }, best: { ...m.best }, seen: { ...m.seen } };
  BADGES[p].forEach(([k, n], i) => { if (!o.badges[p][i] && st[k] >= n) { o.badges[p][i] = 1; got.push(i); } });
  const was = o.best[p] ?? {}; const rec = {}; for (const k of Object.keys(st)) { rec[k] = Math.max(was[k] ?? 0, st[k]); } o.best[p] = rec;
  const met = []; for (const [k, n] of Object.entries(w.kinds)) { if (!o.seen[k]) met.push(k); o.seen[k] = (o.seen[k] ?? 0) + n; }
  const after = total(o); const news = GIFTS.filter((g) => g.n > before && g.n <= after); return { meta: o, st, got, news, met, record: st.best > (was.best ?? 0) };
}
