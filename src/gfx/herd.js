// 羊の群れ：種類ごとに1回の描画（InstancedMesh）。足・頭・毛のふくらみ・静電気は頂点シェーダで動かす。
import { T, got } from './assets.js';
import { poster, G } from './poster.js';
const VERT = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    attribute vec2 aPart; attribute vec4 iA; attribute vec4 iB; uniform float uTime; varying float vGlow; varying float vWool;
    mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}`)
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float pid=floor(aPart.x+.5), pw=aPart.y; float ph0=iA.x, amp=iA.y, puff=iA.z, nod=iA.w, fold=iB.w;
      float legA=0.; if(pid>.5&&pid<4.5){ float off=(pid<1.5||pid>3.5)?0.:3.14159; legA=sin(ph0*6.28318+off)*amp*.85*smoothstep(.3,.7,pw); }
      float headA=(pid>4.5&&pid<5.5)?nod*smoothstep(.15,.75,pw):0.;
      if(legA!=0.) objectNormal.yz=r2(legA)*objectNormal.yz; if(headA!=0.) objectNormal.yz=r2(headA)*objectNormal.yz;`)
    .replace('#include <begin_vertex>', `vec3 transformed=position;
      if(pid>.5&&pid<4.5){ float k=smoothstep(.25,.7,pw); transformed.yz=(r2(legA)*(transformed.yz-vec2(.36,position.z>0.?.19:-.19)))+vec2(.36,position.z>0.?.19:-.19); transformed.y=mix(transformed.y,.24+transformed.y*.3,fold*k); }
      if(headA!=0.){ vec2 pv=vec2(.55,.26); transformed.yz=r2(headA)*(transformed.yz-pv)+pv; }
      if(pid>5.5) transformed.x+=sin(uTime*14.+ph0*9.)*.03*pw;
      float wool=(pid<.5||pw<.4)?1.:1.-smoothstep(.4,.7,pw); if(pid>4.5&&pid<5.5) wool*=.25; vWool=wool;
      float st=hs(floor(position*22.)); transformed+=normal*wool*(puff*.07+puff*puff*.16*st*st*(.8+.2*sin(uTime*31.+st*40.)));
      transformed.y*=iB.x; transformed.xz/=sqrt(max(.2,iB.x)); vGlow=iB.y;`);
};
const FRAG = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; varying float vWool;').replace('vec2 gp=floor', 'outgoingLight+=vGlow*vec3(1.,.8,.22)*(.15+.85*vWool)*(.16+rf*1.5); vec2 gp=floor'); };
const M = new T.Matrix4(); const Q = new T.Quaternion(); const Q2 = new T.Quaternion(); const E = new T.Euler(0, 0, 0, 'YXZ'); const Pv = new T.Vector3(); const Sv = new T.Vector3(); const X = new T.Vector3(1, 0, 0);
export class Herd {
  constructor(scene, max = 140) { this.scene = scene; this.max = max; this.mesh = {}; this.n = {}; this.mem = new Map(); const g = new T.IcosahedronGeometry(0.46, 1); g.scale(0.95, 0.9, 1.1); g.translate(0, 0.52, 0); const m = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.sh = new T.InstancedMesh(g, m, max); this.sh.castShadow = true; this.sh.frustumCulled = false; scene.add(this.sh); }
  kind(k) {
    if (this.mesh[k]) return this.mesh[k]; const src = got('sheep', k); if (!src) return null; const g = src.clone(); const a = new T.InstancedBufferAttribute(new Float32Array(this.max * 4), 4).setUsage(T.DynamicDrawUsage); const b = new T.InstancedBufferAttribute(new Float32Array(this.max * 4), 4).setUsage(T.DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b);
    const m = new T.InstancedMesh(g, poster({ vert: VERT, frag: FRAG, key: 'herd', rim: 0.3 }), this.max); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; this.scene.add(m); this.mesh[k] = { m, a: a.array, b: b.array, aa: a, bb: b }; return this.mesh[k];
  }
  begin() { for (const k in this.mesh) this.n[k] = 0; this.total = 0; }
  // o：{ k, x, y, z, dir, pitch, roll, tumble, scale, phase, amp, puff, nod, squash, glow, fold }
  put(o) {
    const e = this.kind(o.k); if (!e) return; const i = this.n[o.k] ?? 0; if (i >= this.max) return; this.n[o.k] = i + 1; const sc = o.scale ?? 1;
    E.set(o.pitch ?? 0, o.dir ?? 0, o.roll ?? 0); Q.setFromEuler(E); if (o.tumble) { Q2.setFromAxisAngle(X, o.tumble); Q.multiply(Q2); Pv.set(0, 0.5 * sc, 0).applyQuaternion(Q); Pv.set(o.x - Pv.x, o.y + 0.5 * sc - Pv.y, o.z - Pv.z); } else Pv.set(o.x, o.y, o.z);
    Sv.setScalar(sc); M.compose(Pv, Q, Sv); e.m.setMatrixAt(i, M); if (this.total < this.max) this.sh.setMatrixAt(this.total++, M);
    e.a.set([o.phase ?? 0, o.amp ?? 0, o.puff ?? 0, o.nod ?? 0], i * 4); e.b.set([o.squash ?? 1, o.glow ?? 0, 0, o.fold ?? 0], i * 4);
  }
  end() { for (const k in this.mesh) { const e = this.mesh[k]; e.m.count = this.n[k] ?? 0; if (e.m.count) { e.m.instanceMatrix.needsUpdate = true; e.aa.needsUpdate = true; e.bb.needsUpdate = true; } } this.sh.count = this.total; this.sh.instanceMatrix.needsUpdate = true; }
}
export { G };
