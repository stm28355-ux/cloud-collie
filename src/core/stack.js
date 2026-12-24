// 塔の形と、電気の計算。乱数なし。画面の先出し・ボット・本番が同じ関数を使う。
import { KINDS, NIJI, SPIRE, YUKI, RISK } from './kinds.js';
export const DH = 0.7; // 1段の高さ
const TAU = Math.PI * 2;
// b 匹を1段に並べる場所（羊の直径を1とした x, z）
const memo = new Map();
export function disc(b) {
  if (memo.has(b)) return memo.get(b);
  const out = [];
  if (b <= 5) { const R = b === 1 ? 0 : 0.52 / Math.sin(Math.PI / b); for (let i = 0; i < b; i++) out.push([Math.cos((i / b) * TAU) * R, Math.sin((i / b) * TAU) * R]); } else {
    out.push([0, 0]); let left = b - 1; let k = 1;
    while (left > 0) { const cap = 6 * k; const n = Math.min(left, cap); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + k * 0.4; out.push([Math.cos(a) * k * 1.02, Math.sin(a) * k * 1.02]); } left -= n; k++; }
  }
  memo.set(b, out); return out;
}
export const radius = (b) => Math.max(...disc(b).map(([x, z]) => Math.hypot(x, z)));
// その幅で、くずれずに積める段の数
export const safeLayers = (b) => 1.5 + 2.5 * radius(b) * 1.15;
// 次に細くする幅（段が1つ以上ふえる一番太い幅）。もう細くできなければ 0
export function nextBase(n, b) { const L = Math.ceil(n / b); for (let q = b - 1; q >= 1; q--) if (Math.ceil(n / q) > L) return q; return 0; }
export function firstBase(n) { if (n <= 1) return 1; for (let q = n - 1; q >= 1; q--) if (Math.ceil(n / q) >= 2) return Math.min(q, 40); return 1; }
// 羊の並び（下から）→ それぞれの場所。list は w の順に並んだ羊
export function layout(list, base) {
  const giants = list.filter((s) => s.k === 'nyudo'); const sj = list.filter((s) => s.k === 'suji'); const tops = sj.slice(-SPIRE); const mid = list.filter((s) => s.k !== 'nyudo' && !tops.includes(s));
  const slots = []; let y = 0; let step = 0;
  for (const s of giants) { slots.push({ s, x: 0, z: 0, y, layer: step }); y += 1.5; step += 2; }
  const L = Math.ceil(mid.length / base) || 0;
  for (let l = 0; l < L; l++) { const row = mid.slice(l * base, (l + 1) * base); const at = disc(row.length); row.forEach((s, i) => { const a = l * 0.55; const [x, z] = at[i]; slots.push({ s, x: x * Math.cos(a) - z * Math.sin(a), z: x * Math.sin(a) + z * Math.cos(a), y: y + l * DH, layer: step + l }); }); }
  y += L * DH; step += L;
  tops.forEach((s, i) => { slots.push({ s, x: 0, z: 0, y: y + i * 1.0, layer: step + i }); });
  return { slots, layers: L, step: step + tops.length, top: y + tops.length, giants: giants.length };
}
export const safeOf = (base, list, { slope = 0, bowl = 0 } = {}) => (safeLayers(base) + list.filter((s) => s.k === 'nyudo').length + YUKI * Math.sqrt(list.reduce((n, s) => n + (s.k === 'yuki' ? s.n ?? 1 : 0), 0))) * (1 - 0.45 * Math.min(1, slope / 0.45)) * (1 + 0.3 * Math.min(1, Math.max(0, bowl)));
// 電気の計算。下から上へ1匹ずつ足す。{ sum, mul, volts, steps }
// risk：くずれずに積める段をこえた段の数（光る段。2つぶんに数える）
export function chain(slots, extra = 0, risk = 0) {
  const top = Math.max(0, ...slots.map((p) => p.s.q / (p.s.n ?? 1))); const kinds = new Set(slots.map((p) => p.s.k)).size;
  let sum = 0; let twice = 0; let niji = 0; const steps = [];
  for (const p of slots) {
    const s = p.s; const c = s.n ?? 1; let add = s.k === 'kiri' ? Math.max(s.q, top * c) : s.q; let note = '';
    if (s.k === 'yuyake') { add *= p.layer + 1; note = 'high'; }
    if (s.k === 'ame') twice += 2 * c; else if (twice > 0) { twice--; add *= 2; note = 'twice'; }
    if (s.k === 'niji') niji += c;
    sum += add; steps.push({ id: s.id, add, sum, note });
  }
  const step = (slots.length ? Math.max(...slots.map((p) => p.layer + (KINDS[p.s.k].size ?? 1))) : 0) + extra + risk * (RISK - 1);
  const mul = 1 + NIJI * kinds * niji;
  return { sum, step, mul, volts: Math.round(sum * step * mul), steps, kinds };
}
