// 札や帖に使う小さな顔の絵。本物の立体を1匹ずつ写して、画像にする（絵と本物がずれない）
import { T, got } from './assets.js';
import { poster } from './poster.js';
import { Quad } from './rig.js';
const S = 176;
export function portraits(R, list) {
  const sc = new T.Scene(); const key = new T.DirectionalLight('#fff2dc', 2.7); key.position.set(2, 4, 5); const hemi = new T.HemisphereLight('#e8f6ff', '#ffe9b8', 1.5); sc.add(key, hemi); const cam = new T.PerspectiveCamera(26, 1, 0.1, 50); const rt = new T.WebGLRenderTarget(S, S, { samples: 4 }); const buf = new Uint8Array(S * S * 4); const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'); const lut = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) { const v = i / 255; lut[i] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); }
  const ac = R.getClearAlpha(); const cc = R.getClearColor(new T.Color()); const out = {}; R.setClearColor('#ffffff', 0);
  for (const [kind, name] of list) {
    let o; let dis = null; if (kind === 'sheep') { o = new T.Mesh(got('sheep', name), poster({ rim: 0.15 })); dis = o.material; o.rotation.y = 0.5; sc.add(o); const b = new T.Box3().setFromObject(o); const c = b.getCenter(new T.Vector3()); const z = b.getSize(new T.Vector3()); const r = Math.max(z.x, z.y) * 0.56; cam.position.set(c.x, c.y + r * 1.1, c.z + r / Math.tan(0.227) * 1.04); cam.lookAt(c); } else { const q = new Quad(name, { scale: 1 }); q.pose.sit = 1; q.pose.happy = true; for (let i = 0; i < 40; i++) q.update(0.03, { x: 0, y: 0, z: 0, dir: 0.55, speed: 0 }, () => 0); o = q.root; dis = q.mat; sc.add(o); const b = new T.Box3().setFromObject(o); const r = name === 'samoyed' ? 0.95 : name === 'corgi' ? 0.74 : 0.86; cam.position.set(0.1, r * 1.35, r * 4.7); cam.lookAt(0.06, r * 0.86, 0.1); void b; }
    R.setRenderTarget(rt); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, S, S, buf); const im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = ((S - 1 - y) * S + x) * 4; const b = (y * S + x) * 4; const al = buf[a + 3]; const k = al ? 255 / al : 0; for (let i = 0; i < 3; i++) im.data[b + i] = lut[Math.min(255, Math.round(buf[a + i] * k))]; im.data[b + 3] = al; } g.putImageData(im, 0, 0); out[name] = cv.toDataURL(); sc.remove(o); dis?.dispose?.();
  }
  R.setRenderTarget(null); R.setClearColor(cc, ac); rt.dispose(); return out;
}
