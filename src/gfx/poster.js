// 質感：旅のポスター（石版刷り）。光を3段に分け、影は青紫、ふちに空の色、面に刷りの粒。
import { T } from './assets.js';
let ramp = null;
function gradient() { if (ramp) return ramp; const n = 64; const d = new Uint8Array(n * 4); const st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; for (let i = 0; i < n; i++) { const x = i / (n - 1); const v = 0.06 + 0.5 * st(0.46, 0.52, x) + 0.44 * st(0.7, 0.77, x); d.set([v * 255, v * 255, v * 255, 255], i * 4); } ramp = new T.DataTexture(d, n, 1, T.RGBAFormat); ramp.minFilter = ramp.magFilter = T.LinearFilter; ramp.needsUpdate = true; return ramp; }
// 全部の面で同じ値を見る（時間・空の色・刷りの粒の大きさ）
export const G = { uTime: { value: 0 }, uRim: { value: new T.Color('#cfefff') }, uInk: { value: new T.Color('#5a4a9a') }, uGrain: { value: 0.05 }, uPx: { value: 1 } };
export function poster({ rim = 0.35, glow = 0, vert = null, frag = null, uniforms = {}, key = '', side = T.FrontSide, vertexColors = true, color = '#ffffff', transparent = false } = {}) {
  const m = new T.MeshToonMaterial({ vertexColors, gradientMap: gradient(), side, color, transparent });
  const U = { ...G, uRimK: { value: rim }, uGlow: { value: glow }, uFlash: { value: 0 }, ...uniforms }; m.userData.U = U;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    if (vert) vert(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uTime,uGrain,uRimK,uGlow,uFlash,uPx; uniform vec3 uRim,uInk;
      float ph(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`)
      .replace('#include <opaque_fragment>', `
        float lum=dot(outgoingLight,vec3(.3,.59,.11))/max(.001,dot(diffuseColor.rgb,vec3(.3,.59,.11)));
        vec3 shade=diffuseColor.rgb*mix(vec3(.86),uInk*1.75,.62); outgoingLight=mix(outgoingLight,shade,(1.-smoothstep(.45,1.,lum))*.72);
        float rf=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
        outgoingLight+=uRim*smoothstep(.32,.5,rf)*uRimK*.55;
        outgoingLight+=diffuseColor.rgb*uGlow+uFlash*vec3(1.,.95,.6);
        vec2 gp=floor(gl_FragCoord.xy/uPx); outgoingLight*=1.+(ph(gp)-.5)*uGrain*2.*(1.4-min(1.,lum));
        #include <opaque_fragment>`);
    if (frag) frag(s);
  };
  m.customProgramCacheKey = () => `poster${key}${rim > 0}`; return m;
}
