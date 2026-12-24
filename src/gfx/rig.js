// 四つ足の動き：骨・歩き方（歩く／速歩／駆ける）・足の置き場から逆に解く膝（IK）・耳としっぽの遅れ。
import { T, got } from './assets.js';
import { poster } from './poster.js';
import { BONES, BREED, joints } from './models.js';
const PARENT = { hip: null, spine: 'hip', chest: 'spine', neck: 'chest', head: 'neck', jaw: 'head', earL: 'head', earR: 'head', tail1: 'hip', tail2: 'tail1', tail3: 'tail2', FL1: 'chest', FL2: 'FL1', FL3: 'FL2', FR1: 'chest', FR2: 'FR1', FR3: 'FR2', BL1: 'hip', BL2: 'BL1', BL3: 'BL2', BR1: 'hip', BR2: 'BR1', BR3: 'BR2' };
const LEGS = ['FL', 'FR', 'BL', 'BR']; const lerp = (a, b, t) => a + (b - a) * t; const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// 足の順番（1周の中で地面に着く時）。駆け足は 後ろ2本 → 前2本
const GAIT = { walk: { off: [0.25, 0.75, 0, 0.5], duty: 0.62 }, trot: { off: [0, 0.5, 0.5, 0], duty: 0.46 }, run: { off: [0.42, 0.56, 0, 0.13], duty: 0.27 } };
const V = new T.Vector3();
export class Quad {
  constructor(breed, { scale = 1 } = {}) {
    this.breed = breed; this.J = joints(breed); this.g = BREED[breed]; const src = got('quad', breed); const bones = BONES.map((n) => { const b = new T.Bone(); b.name = n; return b; }); this.b = Object.fromEntries(BONES.map((n, i) => [n, bones[i]])); this.rest = {};
    for (const n of BONES) { const p = PARENT[n]; const a = this.J.J[n]; const q = p ? this.J.J[p] : [0, 0, 0]; this.rest[n] = [a[0] - q[0], a[1] - q[1], a[2] - q[2]]; this.b[n].position.set(...this.rest[n]); this.b[n].rotation.order = 'YXZ'; if (p) this.b[p].add(this.b[n]); }
    this.mat = poster({ rim: 0.5, key: 'quad' }); const m = (this.mesh = new T.SkinnedMesh(src, this.mat)); m.add(this.b.hip); m.updateMatrixWorld(true); m.bind(new T.Skeleton(bones)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    this.root = new T.Group(); this.root.add(m); this.root.scale.setScalar(scale); this.scale = scale;
    // 足1本：上の骨と下の骨の長さ、もとの角度
    this.leg = LEGS.map((n) => { const a = this.J.J[`${n}1`]; const b = this.J.J[`${n}2`]; const c = this.J.J[`${n}3`]; const u = [b[2] - a[2], b[1] - a[1]]; const l = [c[2] - b[2], c[1] - b[1]]; return { n, side: Math.sign(a[0]), front: n[0] === 'F', hip: a, foot: c, U: Math.hypot(...u), D: Math.hypot(...l), ua: Math.atan2(u[0], -u[1]), la: Math.atan2(l[0], -l[1]), g: 0 }; });
    this.ph = 0; this.sp = 0; this.dir = 0; this.lean = 0; this.pit = 0; this.ear = [0, 0]; this.earV = [0, 0]; this.tw = 0; this.t = Math.random() * 9; this.pose = { sit: 0, jaw: 0, look: 0, tilt: 0, crouch: 0, bark: 0, lookY: 0, shiver: 0 }; this.pre = null; this.air = 0;
  }
  // 金のカウベル（印12個）：首輪の下にさげる。骨の子なので、走ると一緒にゆれる
  bell(on) {
    if (on && !this.cow) { const g = new T.CylinderGeometry(0.045, 0.085, 0.12, 8, 1); const n = g.attributes.position.count; const c = new Float32Array(n * 3); const k = new T.Color('#ffb81c'); for (let i = 0; i < n; i++) c.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); const m = (this.cow = new T.Mesh(g, poster({ rim: 0.6, key: 'cow' }))); const q = this.J.J; const a = q.neck; const h = q.head; m.position.set(0, (h[1] - a[1]) * 0.3 - 0.13, (h[2] - a[2]) * 0.3 + 0.17); m.rotation.x = -0.25; m.castShadow = true; this.b.neck.add(m); }
    if (this.cow) this.cow.visible = !!on;
  }
  // s：{ x, y, z, dir, speed }。ground(x,z) で足の高さを合わせる
  update(dt, s, ground) {
    const P = this.pose; const b = this.b; const L = this.J.L; this.t += dt; const k = 1 - Math.exp(-12 * dt); this.sp += (s.speed / this.scale - this.sp) * k; const v = this.sp;
    let dd = (s.dir - this.dir) % (Math.PI * 2); if (dd > Math.PI) dd -= Math.PI * 2; if (dd < -Math.PI) dd += Math.PI * 2; const turnV = dt > 0 ? (dd * Math.min(1, dt * 14)) / dt : 0; this.dir += dd * Math.min(1, dt * 14);
    this.lean += (clamp(-turnV * v * 0.022, -0.42, 0.42) - this.lean) * (1 - Math.exp(-8 * dt));
    const run = sm(3.6, 5.6, v); const trot = sm(1.2, 2.4, v) * (1 - run); const walk = 1 - run - trot; const move = sm(0.12, 0.7, v); const strideL = (lerp(1.05, 2.1, run) + 0.16 * v * run) * (L / 0.5) ** 0.6; this.ph = (this.ph + (v * dt) / strideL) % 1; const ph = this.ph;
    const fx = Math.sin(s.dir); const fz = Math.cos(s.dir); const e = 0.45 * this.scale; const slope = Math.atan2(ground(s.x + fx * e, s.z + fz * e) - ground(s.x - fx * e, s.z - fz * e), 2 * e); this.pit += (slope - this.pit) * (1 - Math.exp(-10 * dt));
    this.root.position.set(s.x, s.y + this.air, s.z); this.root.rotation.set(-this.pit, this.dir, 0, 'YXZ');
    // 体：駆け足は背中を丸めて伸ばす
    const c = Math.sin(ph * Math.PI * 2 + 0.6); const c2 = Math.sin(ph * Math.PI * 4); const breathe = Math.sin(this.t * 2.6) * 0.012; const fl = run * 0.3;
    const bob = run * (0.055 * Math.sin(ph * Math.PI * 2 + 2.2)) + trot * 0.028 * c2 + walk * move * 0.012 * c2 - P.crouch * 0.18 * L - P.sit * 0.5 * L + breathe * (1 - move) * 0.6; const shiver = P.shiver * Math.sin(this.t * 60) * 0.012;
    const hipX = c * fl * 0.55 - P.sit * 0.52 * Math.min(1, L / 0.46) + run * 0.02; const spX = -c * fl + P.sit * 0.12; const chX = -c * fl * 0.35 + P.sit * 0.1 + P.crouch * 0.08; const lean = this.lean;
    b.hip.position.set(this.rest.hip[0] + shiver, this.rest.hip[1] + bob - lean * lean * 0.05, this.rest.hip[2] - P.sit * 0.02); b.hip.rotation.set(hipX, 0, lean); b.spine.rotation.set(spX, clamp(turnV * 0.025, -0.25, 0.25), 0); b.chest.rotation.set(chX, clamp(turnV * 0.03, -0.3, 0.3), 0);
    const nk = hipX + spX + chX; b.neck.rotation.set(-nk * 0.6 - run * 0.02 + run * 0.32 - P.look * 0.3 + P.crouch * 0.3 + P.sit * 0.0, clamp(turnV * 0.05, -0.4, 0.4) + P.lookY * 0.5, -lean * 0.4); b.head.rotation.set(-nk * 0.4 - run * 0.3 - P.look * 0.55 + Math.sin(this.t * 1.7) * 0.03 * (1 - move) - P.bark * 0.5, P.lookY * 0.5, P.tilt - lean * 0.4); b.jaw.rotation.x = 0.1 + P.jaw * 0.5 + P.bark * 0.75 + (0.07 + 0.07 * Math.sin(this.t * 11)) * (0.4 + run);
    // 耳としっぽ：ばねで遅れてついてくる
    for (let i = 0; i < 2; i++) { const goal = -run * 0.75 + c * run * 0.35 - P.bark * 0.3; this.earV[i] += ((goal - this.ear[i]) * 160 - this.earV[i] * 13) * dt; this.ear[i] += this.earV[i] * dt; b[i ? 'earR' : 'earL'].rotation.set(this.ear[i], 0, (i ? -1 : 1) * (run * 0.12 + P.crouch * 0.3)); }
    const wag = Math.sin(this.t * (P.happy ? 17 : 9)) * (P.happy ? 0.55 : 0.3) * (1 - run * 0.8); this.tw += (wag + clamp(-turnV * 0.08, -0.6, 0.6) - this.tw) * (1 - Math.exp(-20 * dt)); const curl = { long: 0.12, curl: 1.15, plume: 0.75, bush: -0.15, stub: 0 }[this.g.tail]; b.tail1.rotation.set(curl * 0.7 + run * 0.1 * c + P.sit * 0.7, this.tw * 0.8, 0); b.tail2.rotation.set(curl * 0.8 + c * run * 0.15, this.tw * 0.5, 0); b.tail3.rotation.set(curl * 0.8 + c * run * 0.2, this.tw * 0.4, 0);
    // 足：置き場を決めて、膝を解く（体の向きの面の中だけ）
    const S = {}; for (const n of ['FL', 'FR']) S[n] = nk; for (const n of ['BL', 'BR']) S[n] = hipX; const duty = walk * GAIT.walk.duty + trot * GAIT.trot.duty + run * GAIT.run.duty; const reach = Math.min(L * 0.95, strideL * duty * 0.5) * move;
    // 骨の先の場所（体の面で）：腰と胸の前後・上下の動きを足す
    const hipY = b.hip.position.y; const hipZ = b.hip.position.z; const rot = (y, z, a) => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; const sp = this.rest.spine; const ch = this.rest.chest; const [sy, sz] = rot(sp[1], sp[2], hipX); const [cy, cz] = rot(ch[1], ch[2], hipX + spX); const chestY = hipY + sy + cy; const chestZ = hipZ + sz + cz;
    this.leg.forEach((l, i) => {
      const off = walk * GAIT.walk.off[i] + trot * GAIT.trot.off[i] + run * GAIT.run.off[i]; const p = (ph + 1 - off) % 1; let z; let lift = 0; if (p < duty) z = lerp(reach, -reach, p / duty); else { const u = (p - duty) / (1 - duty); z = lerp(-reach, reach, u * u * (3 - 2 * u)); lift = Math.sin(Math.PI * u) * (0.1 + 0.13 * run) * (L / 0.5) * move; }
      const base = S[l.n]; const r = this.rest[`${l.n}1`]; const [oy, oz] = rot(r[1], r[2], base); const hy = (l.front ? chestY : hipY) + oy; const hz = (l.front ? chestZ : hipZ) + oz;
      let tz = l.foot[2] + z + (l.front ? 0.02 : 0.02); let ty = l.foot[1] + lift; if (!l.front) { tz = lerp(tz, l.foot[2] + 0.26 * (L / 0.5), P.sit); } if (l.front) { tz -= P.crouch * -0.12; if (P.paw && i === 0) { ty += P.paw * 0.2; tz += P.paw * 0.16; } }
      // 坂：足の高さ
      const wx = this.root.position.x + (fz * l.foot[0] + fx * tz) * this.scale; const wz = this.root.position.z + (-fx * l.foot[0] + fz * tz) * this.scale; const gd = clamp((ground(wx, wz) - s.y) / this.scale - Math.tan(this.pit) * tz, -0.16, 0.16); l.g += (gd - l.g) * (1 - Math.exp(-25 * dt)); ty += l.g * (1 - this.air) - this.air * 0.12;
      let dy = ty - hy; let dz = tz - hz; let d = Math.hypot(dy, dz); const max = (l.U + l.D) * 0.995; if (d > max) { dy *= max / d; dz *= max / d; d = max; } d = Math.max(d, Math.abs(l.U - l.D) + 0.02); const a0 = Math.atan2(dz, -dy); const A = Math.acos(clamp((l.U * l.U + d * d - l.D * l.D) / (2 * l.U * d), -1, 1)); const K = Math.acos(clamp((l.U * l.U + l.D * l.D - d * d) / (2 * l.U * l.D), -1, 1)); const bend = l.front ? -1 : 1; const ua = a0 + bend * A; const la = ua - bend * (Math.PI - K);
      // 角度は「下向きから前へ」が正。骨の回転 x は、前へ振ると負
      const th = -(ua - l.ua) - base; const sh = -(la - l.la) + (ua - l.ua); b[`${l.n}1`].rotation.set(th, 0, -lean * (l.front ? 1 : 1)); b[`${l.n}2`].rotation.x = sh; b[`${l.n}3`].rotation.x = (la - l.la) * 1 + lift * 2.4;
    });
  }
  mouth(out) { this.root.updateMatrixWorld(true); return out.setFromMatrixPosition(this.b.jaw.matrixWorld); }
}
