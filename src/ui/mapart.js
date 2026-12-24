// 登山地図：場所の高さの式から、等高線・色分け・木や風車の記号を描く（絵と本物の地形がずれない）
import { PLACES } from '../core/places.js';
const memo = {};
export function island(id, px = 260, off = false) {
  const key = `${id}${px}${off}`; if (memo[key]) return memo[key]; const pl = PLACES.find((p) => p.id === id); const cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d'); const im = g.createImageData(px, px); const R = pl.R + 1.5; const S = (R * 2.12) / px; const H = new Float32Array(px * px).fill(-99);
  for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) { const x = (i - px / 2) * S; const z = (j - px / 2) * S; const a = Math.atan2(z, x); if (Math.hypot(x, z) < R + Math.sin(a * 5) * 0.8 + Math.sin(a * 11) * 0.5) H[j * px + i] = pl.h(x, z); }
  const T = pl.snow ? [[196, 222, 236], [224, 240, 248], [255, 255, 255], [255, 255, 255]] : [[150, 200, 120], [188, 220, 134], [232, 226, 140], [238, 196, 128]];
  for (let j = 1; j < px - 1; j++) for (let i = 1; i < px - 1; i++) { const k = j * px + i; const h = H[k]; if (h < -50) continue; const b = Math.floor(h / 0.75); const line = [H[k - 1], H[k + 1], H[k - px], H[k + px]].some((q) => q > -50 && Math.floor(q / 0.75) > b); const edge = [H[k - 2], H[k + 2], H[k - 2 * px], H[k + 2 * px]].some((q) => !(q > -50)); const u = Math.min(2.99, Math.max(0, (h + 1) / 2.6)); const c0 = T[Math.floor(u)]; const c1 = T[Math.floor(u) + 1]; const f = u % 1; const sh = 1 + Math.max(-0.16, Math.min(0.12, (H[k + 1 + px] > -50 ? h - H[k + 1 + px] : 0) * -0.9)); let c = c0.map((v, q) => (v + (c1[q] - v) * f) * sh); if (line) c = c.map((v, q) => v * [0.74, 0.62, 0.5][q]); if (edge) c = [92, 70, 60]; if (off) { const m = (c[0] + c[1] + c[2]) / 3; c = c.map((v) => m * 0.35 + 150); } im.data.set([...c, 255], k * 4); }
  g.putImageData(im, 0, 0); const P = (p) => [p.x / S + px / 2, p.z / S + px / 2]; const u = px / 260;
  g.fillStyle = off ? '#8d9296' : '#2f7d52'; for (const t of pl.trees) { const [x, y] = P(t); g.beginPath(); g.moveTo(x, y - 8 * u); g.lineTo(x + 5 * u, y + 4 * u); g.lineTo(x - 5 * u, y + 4 * u); g.fill(); }
  for (const m of pl.mills ?? []) { const [x, y] = P(m); g.strokeStyle = off ? '#777' : '#c8362a'; g.lineWidth = 3 * u; g.beginPath(); for (const [a, b] of [[-8, -8], [8, -8]]) { g.moveTo(x + a * u, y + b * u - 4 * u); g.lineTo(x - a * u, y - b * u - 4 * u); } g.stroke(); g.fillStyle = '#3a3a48'; g.fillRect(x - 2.5 * u, y - 3 * u, 5 * u, 12 * u); }
  return (memo[key] = cv.toDataURL());
}
