// 立体を裏で作る（画面を止めない）
import { build } from './build.js';
self.onmessage = (e) => { const m = build(e.data); self.postMessage({ key: `${e.data.kind}:${e.data.name}`, m }, Object.values(m).filter((v) => v.buffer).map((v) => v.buffer)); };
