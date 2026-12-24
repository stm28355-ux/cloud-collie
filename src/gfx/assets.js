// 立体を裏の4人（Worker）で作り、できた順に渡す。使えないブラウザでは、その場で作る
import * as T from '../vendor/three.module.js';
export { T };
const done = new Map(); const wait = new Map(); const queue = []; let pool = null; let q = 1; const c0 = new T.Color(); export const count = { all: 0, done: 0 };
export const setQuality = (v) => { q = v; };
export function toGeo(m) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(m.position, 3)); g.setAttribute('normal', new T.BufferAttribute(m.normal, 3));
  const c = new Float32Array(m.color.length); for (let i = 0; i < c.length; i += 3) { c0.setRGB(m.color[i], m.color[i + 1], m.color[i + 2], T.SRGBColorSpace); c[i] = c0.r; c[i + 1] = c0.g; c[i + 2] = c0.b; }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); if (m.part) g.setAttribute('aPart', new T.BufferAttribute(m.part, 2)); if (m.skinIndex) { g.setAttribute('skinIndex', new T.BufferAttribute(m.skinIndex, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(m.skinWeight, 4)); }
  g.setIndex(new T.BufferAttribute(m.index, 1)); g.computeBoundingSphere(); return g;
}
function start() { pool = []; for (let i = 0; i < Math.min(6, Math.max(2, (navigator.hardwareConcurrency ?? 4) - 1)); i++) { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.job = null; w.onmessage = (e) => { finish(e.data.key, e.data.m); w.job = null; pump(); }; w.onerror = () => { const j = w.job; pool = pool.filter((x) => x !== w); if (j) queue.unshift(j); if (!pool.length) here(); else pump(); }; pool.push(w); } }
async function here() { const { build } = await import('./build.js'); while (queue.length) { const j = queue.shift(); finish(`${j.kind}:${j.name}`, build(j)); await new Promise((r) => setTimeout(r)); } }
function finish(key, m) { const g = toGeo(m); g.userData.box = m.box; done.set(key, g); count.done++; wait.get(key)?.res(g); }
function pump() { for (const w of pool) if (!w.job && queue.length) { w.job = queue.shift(); w.postMessage(w.job); } }
export function load(kind, name) {
  const key = `${kind}:${name}`; if (done.has(key)) return Promise.resolve(done.get(key));
  if (!wait.has(key)) { let res; const p = new Promise((r) => { res = r; }); wait.set(key, { p, res }); count.all++; queue.push({ kind, name, q: q * (kind === 'sheep' ? 0.76 : 1) }); /* 羊は130匹並ぶので、面を少なめに */ try { if (!pool) start(); pool.length ? pump() : here(); } catch { pool = []; here(); } }
  return wait.get(key).p;
}
export const got = (kind, name) => done.get(`${kind}:${name}`);
