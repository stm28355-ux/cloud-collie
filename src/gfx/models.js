// 立体の形。上が +y、前が +z、足の裏が y=0。1 = 1メートル。
// part：頂点シェーダが動かす所（0 体・1〜4 足・5 頭・6 しっぽ）。bone：骨の番号（犬・おおかみ）。
import { sphere, ellip, capsule, torus, cyl, box, prism, noise, hex, cmix, smooth, len, clamp, smin, mix } from './sdf.js';
const P = (d, c, k = 0.05, o = {}) => ({ d, c, k, part: 0, ...o });
const two = (f) => [f(-1), f(1)];
// もこもこ：球のまわりに小さい玉を並べて溶かす（毛のかたまり）
function fluff(cx, cy, cz, rx, ry, rz, { n = 26, r = 0.16, k = 0.07, sink = 0.55, flat = -9, spike = 0 } = {}) {
  const pts = []; for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n; const q = Math.sqrt(1 - y * y); const a = i * 2.39996; pts.push([cx + Math.cos(a) * q * rx, cy + y * ry, cz + Math.sin(a) * q * rz, Math.cos(a) * q, y, Math.sin(a) * q]); }
  const core = ellip(cx, cy, cz, rx, ry, rz); const R = r * (1 - sink * 0.3);
  return (x, y, z) => { let d = core(x, y, z); if (d > r * 2.2) return d - r * 0.6; for (const p of pts) { let e; if (spike) { const ax = x - p[0]; const ay = y - p[1]; const az = z - p[2]; const t = clamp(ax * p[3] + ay * p[4] + az * p[5], 0, spike); e = len(ax - p[3] * t, ay - p[4] * t, az - p[5] * t) - R * (1 - (t / spike) * 0.93); } else e = len(x - p[0], y - p[1], z - p[2]) - R; d = smin(d, e, k); } return y < flat ? Math.max(d, flat - y) : d; };
}
const star = (cx, cy, cz, r, h, tilt = 0) => { const pts = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5 + tilt; const q = i % 2 ? r * 0.48 : r; pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } const f = prism(pts, h, 0.02); return (x, y, z) => f(x, y, z - cz); };
const COL = { siro: '#fffaf0', ame: '#8fc8ee', inazuma: '#ffd83a', yuki: '#e4f4ff', kuro: '#3a3548', hoshi: '#34478f', kiri: '#cfc4ea', yuyake: '#ff9a62', niji: '#ffffff', suji: '#fff0d8', nyudo: '#f4f8ff', okami: '#8d8f9f' };
const FACE = { siro: '#ffdcc0', ame: '#fff1e0', inazuma: '#4a3a30', yuki: '#ffe4d2', kuro: '#e8b48c', hoshi: '#ffe2c8', kiri: '#f4effc', yuyake: '#fff0d6', niji: '#fff0e4', suji: '#fff6e6', nyudo: '#ffd9c2', okami: '#b9bac6' };
export const COLORS = COL;
const RB = ['#ff8f8f', '#ffc06a', '#ffee7a', '#9fe08a', '#7fd0f0', '#b79cf0'];
const woolColor = (k, y0, y1) => {
  if (k === 'niji') return (x, y, z) => { const t = clamp((y1 - y) / (y1 - y0) + Math.sin(x * 9 + z * 5) * 0.02) * 5.999; const i = Math.floor(t); return cmix(hex(RB[i]), hex(RB[Math.min(5, i + 1)]), smooth(0.8, 1, t - i)); };
  if (k === 'yuyake') return (x, y) => cmix(hex('#ff6f8f'), hex('#ffc062'), smooth(y0, y1, y));
  if (k === 'kiri') return (x, y) => cmix(hex('#a99ad8'), hex('#efeafc'), smooth(y0, y1, y));
  if (k === 'hoshi') return (x, y, z) => { const s = noise(x * 13 + 3, y * 13, z * 13); return s > 0.86 ? hex('#fff2a8') : cmix(hex('#4a3f9a'), hex('#2c55a8'), smooth(y0, y1, y)); };
  if (k === 'ame') return (x, y) => cmix(hex('#6aa8e0'), hex('#a8daf6'), smooth(y0, y1, y));
  if (k === 'nyudo') return (x, y) => cmix(hex('#b9cdf0'), hex('#ffffff'), smooth(y0, mix(y0, y1, 0.6), y));
  if (k === 'inazuma') return (x, y) => cmix(hex('#ffb81e'), hex('#ffe45a'), smooth(y0, y1, y));
  const c = hex(COL[k]); return () => c;
};
// 顔まわり。s = 大きさ、(fy, fz) = 顔の場所。体の毛と別に、小物を種類ごとに変える
function face(k, s, fy, fz, part) {
  const F = FACE[k]; const o = { part, w: 1.6 }; const A = (d, c, kk = 0.02, e = {}) => P(d, c, kk * s, { ...o, ...e });
  const fw = k === 'nyudo' ? 0.24 : 0.19; const p = [A(ellip(0, fy, fz, fw * s, 0.185 * s, 0.17 * s), F, 0.04), A(ellip(0, fy - 0.07 * s, fz + 0.1 * s, 0.115 * s, 0.085 * s, 0.09 * s), k === 'okami' ? '#e6e4e8' : F, 0.05)];
  const nose = k === 'okami' ? '#2c2630' : k === 'inazuma' ? '#ffb0a0' : '#e8907e';
  p.push(A(ellip(0, fy - 0.035 * s, fz + 0.185 * s, 0.032 * s, 0.022 * s, 0.018 * s), nose, 0.01, { w: 3 }));
  if (!['inazuma', 'okami', 'kiri'].includes(k)) p.push(...two((q) => A(ellip(q * 0.135 * s, fy - 0.055 * s, fz + 0.115 * s, 0.04 * s, 0.026 * s, 0.03 * s), '#ff9f98', 0.01, { w: 2 })));
  // 耳
  if (k === 'okami') p.push(...two((q) => A((x, y, z) => { const X = q * x; const t = clamp((y - (fy + 0.12 * s)) / (0.24 * s)); return Math.max(len(X - (0.13 + 0.03 * t) * s, (z - fz + 0.04 * s) * 1.7) - mix(0.085, 0.006, t) * s, fy + 0.08 * s - y, y - fy - 0.37 * s) * 0.7; }, '#6d6f80', 0.02)));
  else if (k === 'suji') p.push(...two((q) => A(capsule([q * 0.09 * s, fy + 0.14 * s, fz - 0.05 * s], [q * 0.12 * s, fy + 0.3 * s, fz - 0.06 * s], 0.04 * s, 0.02 * s), '#f2cfa8', 0.02)));
  else p.push(...two((q) => A(capsule([q * 0.17 * s, fy + 0.05 * s, fz - 0.04 * s], [q * 0.32 * s, fy - 0.03 * s, fz - 0.03 * s], 0.05 * s, 0.035 * s), F, 0.03)));
  const top = fy + 0.17 * s;
  if (k === 'siro') p.push(A(fluff(0, top + 0.01 * s, fz - 0.04 * s, 0.1 * s, 0.05 * s, 0.09 * s, { n: 8, r: 0.07 * s, k: 0.04 * s }), COL.siro, 0.03));
  if (k === 'ame') p.push(A(ellip(0, top + 0.045 * s, fz - 0.05 * s, 0.17 * s, 0.13 * s, 0.17 * s), '#ffcf33', 0.01, { w: 2 }), A((x, y, z) => ellip(0, top - 0.02 * s, fz - 0.02 * s, 0.27 * s, 0.028 * s, 0.25 * s)(x, y, z), '#ffcf33', 0.02, { w: 2 }), A(torus(0, top + 0.02 * s, fz - 0.05 * s, 0.168 * s, 0.014 * s), '#e88f1c', 0.005, { w: 3 }));
  if (k === 'inazuma') p.push(...two((q) => A(prism([[0.02, 0], [0.14, 0.1], [0.09, 0.12], [0.2, 0.3], [0.05, 0.15], [0.09, 0.13]].map(([x, y]) => [q * x * s * 1.2, top - 0.05 * s + y * s]), 0.03 * s, 0.006 * s), '#ff7a1e', 0.01, { w: 3 })).map((e) => ({ ...e, d: ((g) => (x, y, z) => g(x, y, z - fz + 0.05 * s))(e.d) })));
  if (k === 'yuki') p.push(A(ellip(0, top + 0.03 * s, fz - 0.05 * s, 0.185 * s, 0.13 * s, 0.175 * s), (x, y) => (Math.sin(y * 70 / s) > 0.1 ? hex('#e8463c') : hex('#ffffff')), 0.01, { w: 2 }), A(sphere(0, top + 0.19 * s, fz - 0.05 * s, 0.065 * s), '#ffffff', 0.01, { w: 3 }));
  if (k === 'kuro') p.push(...two((q) => A((x, y, z) => { const X = q * x - 0.2 * s; const Y = y - fy - 0.09 * s; const Z = z - fz + 0.07 * s; const a = Math.atan2(Y, Z); const r = len(Y, Z); return (len(r - (0.12 - 0.012 * a) * s, X - 0.02 * s * a) - 0.045 * s) * 0.8; }, (x, y, z) => (Math.sin(Math.atan2(y - fy - 0.09 * s, z - fz + 0.07 * s) * 9) > 0.2 ? hex('#e8b53a') : hex('#c98a22')), 0.01, { w: 2 })));
  if (k === 'hoshi') p.push(A(star(0, top + 0.16 * s, fz - 0.02 * s, 0.14 * s, 0.035 * s), '#ffe66a', 0.01, { w: 3 }), A(capsule([0, top - 0.02 * s, fz - 0.03 * s], [0, top + 0.08 * s, fz - 0.02 * s], 0.014 * s), '#ffe66a', 0.01));
  if (k === 'yuyake') p.push(A((x, y, z) => { const t = clamp((y - top) / (0.3 * s)); return (len(x - Math.sin(t * 3) * 0.05 * s, z - fz + 0.04 * s) - mix(0.085, 0.004, t) * s) * 0.7 + Math.max(0, top - 0.02 * s - y); }, (x, y) => cmix(hex('#ff5f6a'), hex('#ffd35a'), smooth(top, top + 0.28 * s, y)), 0.02, { w: 2 }));
  if (k === 'niji') p.push(A(fluff(0, top + 0.03 * s, fz - 0.04 * s, 0.13 * s, 0.07 * s, 0.1 * s, { n: 9, r: 0.08 * s, k: 0.03 * s }), '#ff9f9f', 0.03));
  if (k === 'suji') p.push(A(fluff(0, top + 0.03 * s, fz - 0.02 * s, 0.13 * s, 0.09 * s, 0.13 * s, { n: 10, r: 0.09 * s, k: 0.05 * s }), '#ffe2b0', 0.03));
  if (k === 'kiri') p.push(A(fluff(0, top + 0.01 * s, fz - 0.05 * s, 0.13 * s, 0.05 * s, 0.1 * s, { n: 8, r: 0.07 * s, k: 0.05 * s }), '#e4dcf8', 0.04));
  if (k === 'nyudo') p.push(...two((q) => A(capsule([q * 0.02 * s, fy - 0.115 * s, fz + 0.165 * s], [q * 0.17 * s, fy - 0.15 * s, fz + 0.12 * s], 0.035 * s, 0.012 * s), '#7a86b0', 0.01, { w: 3 })));
  if (k === 'okami') p.push(...two((q) => A(capsule([q * 0.05 * s, fy - 0.12 * s, fz + 0.15 * s], [q * 0.05 * s, fy - 0.165 * s, fz + 0.15 * s], 0.014 * s, 0.003 * s), '#ffffff', 0.004, { w: 4 })));
  return p;
}
// 目：[x, y, z, 大きさ, 形]。0 黒目／1 白目に黒目／2 眠そう／3 にっこり（細い弧）／4 金の目
function eyesOf(k, s, fy, fz, asleep) {
  const kind = asleep ? 3 : { siro: 0, ame: 2, inazuma: 1, yuki: 0, kuro: 4, hoshi: 3, kiri: 0, yuyake: 0, niji: 0, suji: 0, nyudo: 1, okami: 1 }[k]; const w = k === 'nyudo' ? 0.115 : 0.09; const r = { inazuma: 0.05, okami: 0.048, kuro: 0.05, kiri: 0.026, nyudo: 0.046, niji: 0.044 }[k] ?? 0.036;
  return two((q) => [q * w * s, fy + 0.035 * s, fz + (k === 'nyudo' ? 0.13 : 0.132) * s, r * s, kind, q]);
}
export function sheepSpec(k) {
  const legC = { inazuma: '#4a3a30', kuro: '#241f2c', okami: '#5c5e6e', kiri: '#cfc4ea', hoshi: '#2a2f62', suji: '#f2d8b0' }[k] ?? '#8a6a5c'; const neck = k === 'suji'; const fy = neck ? 1.2 : 0.58; const fz = neck ? 0.42 : 0.5; const by = 0.52;
  const wool = k === 'suji' ? fluff(0, by, -0.02, 0.27, 0.25, 0.36, { n: 26, r: 0.13 }) : k === 'inazuma' ? fluff(0, by, 0, 0.33, 0.3, 0.38, { n: 34, r: 0.12, k: 0.035, spike: 0.15 }) : k === 'nyudo' ? (() => { const a = fluff(0, 0.44, -0.02, 0.37, 0.28, 0.4, { n: 22, r: 0.17 }); const b = fluff(0, 0.78, -0.1, 0.22, 0.17, 0.22, { n: 12, r: 0.13 }); return (x, y, z) => smin(a(x, y, z), b(x, y, z), 0.06); })() : k === 'okami' ? fluff(0, by + 0.02, -0.02, 0.35, 0.32, 0.4, { n: 60, r: 0.095, k: 0.02 }) : k === 'kiri' ? fluff(0, by - 0.02, -0.02, 0.33, 0.33, 0.37, { n: 20, r: 0.17, k: 0.12 }) : fluff(0, by, 0, 0.33, 0.29, 0.38, { n: 26, r: 0.155 });
  const parts = [P(wool, woolColor(k, 0.15, 0.95), 0.03), ...(k === 'kiri' ? [] : [[-1, 1, 1], [1, 1, 2], [-1, -1, 3], [1, -1, 4]].map(([sx, sz, id]) => P(capsule([sx * 0.17, 0.34, sz * 0.19], [sx * 0.17, 0.05, sz * 0.2], 0.062, 0.052), legC, 0.03, { part: id }))), ...face(k, 1, fy, fz, 5)];
  if (neck) parts.push(P(capsule([0, 0.68, 0.24], [0, 1.16, 0.38], 0.15, 0.11), COL.suji, 0.08, { part: 5 }), P(torus(0, 0.93, 0.31, 0.135, 0.035), '#ff6f7f', 0.01, { part: 5, w: 3 }));
  if (k === 'yuki') parts.push(P((x, y, z) => { const Y = y - 0.44 - (z - 0.36) * 0.25; const Z = z - 0.37; return (len(len(x * 0.95, Z * 1.25) - 0.215, Y) - 0.062) * 0.8; }, '#e8463c', 0.01, { w: 2, part: 5 }), P(box(0.15, 0.27, 0.56, 0.045, 0.13, 0.025, 0.02), '#e8463c', 0.02, { w: 2, part: 5 }));
  parts.push(P(sphere(0, 0.6, neck ? -0.42 : -0.5, 0.09), woolColor(k, 0.15, 0.95), 0.05, { part: 6 }));
  if (k === 'okami') parts.push(P(capsule([0, 0.55, -0.45], [0, 0.42, -0.72], 0.08, 0.05), '#6d6f80', 0.06, { part: 6 }));
  return { parts, eyes: eyesOf(k, 1, fy, fz).map((e) => [...e, 5]), b: [[-0.62, -0.02, neck ? -0.66 : k === 'okami' ? -0.82 : -0.68], [0.62, neck ? 1.68 : k === 'nyudo' ? 1.22 : 1.18, 0.88]], n: 34 };
}
// 空にいるときの姿：平たい底の雲に、同じ顔と小物。眠っている
export function cloudSpec(k) {
  const y0 = -0.42; const o = { n: 20, r: 0.21, k: 0.045, sink: 0.4, spike: 0 };
  const big = [[0, 0.06, -0.12, 0.62, 0.5, 0.46], [-0.78, -0.12, -0.05, 0.42, 0.34, 0.4], [0.8, -0.1, -0.05, 0.44, 0.36, 0.4], [0.42, 0.36, -0.16, 0.38, 0.34, 0.34], [-0.4, 0.3, -0.16, 0.34, 0.32, 0.32], [1.28, -0.24, -0.02, 0.22, 0.18, 0.22], [-1.24, -0.25, -0.02, 0.22, 0.17, 0.22]].map((l) => fluff(...l, o));
  const d = (x, y, z) => { let v = 1e9; for (const f of big) v = smin(v, f(x, y, z), 0.05); return Math.max(v, y0 - y + 0.05 * Math.sin(x * 7) * Math.cos(z * 6)) * 0.9; };
  const parts = [P(d, woolColor(k, -0.45, 0.7), 0.03), ...face(k, 1.75, 0.03, 0.62, 5)];
  if (k === 'suji') for (const [a, b] of [[[-1.1, 0.05, 0], [-2.1, 0.34, 0]], [[1.1, 0.02, 0], [2.2, 0.3, 0]], [[0.6, 0.4, 0], [1.6, 0.75, 0]]]) parts.push(P(capsule(a, b, 0.17, 0.02), COL.suji, 0.12));
  if (k === 'yuki') parts.push(P((x, y, z) => (len(len(x * 0.95, (z - 0.56) * 1.3) - 0.38, y + 0.3) - 0.09) * 0.8, '#e8463c', 0.01, { w: 2 }));
  const w = k === 'suji' ? 2.3 : 1.75; return { parts, eyes: eyesOf(k, 1.75, 0.03, 0.62, true).map((e) => [...e, 5]), b: [[-w, -0.55, -0.85], [w, 1.12, 1.12]], n: 66 };
}
// 入道雲：もくもくの塔と、怒った顔
export function bossSpec() {
  const L = [[0, 0, 0, 1.25, 0.5, 0.95], [-1.15, 0.05, 0, 0.62, 0.4, 0.62], [1.2, 0.02, 0.05, 0.66, 0.4, 0.62], [0.25, 0.85, -0.1, 0.85, 0.6, 0.72], [-0.65, 0.8, -0.05, 0.55, 0.45, 0.55], [0.05, 1.65, -0.15, 0.7, 0.52, 0.6], [0.7, 1.4, -0.1, 0.45, 0.4, 0.42], [-0.4, 2.2, -0.15, 0.48, 0.38, 0.42], [0.35, 2.45, -0.15, 0.55, 0.36, 0.46]].map((l) => fluff(...l, { n: 22, r: 0.3, k: 0.07, sink: 0.4 }));
  const d = (x, y, z) => { let v = 1e9; for (const f of L) v = smin(v, f(x, y, z), 0.07); return Math.max(v, -0.42 - y + 0.07 * Math.sin(x * 5) * Math.cos(z * 4)) * 0.88; };
  return { parts: [P(d, (x, y) => cmix(hex('#7f8fd0'), hex('#ffffff'), smooth(-0.4, 1.7, y)), 0.05), P(ellip(0, 0.42, 0.86, 0.86, 0.62, 0.46), '#aab6ea', 0.12), ...two((q) => P(ellip(q * 0.62, 0.28, 1.2, 0.17, 0.09, 0.08), '#ff9f98', 0.03, { w: 2 })), ...two((q) => P(capsule([q * 0.16, 0.74, 1.36], [q * 0.56, 0.95, 1.2], 0.08, 0.06), '#5a68a8', 0.02, { w: 3 })), P(ellip(0, 0.13, 1.3, 0.26, 0.12, 0.1), '#7a3f5a', 0.02, { w: 4 }), ...two((q) => P(capsule([q * 0.16, 0.2, 1.38], [q * 0.16, 0.09, 1.39], 0.035, 0.012), '#ffffff', 0.004, { w: 5 }))], eyes: two((q) => [q * 0.36, 0.54, 1.27, 0.16, 1, q, 5]), b: [[-2.3, -0.55, -1.6], [2.3, 3.2, 1.6]], n: 84 };
}
// ---- 骨のある四つ足（犬4種・おおかみ）。骨の並びは rig.js と同じ ----
export const BONES = ['hip', 'spine', 'chest', 'neck', 'head', 'jaw', 'earL', 'earR', 'tail1', 'tail2', 'tail3', 'FL1', 'FL2', 'FL3', 'FR1', 'FR2', 'FR3', 'BL1', 'BL2', 'BL3', 'BR1', 'BR2', 'BR3'];
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
export const BREED = {
  collie: { leg: 0.5, fat: 1, len: 1, coat: 'collie', ear: 'half', tail: 'long', head: 1.24 },
  shiba: { leg: 0.47, fat: 1.02, len: 0.94, coat: 'shiba', ear: 'up', tail: 'curl', head: 1.28 },
  corgi: { leg: 0.27, fat: 1.08, len: 1.08, coat: 'corgi', ear: 'big', tail: 'stub', head: 1.34 },
  samoyed: { leg: 0.46, fat: 1.26, len: 0.96, coat: 'samoyed', ear: 'round', tail: 'plume', head: 1.32 },
  wolf: { leg: 0.56, fat: 0.94, len: 1.06, coat: 'wolf', ear: 'up', tail: 'bush', head: 1.16 },
};
// 骨の付け根（立った姿）
export function joints(br) {
  const g = BREED[br]; const L = g.leg; const y = L + 0.17; const z = 0.32 * g.len; const w = 0.14 * Math.sqrt(g.fat); const hy = y + 0.36; const hz = z + 0.32;
  const J = { hip: [0, y + 0.02, -z], spine: [0, y + 0.03, -0.02], chest: [0, y + 0.02, z * 0.75], neck: [0, y + 0.12, z + 0.08], head: [0, hy, hz - 0.02], jaw: [0, hy - 0.06, hz + 0.08], earL: [-0.11 * g.head, hy + 0.13 * g.head, hz - 0.04], earR: [0.11 * g.head, hy + 0.13 * g.head, hz - 0.04], tail1: [0, y + 0.09, -z - 0.15], tail2: [0, y + 0.16, -z - 0.34], tail3: [0, y + 0.22, -z - 0.52] };
  for (const [n, s] of [['L', -1], ['R', 1]]) { J[`F${n}1`] = [s * w, L + 0.02, z]; J[`F${n}2`] = [s * w, L * 0.5, z - 0.035]; J[`F${n}3`] = [s * w, 0.05, z]; J[`B${n}1`] = [s * w, L + 0.02, -z - 0.02]; J[`B${n}2`] = [s * w, L * 0.52, -z + 0.03]; J[`B${n}3`] = [s * w, 0.05, -z - 0.07]; }
  return { J, L, y, z, w, hy, hz };
}
const COAT = {
  collie: { back: '#2f2a36', side: '#2f2a36', belly: '#fffaf0', face: '#2f2a36', muzzle: '#fffaf0', leg: '#fffaf0', tan: '#d98a4a', ear: '#2f2a36', tail: '#2f2a36', tip: '#fffaf0', collar: '#e8463c' },
  shiba: { back: '#e8883a', side: '#ee9a4c', belly: '#fff3e0', face: '#ee9a4c', muzzle: '#fff3e0', leg: '#fff3e0', ear: '#e8883a', tail: '#ee9a4c', tip: '#fff3e0', collar: '#2f6fb8' },
  corgi: { back: '#e0a050', side: '#e8ae62', belly: '#fffaf0', face: '#e8ae62', muzzle: '#fffaf0', leg: '#fffaf0', ear: '#d8944a', tail: '#fffaf0', tip: '#fffaf0', collar: '#1fa08a' },
  samoyed: { back: '#fffdf6', side: '#fffdf6', belly: '#fffdf6', face: '#fffdf6', muzzle: '#fffdf6', leg: '#fffdf6', ear: '#fff2e2', tail: '#fffdf6', tip: '#fffdf6', collar: '#8a5fc8' },
  wolf: { back: '#5a5c70', side: '#7c7f94', belly: '#d8d8e2', face: '#7c7f94', muzzle: '#d8d8e2', leg: '#8b8da0', ear: '#5a5c70', tail: '#6a6c80', tip: '#3c3d4e', collar: null },
};
export function quadSpec(br) {
  const g = BREED[br]; const C = COAT[g.coat]; const { J, y, z, w, hy, hz } = joints(br); const F = g.fat; const h = g.head; const Q = (d, c, bone, k = 0.05, o = {}) => ({ d, c, k, bone: B[bone], ...o }); const H = Object.fromEntries(Object.entries(C).map(([a, b]) => [a, b && hex(b)]));
  const fl = 0; const fur = (d) => d;
  const body = (X, Y, Z) => { if (br === 'collie') { const ruff = smooth(z * 0.35, z * 0.75, Z) * smooth(z + 0.3, z + 0.1, Z * 0.6 + Y * 0.4); return cmix(cmix(H.back, H.belly, smooth(y - 0.06, y - 0.12, Y)), H.belly, clamp(ruff * 1.4)); } return cmix(cmix(H.side, H.back, smooth(y + 0.02, y + 0.14, Y)), H.belly, Math.max(smooth(y - 0.04, y - 0.12, Y), smooth(z + 0.02, z + 0.16, Z) * smooth(y + 0.16, y + 0.02, Y))); };
  const parts = [
    Q(fur(ellip(0, y + 0.01, -z + 0.02, 0.165 * F, 0.18 * F, 0.22)), body, 'hip', 0.1), Q(fur(ellip(0, y + 0.02, 0, 0.16 * F, 0.17 * F, 0.27 * g.len)), body, 'spine', 0.12), Q(fur(ellip(0, y - 0.01, z * 0.85, 0.185 * F, 0.215 * F, 0.23)), body, 'chest', 0.12),
    Q(fur(capsule([0, y + 0.08, z + 0.06], [0, hy - 0.05, hz - 0.08], 0.15 * F, 0.12)), (X, Y, Z) => (br === 'collie' ? H.belly : cmix(H.belly, H.side, smooth(-0.05, 0.07, Y - hy + 0.2 - (Z - z - 0.1) * 0.9))), 'neck', 0.1),
  ];
  if (br === 'samoyed') parts.push(Q(fluff(0, y + 0.01, -z * 0.95, 0.17, 0.17, 0.17, { n: 18, r: 0.09, k: 0.05 }), body, 'hip', 0.07), Q(fluff(0, y + 0.02, 0, 0.18, 0.17, 0.24, { n: 24, r: 0.09, k: 0.05 }), body, 'spine', 0.07), Q(fluff(0, y - 0.01, z * 0.9, 0.2, 0.22, 0.19, { n: 24, r: 0.1, k: 0.05 }), body, 'chest', 0.07), Q(fluff(0, hy - 0.2, hz - 0.13, 0.15, 0.1, 0.12, { n: 14, r: 0.09, k: 0.05 }), body, 'neck', 0.06), Q(fluff(0, hy - 0.02, hz - 0.03, 0.15 * h, 0.12 * h, 0.09 * h, { n: 14, r: 0.07, k: 0.05 }), C.face, 'head', 0.05));
  if (br === 'collie') parts.push(Q(fluff(0, y + 0.01, z * 1.0, 0.15, 0.2, 0.17, { n: 22, r: 0.085, k: 0.04 }), C.belly, 'chest', 0.05), Q(fluff(0, hy - 0.2, hz - 0.15, 0.13, 0.1, 0.12, { n: 16, r: 0.08, k: 0.04 }), C.belly, 'neck', 0.05), Q(fluff(0, y - 0.03, -z * 0.9, 0.13, 0.14, 0.15, { n: 14, r: 0.075, k: 0.05 }), body, 'hip', 0.06));
  if (br === 'wolf') parts.push(Q(fluff(0, y + 0.13, z * 0.9, 0.09, 0.06, 0.17, { n: 12, r: 0.06, k: 0.03, spike: 0.08 }), C.back, 'chest', 0.04), Q(fluff(0, hy - 0.16, hz - 0.18, 0.1, 0.1, 0.09, { n: 12, r: 0.055, k: 0.03, spike: 0.08 }), C.back, 'neck', 0.04));
  if (C.collar) parts.push(Q((X, Y, Z) => { const c = [0, hy - 0.16, hz - 0.13]; const n = [0, 0.78, 0.62]; const t = (Y - c[1]) * n[1] + (Z - c[2]) * n[2]; const px = X; const py = Y - c[1] - n[1] * t; const pz = Z - c[2] - n[2] * t; return (len(len(px, py, pz) - (br === 'samoyed' ? 0.17 : br === 'collie' ? 0.152 : 0.13) * Math.sqrt(F), t) - 0.026) * 0.9; }, C.collar, 'neck', 0.01, { w: 4 }), Q(sphere(0, hy - 0.265, hz + (br === 'samoyed' ? 0.045 : br === 'collie' ? 0.025 : 0), 0.045), '#ffcf33', 'neck', 0.006, { w: 5 }));
  const faceC = (X, Y, Z) => { const X1 = Math.abs(X); const bl = br === 'collie' ? smooth(0.05, 0.028, X1) * smooth(hz - 0.1, hz, Z) : 0; const mu = smooth(hy + 0.005, hy - 0.04, Y - X1 * 0.4); let c = cmix(H.face, H.muzzle, Math.max(bl, mu)); if (br === 'collie') { const e = len(X1 - 0.085 * h, Y - hy - 0.095 * h); c = cmix(c, hex(C.tan), smooth(0.034, 0.02, e)); } if (br === 'shiba') { const e = len(X1 - 0.07 * h, Y - hy - 0.1 * h); c = cmix(c, H.muzzle, smooth(0.03, 0.018, e)); } return c; };
  parts.push(Q(fur(ellip(0, hy, hz, 0.158 * h, 0.15 * h, 0.165 * h)), faceC, 'head', 0.06), Q(ellip(0, hy - 0.045 * h, hz + 0.16 * h, 0.078 * h, 0.062 * h, (br === 'wolf' ? 0.17 : 0.13) * h), faceC, 'head', 0.06), Q(ellip(0, hy - 0.015 * h, hz + (br === 'wolf' ? 0.325 : 0.283) * h, 0.036 * h, 0.028 * h, 0.026 * h), '#2a2028', 'head', 0.006, { w: 5 }), Q(ellip(0, hy - 0.098 * h, hz + 0.13 * h, 0.052 * h, 0.022 * h, 0.105 * h), C.muzzle, 'jaw', 0.012, { w: 1.4 }), Q(ellip(0, hy - 0.083 * h, hz + 0.14 * h, 0.036 * h, 0.012 * h, 0.09 * h), '#ff7f8a', 'jaw', 0.004, { w: 4 }));
  for (const [n, s] of [['earL', -1], ['earR', 1]]) { const e = J[n]; const tall = { half: 0.17, up: 0.16, big: 0.22, round: 0.12 }[g.ear] * h; const bw = { half: 0.078, up: 0.072, big: 0.088, round: 0.072 }[g.ear] * h; parts.push(Q((X, Y, Z) => { const t = clamp((Y - e[1] + 0.04) / (tall + 0.04)); const cx = e[0] + s * t * 0.045; const cz = e[2] + (g.ear === 'half' ? smooth(0.5, 1, t) * 0.1 : 0); const r = mix(bw, g.ear === 'round' ? bw * 0.55 : g.ear === 'half' ? 0.03 : 0.012, t ** 1.2); return Math.max(len(X - cx, (Z - cz) * 1.8) - r, e[1] - 0.05 - Y, Y - e[1] - tall) * 0.62; }, (X, Y, Z) => (Z > e[2] + 0.012 && Math.abs(X - e[0] - s * 0.02) < bw * 0.5 && Y < e[1] + tall * 0.7 && br !== 'wolf' ? hex('#ffc0b0') : H.ear), n, 0.02, { w: 1.6 })); }
  const legC = (up) => (X, Y) => (br === 'collie' ? cmix(H.leg, H.back, smooth(g.leg * 0.78, g.leg * 1.0, Y)) : cmix(H.leg, H.side, smooth(g.leg * 0.5, g.leg * 0.95, Y)));
  for (const [n, s] of [['L', -1], ['R', 1]]) for (const e of ['F', 'B']) { const a = J[`${e}${n}1`]; const b = J[`${e}${n}2`]; const c = J[`${e}${n}3`]; const th = e === 'B' ? 0.1 : 0.082; parts.push(Q(capsule([a[0], a[1] + 0.04, a[2]], b, th * F, 0.056), legC(1), `${e}${n}1`, 0.06), Q(capsule(b, c, 0.055, 0.046), legC(0), `${e}${n}2`, 0.02), Q(ellip(c[0], 0.045, c[2] + 0.03, 0.062, 0.045, 0.085), C.leg, `${e}${n}3`, 0.03)); }
  const t1 = J.tail1; const t2 = J.tail2; const t3 = J.tail3; const tip = [0, t3[1] + 0.05, t3[2] - 0.16];
  if (g.tail === 'stub') parts.push(Q(fur(ellip(0, t1[1], t1[2] - 0.02, 0.06, 0.06, 0.08)), C.tail, 'tail1', 0.05)); else {
    const r = { long: [0.06, 0.085, 0.07, 0.02], curl: [0.075, 0.09, 0.08, 0.05], plume: [0.08, 0.13, 0.13, 0.06], bush: [0.055, 0.1, 0.09, 0.02] }[g.tail]; const tc = (X, Y, Z) => cmix(H.tail, H.tip, smooth(t3[2] + 0.02, t3[2] - 0.08, Z)); parts.push(Q(fur(capsule([0, t1[1] - 0.03, t1[2] + 0.06], t2, r[0], r[1])), tc, 'tail1', 0.07), Q(fur(capsule(t2, t3, r[1], r[2])), tc, 'tail2', 0.05), Q(fur(capsule(t3, tip, r[2], r[3])), tc, 'tail3', 0.05));
  }
  const er = (br === 'wolf' ? 0.03 : 0.034) * h; const eyes = two((q) => [q * 0.076 * h, hy + 0.03 * h, hz + 0.128 * h, er, br === 'wolf' ? 4 : 0, q, B.head]);
  return { parts, eyes, b: [[-0.36 * F, -0.02, tip[2] - 0.1], [0.36 * F, hy + 0.46 * h, hz + 0.42]], n: 104, skin: true };
}
export function rockSpec(i) { const f = [ellip(0, 0.3, 0, 0.85, 0.62, 0.7), ellip(0.4, 0.2, 0.3, 0.5, 0.4, 0.45), ellip(-0.45, 0.15, -0.2, 0.5, 0.35, 0.5)]; return { parts: [P((x, y, z) => { let v = 1e9; for (const g of f) v = smin(v, g(x, y, z), 0.1); const q = Math.max(Math.abs(x * 0.8 + y * 0.6 + i) - 0.85, -9); return Math.max(v, q * 0.6) - 0.05 * noise(x * 3 + i * 7, y * 3, z * 3); }, (x, y, z) => (y > 0.62 + noise(x * 4, 0, z * 4) * 0.2 ? hex('#8fc46a') : cmix(hex('#8f88a8'), hex('#c9c2d4'), smooth(0, 0.8, y))), 0.05)], eyes: [], b: [[-1.2, -0.15, -1.1], [1.2, 1.15, 1.1]], n: 26 }; }
export const SPECS = { sheep: sheepSpec, cloud: cloudSpec, quad: quadSpec, boss: bossSpec, rock: (n) => rockSpec(Number(n)) };
