// 式 → 網目 → 目を足す → 骨や部品の重みを取る。Worker とその場の両方で使う。
import { mesh, blend, hex } from './sdf.js';
import { SPECS } from './models.js';
// 目の玉（黒・白・光）を、同じ網目に足す
function ballInto(out, cx, cy, cz, rx, ry, rz, color, part, seg = 9, ring = 7, yaw = 0) {
  const base = out.pos.length / 3; const c = hex(color); const cs = Math.cos(yaw); const sn = Math.sin(yaw);
  for (let j = 0; j <= ring; j++) for (let i = 0; i <= seg; i++) { const v = (j / ring) * Math.PI; const u = (i / seg) * Math.PI * 2; const nx = Math.sin(v) * Math.cos(u); const ny = Math.cos(v); const nz = Math.sin(v) * Math.sin(u); const X = nx * rx; const Z = nz * rz; out.pos.push(cx + X * cs + Z * sn, cy + ny * ry, cz - X * sn + Z * cs); out.nor.push(nx * cs + nz * sn, ny, -nx * sn + nz * cs); out.col.push(...c); out.part.push(part); }
  for (let j = 0; j < ring; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i; const b = a + seg + 1; out.idx.push(a, a + 1, b, b, a + 1, b + 1); }
}
function eyes(list, out) {
  for (const [x, y, z, r, k, side, part] of list) {
    const yaw = side * 0.42; const f = (dx, dy, dz) => [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), y + dy, z - dx * Math.sin(yaw) + dz * Math.cos(yaw)]; const put = (dx, dy, dz, a, b, c, col, s, t) => ballInto(out, ...f(dx, dy, dz), a, b, c, col, part, s, t, yaw);
    if (k === 0) { put(0, 0, 0, r * 0.86, r * 1.15, r * 0.55, '#241a22'); put(-r * 0.26, r * 0.46, r * 0.42, r * 0.3, r * 0.34, r * 0.16, '#ffffff', 6, 4); }
    if (k === 1 || k === 2 || k === 4) { put(0, 0, 0, r, r * 1.05, r * 0.55, k === 4 ? '#ffd23a' : '#ffffff'); put(-side * r * 0.18, 0, r * 0.36, r * 0.5, r * 0.62, r * 0.28, '#241a22', 8, 5); put(-side * r * 0.18 - r * 0.16, r * 0.26, r * 0.6, r * 0.18, r * 0.2, r * 0.08, '#ffffff', 5, 4); if (k === 2) put(0, r * 0.45, r * 0.04, r * 1.1, r * 0.72, r * 0.64, '#ffe0c8'); }
    if (k === 3) for (let i = -3; i <= 3; i++) { const t = i / 3; put(t * r * 1.15, -(t * t) * r * 0.6 + r * 0.3, 0.004, r * 0.26, r * 0.2, r * 0.3, '#3a2630', 5, 4); }
  }
}
export function build({ kind, name, q = 1 }) {
  const y = SPECS[kind](name); const sdf = blend(y.parts); const m = mesh(sdf, { min: y.b[0], max: y.b[1], n: Math.max(16, Math.round(y.n * q)), aoLen: (y.b[1][0] - y.b[0][0]) * 0.13, ao: 0.42, slack: 1.7 });
  const N = m.position.length / 3; const out = { pos: [], nor: [], col: [], part: [], idx: [] }; eyes(y.eyes, out); const E = out.pos.length / 3;
  const cat = (a, b) => { const r = new Float32Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; }; const index = new Uint32Array(m.index.length + out.idx.length); index.set(m.index); for (let i = 0; i < out.idx.length; i++) index[m.index.length + i] = out.idx[i] + N;
  const r = { position: cat(m.position, out.pos), normal: cat(m.normal, out.nor), color: cat(m.color, out.col), index: N + E > 65535 ? index : new Uint16Array(index), box: y.b };
  // 重み：色と同じく、近い部品ほど大きい
  if (y.skin) {
    const nb = 23; const si = new Uint16Array((N + E) * 4); const sw = new Float32Array((N + E) * 4); const W = new Float64Array(nb);
    for (let i = 0; i < N; i++) { const x = m.position[i * 3]; const Y = m.position[i * 3 + 1]; const z = m.position[i * 3 + 2]; W.fill(0); for (const p of y.parts) W[p.bone] = Math.max(W[p.bone], Math.exp(-Math.max(0, p.d(x, Y, z)) / 0.022)); const top = [...W.keys()].sort((a, b) => W[b] - W[a]).slice(0, 4); const s = top.reduce((a, b) => a + W[b], 0) || 1; top.forEach((b, j) => { si[i * 4 + j] = b; sw[i * 4 + j] = W[b] / s; }); }
    for (let i = 0; i < E; i++) { si[(N + i) * 4] = out.part[i]; sw[(N + i) * 4] = 1; } r.skinIndex = si; r.skinWeight = sw;
  } else {
    const a = new Float32Array((N + E) * 2);
    for (let i = 0; i < N; i++) { const x = m.position[i * 3]; const Y = m.position[i * 3 + 1]; const z = m.position[i * 3 + 2]; let s = 0; const w = [0, 0, 0, 0, 0, 0, 0]; for (const p of y.parts) { const v = Math.exp(-Math.max(0, p.d(x, Y, z)) / 0.03); w[p.part ?? 0] = Math.max(w[p.part ?? 0], v); } s = w.reduce((q1, q2) => q1 + q2, 0) || 1; let b = 0; for (let j = 1; j < 7; j++) if (w[j] > w[b]) b = j; if (b === 0) { let c = 1; for (let j = 2; j < 7; j++) if (w[j] > w[c]) c = j; b = c; } a[i * 2] = b; a[i * 2 + 1] = w[b] / s; }
    for (let i = 0; i < E; i++) { a[(N + i) * 2] = out.part[i]; a[(N + i) * 2 + 1] = 1; } r.part = a;
  }
  return r;
}
