// 場所。地面の高さは式で書く（どこでも同じ値が取れ、画面・当たり・ボットが同じ物を見る）。
const bump = (x, z, cx, cz, r, h) => { const d = Math.hypot(x - cx, z - cz) / r; return d >= 1 ? 0 : h * (1 - d * d) ** 2; };
const wave = (x, z) => Math.sin(x * 0.09 + 1.3) * Math.cos(z * 0.11 - 0.4) * 0.45 + Math.sin(x * 0.21 - z * 0.17) * 0.18;
const scatter = (seed, n, R, keep) => { const out = []; let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let guard = 0; while (out.length < n && guard++ < 900) { const a = r() * 6.283; const d = Math.sqrt(r()) * R; const p = { x: Math.cos(a) * d, z: Math.sin(a) * d, r: 0.55 + r() * 0.35, v: r() }; if (keep(p.x, p.z) && out.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 4.5)) out.push(p); } return out; };
const edge = (x, z) => Math.hypot(x, z) > 27;
// sky：[始まる秒, 終わる秒, 種類, 出やすさ]。wind：雲の流れる向き（度）と速さ
export const PLACES = [
  { id: 'hinata', R: 38, h: (x, z) => wave(x, z) + bump(x, z, 13, -11, 17, 5.2) + bump(x, z, -20, 14, 12, 2.2), trees: scatter(11, 15, 36, (x, z) => edge(x, z) || Math.hypot(x + 14, z + 14) < 6), rocks: scatter(5, 5, 32, (x, z) => Math.hypot(x, z) > 15 && Math.hypot(x - 13, z + 11) > 14), wind: [20, 1.1],
    sky: [[0, 90, 'siro', 5], [90, 300, 'siro', 2], [25, 300, 'ame', 2.4], [50, 300, 'inazuma', 2.6], [115, 300, 'yuyake', 2.4], [140, 300, 'niji', 1]], wolf: 80, boss: [6e3, 5e4, 4e5, 4e6, 4e7, 4e8], k: 1 },
  { id: 'suribachi', R: 40, h: (x, z) => { const d = Math.hypot(x, z); return wave(x, z) * 0.7 + 5.6 * Math.min(1, Math.max(0, (d - 9) / 21)) ** 1.5 + bump(x, z, -15, -17, 9, -2.6) - bump(x, z, 0, 0, 9, 0.8); }, trees: scatter(21, 13, 38, (x, z) => Math.hypot(x, z) > 30), rocks: scatter(9, 9, 34, (x, z) => Math.hypot(x, z) > 14 && Math.hypot(x, z) < 28), wind: [115, 1.2],
    sky: [[0, 80, 'siro', 4], [80, 300, 'siro', 1.6], [0, 300, 'ame', 2.2], [40, 300, 'kuro', 2.6], [90, 300, 'kiri', 2], [125, 300, 'hoshi', 1.6], [120, 300, 'niji', 1]], wolf: 60, boss: [1e4, 1e5, 1e6, 1e7, 1e8, 1e9], k: 1.1 },
  { id: 'fusha', R: 40, h: (x, z) => { const t = z * 0.92 + x * 0.38; return wave(x, z) * 0.8 + 6.8 * Math.exp(-(t * t) / 90) * (0.72 + 0.28 * Math.cos(x * 0.13)) + bump(x, z, -8, 24, 11, 1.6); }, trees: scatter(33, 11, 38, (x, z) => edge(x, z) && Math.abs(z * 0.92 + x * 0.38) > 14), rocks: scatter(14, 6, 34, (x, z) => Math.abs(z * 0.92 + x * 0.38) > 13), mills: [{ x: -22, z: 9, r: 1.7 }, { x: 0, z: -1.5, r: 1.7 }, { x: 23, z: -10, r: 1.7 }], wind: [265, 1.9], gust: true,
    sky: [[0, 80, 'siro', 4], [80, 300, 'siro', 1.6], [0, 60, 'suji', 2.6], [60, 300, 'suji', 0.9], [40, 300, 'inazuma', 2.4], [100, 300, 'yuyake', 2.8], [75, 300, 'ame', 2], [135, 300, 'niji', 1]], wolf: 70, boss: [1.5e4, 1.5e5, 1.5e6, 1.5e7, 1.5e8, 1.5e9], k: 1.2 },
  { id: 'koori', R: 40, h: (x, z) => wave(x, z) * 0.6 + bump(x, z, -12, -12, 21, 9.5) + bump(x, z, 18, 12, 13, 4.2) - bump(x, z, 9, -20, 9, 1.8), trees: scatter(47, 16, 38, (x, z) => Math.hypot(x, z) > 26 && Math.hypot(x + 12, z + 12) > 18), rocks: scatter(3, 7, 34, (x, z) => Math.hypot(x, z) > 15 && Math.hypot(x + 12, z + 12) > 16), snow: true, wind: [200, 1.3],
    sky: [[0, 80, 'yuki', 3.4], [80, 300, 'yuki', 1.6], [0, 80, 'siro', 3.4], [80, 300, 'siro', 1.4], [40, 300, 'kuro', 2.2], [80, 300, 'suji', 1], [105, 300, 'hoshi', 1.8], [115, 300, 'yuyake', 2.2], [130, 300, 'kiri', 1.6], [145, 300, 'niji', 1]], wolf: 50, boss: [2.5e4, 2.5e5, 2.5e6, 2.5e7, 2.5e8, 2.5e9], k: 1.3 },
];
export const placeOf = (id) => PLACES.find((p) => p.id === id) ?? PLACES[0];
export function ground(pl, x, z) { return pl.h(x, z); }
export function grad(pl, x, z) { const e = 0.6; return [(pl.h(x + e, z) - pl.h(x - e, z)) / (2 * e), (pl.h(x, z + e) - pl.h(x, z - e)) / (2 * e)]; }
// くぼ地なら正（まわりの方が高い）
export function bowl(pl, x, z) { const e = 3.2; return ((pl.h(x + e, z) + pl.h(x - e, z) + pl.h(x, z + e) + pl.h(x, z - e)) / 4 - pl.h(x, z)) / 0.55; }
