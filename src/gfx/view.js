// 立体の画面。心臓部の世界 w を受け取って描く（決まりは持たない）。目の動き・羊と犬の姿勢・雲・稲妻。
import { T, load, got } from './assets.js';
import { G, poster } from './poster.js';
import { Sky } from './sky.js';
import { Land, LU, NC } from './land.js';
import { Herd } from './herd.js';
import { Quad } from './rig.js';
import { Fx } from './fx.js';
import { COLORS } from './models.js';
import { capOf, under, holdR, BOSS_AT, LEN } from '../core/sim.js';
import { DH } from '../core/stack.js';
import { KINDS, ORDER } from '../core/kinds.js';
const V = T.Vector3; const lerp = (a, b, t) => a + (b - a) * t; const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)); const hyp = Math.hypot; const R = (a = 0, b = 1) => a + Math.random() * (b - a); const wrap = (d) => { d %= Math.PI * 2; return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };
export const NEED = (dog) => [...ORDER.map((k) => ['sheep', k]), ...ORDER.filter((k) => k !== 'okami').map((k) => ['cloud', k]), ['quad', dog], ['quad', 'wolf'], ['boss', 'x'], ['rock', '0'], ['rock', '1'], ['rock', '2']];
export class View {
  constructor(canvas) {
    this.R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.R.shadowMap.enabled = true; this.R.shadowMap.type = T.PCFShadowMap; this.S = new T.Scene(); this.cam = new T.PerspectiveCamera(48, 1, 0.3, 900);
    this.sky = new Sky(this.S); this.land = new Land(this.S); this.herd = new Herd(this.S); this.fx = new Fx(this.S); this.dogs = {}; this.wolves = new Map(); this.clouds = new Map(); this.mem = new Map(); this.time = 0; this.yaw = 0; this.pitch = 0.36; this.dist = 12; this.at = new V(0, 1.5, 0); this.shake = 0; this.flash = 0; this.lookUp = 0; this.low = false; this.free = null; this.power = 0; this.calm = 1; this.userYaw = 0;
    const arc = new T.TorusGeometry(1, 0.018, 5, 46, 2.3); const am = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, toneMapped: false }); this.arcs = Array.from({ length: 5 }, () => { const m = new T.Mesh(arc, am); m.rotation.order = 'YXZ'; m.visible = false; this.S.add(m); return m; });
    this.ring = new T.Mesh(new T.TorusGeometry(1, 0.045, 8, 60), new T.MeshBasicMaterial({ color: '#ffd21a', toneMapped: false })); this.ring.rotation.x = Math.PI / 2; this.ring.visible = false; this.S.add(this.ring);
    this.beam = new T.InstancedMesh(new T.SphereGeometry(0.1, 8, 6), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false }), 26); this.beam.frustumCulled = false; this.beam.visible = false; this.S.add(this.beam);
    this.birds = this.makeBirds(); this.resize();
  }
  resize() { const w = innerWidth; const h = innerHeight; const cap = this.low ? 0.8 : matchMedia('(pointer:coarse)').matches ? 1.6 : 2; const r = Math.min(cap, devicePixelRatio || 1); G.uPx.value = Math.max(1, Math.round(r)); this.R.setPixelRatio(r); this.R.setSize(w, h, false); this.cam.aspect = w / h; this.tall = w < h; this.cam.fov = this.fov = this.tall ? 66 : 48; this.cam.updateProjectionMatrix(); }
  setLow(v) { if (v === this.low) return; this.low = v; this.sky.key.castShadow = !v; this.R.shadowMap.enabled = !v; this.S.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); this.resize(); }
  makeBirds() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.18, -0.6, 0.12, -0.1, 0, 0, -0.16, 0, 0, 0.18, 0, 0, -0.16, 0.6, 0.12, -0.1], 3)); const m = new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide }); return Array.from({ length: 9 }, (_, i) => { const q = new T.Mesh(g.clone(), m); q.userData.i = i; this.S.add(q); return q; }); }
  async prepare(dog, onProgress) { const L = NEED(dog); let n = 0; await Promise.all(L.map(([a, b]) => load(a, b).then(() => onProgress?.(++n / L.length)))); }
  // 世界を替える（場所・犬）
  world(w) {
    if (this.placeId !== w.pl.id) { this.placeId = w.pl.id; this.land.build(w.pl, { grass: this.low ? 0.35 : matchMedia('(pointer:coarse)').matches ? 0.6 : 1 }); }
    if (this.dogK !== w.dogK) { if (this.dog) this.S.remove(this.dog.root); this.dogK = w.dogK; this.dog = this.dogs[w.dogK] ??= new Quad(w.dogK, { scale: 1.18 }); this.S.add(this.dog.root); } this.dog.bell(this.cow);
    for (const [, c] of this.clouds) this.S.remove(c.g); this.clouds.clear(); for (const [, q] of this.wolves) this.S.remove(q.rig.root); this.wolves.clear(); this.mem.clear(); this.fx.clear(); this.yaw = 0; this.at.set(w.G.x, w.pl.h(w.G.x, w.G.z) + 1.5, w.G.z); this.dist = 12; this.pitch = 0.36; this.idle = 0; this.lookUp = 0; this.shake = 0; this.flash = 0; this.zoomK = 0;
  }
  ground = (x, z) => this.land.pl.h(x, z);
  // 起きたこと → 粒と揺れ
  event(e, w) {
    const f = this.fx; const h = this.ground;
    if (e.e === 'bark') { this.barkT = 0.35; }
    if (e.e === 'stage') { for (let i = 0; i < 6; i++) { const a = R(0, 6.28); const r = holdR(w); f.puff.add({ x: w.C.x + Math.cos(a) * r, z: w.C.z + Math.sin(a) * r, y: h(w.C.x, w.C.z) + 0.2, vx: Math.cos(a) * 2, vz: Math.sin(a) * 2, vy: 1.2, s: 0.16, life: 0.5, drag: 3, color: '#f4efd8' }); } }
    if (e.e === 'topple') { this.shake = Math.max(this.shake, 0.25); for (let i = 0; i < 26; i++) { const a = R(0, 6.28); const v = R(2, 6); f.puff.add({ x: w.C.x, z: w.C.z, y: h(w.C.x, w.C.z) + R(0.2, 1), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: R(1, 3), s: R(0.15, 0.35), life: R(0.5, 0.9), drag: 2.5, color: '#efe6cc' }); } }
    if (e.e === 'zap') { this.barkT = 0.45; }
    if (e.e === 'bolt') {
      const c = this.clouds.get(e.cloud); const base = h(w.C.x, w.C.z); const top = new V(w.C.x, base + (this.lastTop ?? 2), w.C.z); this.flash = 1; this.shake = clamp(0.12 + Math.log10(1 + e.V) * 0.05, 0.1, 0.55); this.lookUp = 1.5; this.lookC = e.cloud;
      if (c) { const to = c.g.position.clone(); to.y -= c.R * 0.15; f.bolt(top, to, { w: 0.35 + Math.log10(1 + e.V) * 0.09, life: 0.42 }); for (let i = 0; i < 2; i++) f.bolt(top, to.clone().add(new V(R(-2, 2), R(-1, 1), R(-2, 2))), { w: 0.14, life: 0.34, delay: 0.03 * i, amp: 0.16 }); }
      for (let i = 0; i < 34; i++) { const a = R(0, 6.28); const v = R(2, 9); f.spark.add({ x: top.x, y: R(base, top.y), z: top.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: R(0, 7), g: 9, s: R(0.12, 0.34), life: R(0.35, 0.8), face: 1, w: 5, color: Math.random() < 0.5 ? '#ffe14a' : '#fffbe0' }); }
    }
    if (e.e === 'hurt') { const c = this.clouds.get(e.id); if (c) { c.jolt = 1; for (let i = 0; i < 12; i++) f.puff.add({ x: c.g.position.x + R(-1, 1) * c.R * 0.7, y: c.g.position.y, z: c.g.position.z + R(-1, 1) * c.R * 0.5, vy: R(-3, 1), vx: R(-2, 2), vz: R(-2, 2), g: 4, s: R(0.2, 0.5), life: 0.9, color: c.col }); } }
    if (e.e === 'pop') {
      const p = new V(e.x, e.y, e.z); const big = e.shell !== undefined; if (e.n > 0 && !big && this.lastPop) f.bolt(this.lastPop, p, { w: 0.4, life: 0.35, amp: 0.13 }); this.lastPop = p; this.flash = Math.max(this.flash, 0.55); this.shake = Math.max(this.shake, 0.2 + e.n * 0.05); const c = COLORS[e.k];
      for (let i = 0; i < (big ? 60 : 34); i++) { const a = R(0, 6.28); const v = R(3, 9) * (big ? 1.5 : 1); const u = R(-0.4, 1); f.puff.add({ x: e.x + Math.cos(a) * e.R * 0.4, y: e.y + u, z: e.z + Math.sin(a) * e.R * 0.4, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: u * v, drag: 2.2, g: 2, s: R(0.3, 0.95) * (big ? 1.6 : 1), life: R(0.7, 1.5), color: Math.random() < 0.7 ? c : '#ffffff' }); }
      for (let i = 0; i < 22; i++) { const a = R(0, 6.28); const v = R(5, 13); f.spark.add({ x: e.x, y: e.y, z: e.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: R(-3, 8), g: 8, drag: 1, s: R(0.25, 0.6), life: R(0.5, 1.1), face: 1, w: 6, color: ['#ffe14a', '#ffffff', c][i % 3] }); }
      if (!big) { const g = this.clouds.get(e.id); if (g) { this.S.remove(g.g); this.clouds.delete(e.id); } } else { const g = this.clouds.get(e.id); if (g) g.jolt = 1.6; }
    }
    if (e.e === 'boing') { const m = this.mem.get(e.id); if (m) { m.sq = 0.55; m.sqv = 0; } for (let i = 0; i < 5; i++) { const a = R(0, 6.28); f.puff.add({ x: e.x, y: h(e.x, e.z) + 0.1, z: e.z, vx: Math.cos(a) * 2, vz: Math.sin(a) * 2, vy: 1, s: 0.13, life: 0.45, drag: 3, color: this.land.pl.snow ? '#ffffff' : '#dff0b0' }); } }
    if (e.e === 'thunder') { const y = h(e.x, e.z); f.bolt(new V(e.x + R(-3, 3), y + 22, e.z + R(-3, 3)), new V(e.x, y, e.z), { w: 0.5, life: 0.3, amp: 0.06 }); this.flash = 0.7; this.shake = Math.max(this.shake, 0.3); for (let i = 0; i < 26; i++) { const a = R(0, 6.28); const v = R(3, 8); f.spark.add({ x: e.x, y: y + 0.2, z: e.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: R(2, 7), g: 12, s: R(0.15, 0.4), life: R(0.4, 0.8), face: 1, w: 5, color: i % 2 ? '#ffe14a' : '#ffffff' }); } }
    if (e.e === 'convert') { for (let i = 0; i < 16; i++) { const a = R(0, 6.28); f.puff.add({ x: e.x, y: h(e.x, e.z) + 0.6, z: e.z, vx: Math.cos(a) * 3, vz: Math.sin(a) * 3, vy: R(0, 4), s: R(0.15, 0.35), life: 0.7, drag: 2, color: '#9a9cac' }); } }
    if (e.e === 'save' || e.e === 'shoo') for (let i = 0; i < 8; i++) f.spark.add({ x: w.dog.x, y: w.dog.y + 1, z: w.dog.z, vx: R(-3, 3), vz: R(-3, 3), vy: R(1, 5), g: 6, s: 0.22, life: 0.6, face: 1, w: 4, color: '#ffffff' });
  }
  frame(dt, w, rem = 0) {
    this.time += dt; G.uTime.value = this.time; const t = Math.min(w.t, LEN + 5); const h = this.ground; const hold = w.mode === 'hold' || w.mode === 'zap'; const D = w.dog; const f = this.fx;
    // ---- 犬 ----
    const dg = this.dog; const dx = D.x + D.vx * rem; const dz = D.z + D.vz * rem; const sp = hyp(D.vx, D.vz); let dir = D.dir; if (w.mode === 'zap') dir = Math.atan2(w.C.x - dx, w.C.z - dz); this.idle = sp < 0.35 && !hold ? (this.idle ?? 0) + dt : 0; this.barkT = Math.max(0, (this.barkT ?? 0) - dt); const ps = dg.pose; ps.sit = damp(ps.sit, this.idle > 1.1 || w.mode === 'zap' ? 1 : 0, 7, dt); ps.bark = damp(ps.bark, this.barkT > 0 ? 1 : 0, 30, dt); ps.look = damp(ps.look, w.mode === 'zap' || this.idle > 1.1 ? 1 : 0, 6, dt); ps.happy = this.idle > 1.1; ps.tilt = damp(ps.tilt, this.idle > 2.4 ? Math.sin(this.time * 0.9) * 0.3 : 0, 5, dt); dg.update(Math.min(dt, 0.05), { x: dx, y: h(dx, dz), z: dz, dir, speed: w.mode === 'zap' ? 0 : sp }, h);
    if (sp > 6 && Math.random() < dt * 16) f.puff.add({ x: dx - Math.sin(D.dir) * 0.6 + R(-0.2, 0.2), y: h(dx, dz) + 0.08, z: dz - Math.cos(D.dir) * 0.6 + R(-0.2, 0.2), vy: R(0.5, 1.4), vx: -Math.sin(D.dir), vz: -Math.cos(D.dir), s: R(0.09, 0.2), life: 0.5, drag: 2, color: this.land.pl.snow ? '#ffffff' : '#e8f4bc' });
    // ---- 羊 ----
    const H = this.herd; H.begin(); const zi = w.mode === 'zap' ? (w.zap.t / w.zap.dur) * w.zap.res.steps.length : -1; if (w.mode === 'zap' && this.zapId !== w.zap) { this.zapId = w.zap; this.zapAt = new Map(w.zap.res.steps.map((s, i) => [s.id, i])); }
    const safeL = w.hold ? Math.floor(w.hold.safe) + (w.hold.lay.giants ?? 0) * 2 : 99; let top = 0;
    for (const s of w.sheep) {
      let m = this.mem.get(s.id); if (!m) { m = { ph: s.ph * 7, sq: 1, sqv: 0, tum: 0, amp: 0, hopWas: 1, puff: 0, nod: 0 }; this.mem.set(s.id, m); }
      const v = hyp(s.vx, s.vz); const cap = s.k === 'kuro' ? 22 * s.g : capOf(s); const full = clamp(s.q / cap); m.puff = damp(m.puff, full, 9, dt); let sc = (KINDS[s.k].r > 0.8 ? 1.9 : 1) * (1 + Math.min(0.3, Math.log(s.g) * 0.13)); const o = { k: s.k, x: s.x, y: s.y, z: s.z, dir: s.dir, phase: m.ph, amp: 0, puff: m.puff * 0.85, glow: m.puff * 0.35, scale: sc, fold: 0, nod: 0 };
      if (s.m === 'walk') { o.x += s.vx * rem; o.z += s.vz * rem; m.ph += v * dt * 0.62; m.amp = damp(m.amp, clamp(v / 3), 10, dt); o.amp = m.amp; o.y = h(o.x, o.z) + Math.abs(Math.sin(m.ph * Math.PI * 2)) * 0.16 * m.amp; const graze = v < 0.4 && Math.sin(this.time * 0.35 + s.ph * 30) > 0.25; m.nod = damp(m.nod, graze ? 0.75 + Math.sin(this.time * 7 + s.ph * 9) * 0.08 : -0.1 * m.amp, 5, dt); o.nod = m.nod; m.tum = 0; m.sqv += ((1 - m.sq) * 190 - m.sqv * 13) * dt; m.sq += m.sqv * dt; o.pitch = -Math.sin(m.ph * Math.PI * 2) * 0.12 * m.amp; }
      if (s.m === 'air' || s.m === 'roll') { o.x += s.vx * rem; o.z += s.vz * rem; o.y += s.vy * rem; m.tum += dt * (s.m === 'air' ? 5 : 8) * (s.b > 1 ? 0.4 : 1); o.tumble = m.tum * (s.ph > 0.5 ? 1 : -1); m.ph += dt * 3; o.amp = 1; m.sqv += ((1.06 - m.sq) * 160 - m.sqv * 9) * dt; m.sq += m.sqv * dt; }
      if (s.m === 'held') { o.roll = 1.4; m.ph += dt * 3; o.amp = 1; o.nod = -0.4; m.sq = 1; }
      if (s.m === 'slot') { if (m.hopWas < 1 && s.hop >= 1) { m.sq = 0.68; m.sqv = 0; } m.hopWas = s.hop; m.sqv += (((s.hop < 1 ? 1.14 : 0.97) - m.sq) * 230 - m.sqv * 15) * dt; m.sq += m.sqv * dt; o.fold = s.hop < 1 ? 0 : 1; o.amp = s.hop < 1 ? 1 : 0; m.ph += dt * (s.hop < 1 ? 3 : 0); o.y -= s.hop < 1 ? 0 : 0.14 * sc; top = Math.max(top, s.y - h(w.C.x, w.C.z) + 0.85 * sc); const a = s.slot.layer >= safeL ? 1 : 0; o.nod = -0.25 + Math.sin(this.time * 5 + s.ph * 20) * 0.06; if (a) o.glow += 0.35 + 0.35 * Math.sin(this.time * 14); if (zi >= 0) { const i = this.zapAt.get(s.id) ?? 0; const u = zi - i; if (u >= 0) { o.glow = 1.2 + 1.6 * Math.exp(-u * 0.35); o.puff = 1.25; if (!m.zapped) { m.zapped = 1; m.sq = 1.3; if (Math.random() < 0.7) f.spark.add({ x: s.x + R(-0.4, 0.4), y: s.y + 0.5, z: s.z + R(-0.4, 0.4), vy: R(1, 4), vx: R(-2, 2), vz: R(-2, 2), s: R(0.15, 0.4), life: 0.35, face: 1, w: 6, color: '#fff2a0' }); } } } else if (m.puff > 0.55 && Math.random() < dt * 1.3) f.spark.add({ x: s.x + R(-0.5, 0.5), y: s.y + R(0.2, 0.9), z: s.z + R(-0.5, 0.5), vy: R(0, 1.5), s: R(0.1, 0.24), life: 0.25, face: 1, w: 9, color: Math.random() < 0.5 ? '#ffe14a' : '#ffffff' }); } else m.zapped = 0;
      o.squash = clamp(m.sq, 0.45, 1.5); H.put(o);
    }
    H.end(); if (hold) this.lastTop = top; if (this.mem.size > w.sheep.length + 40) { const live = new Set(w.sheep.map((s) => s.id)); for (const id of this.mem.keys()) if (!live.has(id)) this.mem.delete(id); }
    // ---- おおかみ ----
    const seen = new Set(); for (const q of w.wolves) { seen.add(q.id); let r = this.wolves.get(q.id); if (!r) { r = { rig: new Quad('wolf', { scale: 1.22 }) }; this.wolves.set(q.id, r); this.S.add(r.rig.root); } const v = hyp(q.vx, q.vz); const p = r.rig.pose; p.sit = damp(p.sit, q.look && v < 0.6 ? 1 : 0, 6, dt); p.look = damp(p.look, q.look ? 1 : 0, 5, dt); p.crouch = damp(p.crouch, q.m === 'prowl' && !q.look ? 0.8 : 0, 5, dt); p.jaw = q.m === 'dash' ? 1 : q.m === 'carry' ? 0.6 : 0; r.rig.update(Math.min(dt, 0.05), { x: q.x + q.vx * rem, y: h(q.x + q.vx * rem, q.z + q.vz * rem), z: q.z + q.vz * rem, dir: q.dir, speed: v }, h); } for (const [id, r] of this.wolves) if (!seen.has(id)) { this.S.remove(r.rig.root); r.rig.mat.dispose(); this.wolves.delete(id); }
    this.skyThings(dt, w, rem, hold, top); this.camera(dt, w, hold, top, dx, dz);
    this.sky.set(t, this.at, this.tall ? 24 : 27); this.sky.dome.position.copy(this.cam.position); this.land.update(dt, w.gust?.t > 0 ? 1 : 0); f.step(dt, this.cam);
    LU.uDog.value.set(dx, dz, 0); LU.uTow.value.set(w.C.x, w.C.z, w.hold ? holdR(w) : 1, hold ? 1 : 0); LU.uWind.value.set(Math.cos((w.pl.wind[0] * Math.PI) / 180), Math.sin((w.pl.wind[0] * Math.PI) / 180), damp(LU.uWind.value.z, w.gust?.t > 0 ? 1 : 0, 4, dt));
    this.R.render(this.S, this.cam);
  }
  skyThings(dt, w, rem, hold, top) {
    const h = this.ground; const f = this.fx; const live = new Set(); let n = 0; this.flash = Math.max(0, this.flash - dt * 3.2);
    for (const c of w.clouds) {
      if (c.dead && !this.clouds.has(c.id)) continue; live.add(c.id); let o = this.clouds.get(c.id); if (!o) { const g = new T.Group(); const mt = poster({ key: 'cloud', rim: 0.16, glow: 0.12 }); const m = new T.Mesh(got(c.boss ? 'boss' : 'cloud', c.boss ? 'x' : c.k), mt); m.castShadow = false; g.add(m); this.S.add(g); o = { g, m, mt, R: c.R, col: COLORS[c.k], jolt: 0, s: c.t < 0.1 && w.t > 1 ? 0 : 1, a: Math.random() * 6 }; this.clouds.set(c.id, o); g.rotation.y = 0; }
      o.s = damp(o.s, 1, 2.2, dt); o.jolt = Math.max(0, o.jolt - dt * 2.2); const x = c.x + c.vx * rem; const z = c.z + c.vz * rem; const y = c.y + Math.sin(this.time * 0.8 + o.a) * 0.35; const k = (c.boss ? c.R / 2.35 : c.R / 1.62) * o.s * (1 + 0.02 * Math.sin(this.time * 1.7 + o.a)); o.g.position.set(x + Math.sin(this.time * 50) * o.jolt * 0.3, y, z); o.g.scale.set(k * (1 + o.jolt * 0.06), k * (1 - o.jolt * 0.08), k);
      const face = Math.atan2(this.cam.position.x - x, this.cam.position.z - z); o.g.rotation.y += wrap(face - o.g.rotation.y) * (1 - Math.exp(-1.6 * dt)); const dd = hyp(this.cam.position.x - x, this.cam.position.z - z); o.m.rotation.x = clamp(Math.atan2(y - this.cam.position.y, dd) * 0.85, 0, c.boss ? 0.5 : 0.95); o.mt.userData.U.uFlash.value = o.jolt * 0.5 + (c.k === 'inazuma' && Math.sin(this.time * 3 + o.a * 5) > 0.96 ? 0.35 : 0);
      if (c.k === 'ame' && !this.low && dd > 9 && Math.random() < dt * 14) f.streak.add({ x: x + R(-0.8, 0.8) * c.R, y: y - 0.8, z: z + R(-0.6, 0.6) * c.R, vy: -11, s: 0.4, sx: 0.07, sy: 1.1, r: 0, face: 1, life: (y - 0.8 - h(x, z)) / 11, color: '#8fd4ff' }); if (c.k === 'yuki' && !this.low && Math.random() < dt * 9) f.puff.add({ x: x + R(-0.8, 0.8) * c.R, y: y - 0.7, z: z + R(-0.6, 0.6) * c.R, vy: -2.4, vx: R(-0.4, 0.4), s: 0.075, life: 4.5, color: '#ffffff' });
      if (n < NC && !c.dead) { const ok = this.power >= c.need; const q = LU.uC.value[n]; q.set(x, z, c.R + 0.9, o.s * clamp((w.pl.R + 9 - hyp(x, z)) / 6)); const kk = LU.uCk.value[n]; const cc = this.tmp ??= new T.Color(); cc.set(ok ? '#ffe02a' : c.boss ? '#7f8fd0' : COLORS[c.k]); if (!ok && (c.k === 'kuro' || c.k === 'hoshi')) cc.lerp(new T.Color('#ffffff'), 0.25); kk.set(cc.r, cc.g, cc.b, ok ? 1 : 0); n++; }
    }
    for (; n < NC; n++) LU.uC.value[n].w = 0; for (const [id, o] of this.clouds) if (!live.has(id)) { this.S.remove(o.g); o.mt.dispose(); this.clouds.delete(id); }
    for (let i = 0; i < 4; i++) { const s = w.strikes[i]; s ? LU.uS.value[i].set(s.x, s.z, s.r, clamp(1 - s.t / 1.7, 0.02, 1)) : (LU.uS.value[i].w = 0); }
    // 塔のまわりの風の筋・安全の輪・雲までの点線
    const bh = h(w.C.x, w.C.z); const r = w.hold ? holdR(w) : 1; this.arcs.forEach((m, i) => { m.visible = w.mode === 'hold'; if (m.visible) { const y = ((i + 0.6) / 5) * Math.max(1.2, top); m.position.set(w.C.x, bh + y, w.C.z); m.scale.setScalar(r * (0.95 - 0.35 * (y / Math.max(1.5, top)))); m.rotation.set(Math.PI / 2 + Math.sin(i * 2) * 0.12, -this.time * (3 + i * 0.4) - i * 1.4, 0, 'YXZ'); } });
    this.ring.visible = false; this.beam.visible = false;
    if (w.mode === 'hold') { const L = Math.floor(w.hold.safe); const ov = w.hold.lay.layers > L; const gy = w.hold.lay.giants * 1.5 + L * DH; if (ov) { this.ring.visible = true; this.ring.position.set(w.C.x, bh + gy, w.C.z); this.ring.scale.setScalar(Math.max(0.8, (r - 1.55) + 0.75)); this.ring.material.color.set(Math.sin(this.time * 18) > 0 ? '#ffd21a' : '#ff6a3a'); }
      const c = under(w); if (c) { const o = this.clouds.get(c.id); this.beam.visible = true; const M = this.bmM ??= new T.Matrix4(); const y0 = bh + top + 0.3; const y1 = o ? o.g.position.y - c.R * 0.2 : c.y; const N = Math.max(0, Math.min(26, Math.floor((y1 - y0) / 0.75))); for (let i = 0; i < N; i++) { const u = (i + ((this.time * 3) % 1)) / N; const s = 1 + 0.5 * Math.sin(this.time * 9 - i); M.makeScale(s, s, s); M.setPosition(lerp(w.C.x, c.x, u), lerp(y0, y1, u), lerp(w.C.z, c.z, u)); this.beam.setMatrixAt(i, M); } this.beam.count = N; this.beam.instanceMatrix.needsUpdate = true; this.beam.material.color.set(this.reach ? '#ffe02a' : '#ffffff'); } }
    if (w.gust?.t > 0 && Math.random() < dt * 60) { const a = (w.pl.wind[0] * Math.PI) / 180; f.puff.add({ x: this.at.x - Math.cos(a) * 14 + R(-9, 9), z: this.at.z - Math.sin(a) * 14 + R(-9, 9), y: this.at.y + R(-0.5, 6), vx: Math.cos(a) * 19, vz: Math.sin(a) * 19, s: 0.1, life: 1.4, color: ['#9fe08a', '#ffd84a', '#ffffff'][Math.floor(R(0, 3))] }); }
    this.birds.forEach((b, i) => { const a = this.time * 0.13 + i * 0.09 + (i > 5 ? 2.4 : 0); const rr = 34 + (i % 3) * 2.2; const x = Math.cos(a) * rr; const z = Math.sin(a) * rr; b.position.set(x, 19 + Math.sin(a * 3 + i) * 1.6 + (i % 3), z); b.rotation.y = -a + Math.PI; b.scale.setScalar(1.5); const p = b.geometry.attributes.position; const fl = Math.sin(this.time * 9 + i * 1.7) * 0.32; p.setY(1, 0.05 + fl); p.setY(5, 0.05 + fl); p.needsUpdate = true; b.visible = w.t < 235; });
  }
  camera(dt, w, hold, top, dx, dz) {
    const c = this.cam; const h = this.ground; if (this.free) { this.free(this, dt, w); return; }
    const n = Math.sqrt(w.sheep.length); const k = hold ? 3.6 : 4.2; this.lookUp = Math.max(0, this.lookUp - dt); const up = clamp(this.lookUp / 0.6);
    let tx; let tz; let ty; let dist; let pitch; let fov = this.tall ? 66 : 48;
    if (hold) { // 塔の足元に立って見上げる：足元は画面の下から2割、上は塔の先か雲の底
      tx = w.C.x; tz = w.C.z; const cl = under(w); const g0 = h(tx, tz); const roof = cl ? Math.max(top + 2.4, Math.min(cl.y - g0 + 0.6, top + 8)) : top + 3; fov = this.tall ? 78 : 66; const T2 = Math.tan((fov * Math.PI) / 360); const base = this.tall ? 0.2 : 0.56; const eye = 1.5; dist = Math.max(this.tall ? holdR(w) * 2.5 : holdR(w) * 1.7, 9); let up1 = 0; for (let i = 0; i < 3; i++) { up1 = Math.atan(base * T2) - Math.atan(eye / dist); dist = Math.max(dist, (roof - eye) / Math.tan(Math.min(1.25, up1 + Math.atan(T2)))); } ty = g0 + eye + dist * Math.tan(up1); pitch = -Math.atan(Math.tan(up1)); }
    else { tx = lerp(dx, w.G.x, 0.4); tz = lerp(dz, w.G.z, 0.4); ty = h(tx, tz) + 1.5 + up * 4.2; dist = (this.tall ? 10.5 : 9.5) + n * 0.62 + up * 3; pitch = lerp(0.36, 0.12, up); }
    const px = this.at.x; const pz = this.at.z; this.at.x = damp(this.at.x, tx, k, dt); this.at.z = damp(this.at.z, tz, k, dt); this.at.y = damp(this.at.y, ty, hold ? 3 : 3.6, dt); this.dist = damp(this.dist, dist, hold ? 3 : 2.4, dt); this.fov = damp(this.fov ?? fov, fov, hold ? 3 : 2.4, dt); if (Math.abs(c.fov - this.fov) > 0.02) { c.fov = this.fov; c.updateProjectionMatrix(); } this.pitch = damp(this.pitch, pitch, 2.6, dt);
    // 向き：横へ走ると、ゆっくりついて回る。手で回した直後は待つ
    this.userYaw = Math.max(0, this.userYaw - dt); if (!hold && !this.userYaw && dt > 0) { const mx = this.at.x - px; const mz = this.at.z - pz; const side = mx * Math.cos(this.yaw) - mz * Math.sin(this.yaw); this.yaw -= (side / this.dist) * 0.85 * this.calm; }
    const pt = this.pitch + (this.drag ?? 0); const cp = Math.cos(pt); const x = this.at.x + Math.sin(this.yaw) * cp * this.dist; const z = this.at.z + Math.cos(this.yaw) * cp * this.dist; let y = this.at.y + Math.sin(pt) * this.dist; const R1 = w.pl.R + 1; const g = hyp(x, z) < R1 ? h(x, z) : -99; y = Math.max(y, g + 0.9); c.position.set(x, y, z); c.up.set(0, 1, 0); c.lookAt(this.at);
    this.shake = Math.max(0, this.shake - dt * 1.1); if (this.shake > 0.01) { const s = this.shake * 0.5 * this.calm; c.position.x += Math.sin(this.time * 71) * s; c.position.y += Math.sin(this.time * 87) * s; }
    c.updateMatrixWorld(); this.hideFront(w);
  }
  // 目と群れの間の木と風車は消す（小さくたたむ）
  hideFront(w) { const L = this.land; if (!L.treeM) return; const a = this.cam.position; const b = this.at; const vx = b.x - a.x; const vz = b.z - a.z; const l2 = vx * vx + vz * vz || 1; const hit = (p, r) => { const t = ((p.x - a.x) * vx + (p.z - a.z) * vz) / l2; if (hyp(p.x - a.x, p.z - a.z) < r + 2) return true; return t > 0 && t < 0.86 && hyp(a.x + vx * t - p.x, a.z + vz * t - p.z) < r + (1 - t) * 1.3; }; L.fold((p) => hit(p, 1.35 * (1.15 + p.v * 0.85) + 0.3), (p) => hit(p, 2.4)); }
  // 画面の場所（札を置くため）。見えなければ null
  project(x, y, z) { const v = (this.pv ??= new V()); v.set(x, y, z).project(this.cam); if (v.z > 1) return null; return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight, z: v.z }; }
}
export { BOSS_AT, capOf };
