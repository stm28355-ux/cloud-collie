// 1つの場所で、全部の天気の1日をボットに遊ばせ、世界がこわれないかを見る（場所ごとに分けて同時に走らせる）
import test from 'node:test'; import assert from 'node:assert/strict';
import { newRun, step, LEN, MAXN } from '../../src/core/sim.js'; import { makeBot } from '../../src/core/bot.js'; import { SKYS } from '../../src/core/weather.js'; import { finish, newMeta } from '../../src/core/meta.js';
export function days(place, dogs, skill) {
  SKYS.forEach((sky, i) => test(`${place}・${sky}：朝から夜まで、こわれずに終わる`, () => {
    const w = newRun({ place, seed: 40 + i, sky, dog: dogs[i % dogs.length], party: ['suji', 'niji'].slice(0, i % 3) }); const b = makeBot(skill, i + 1); let n = 0; let boss = 0; const seen = new Set();
    while (!w.over && n++ < (LEN + 30) * 60) {
      step(w, b(w)); for (const e of w.ev) { seen.add(e.e); if (e.e === 'boss') boss = w.t; } w.ev.length = 0;
      if (n % 30 === 0) { for (const s of [...w.sheep, w.dog, ...w.wolves, ...w.clouds]) assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z) && Number.isFinite(s.y), `場所がこわれた ${w.t}`); for (const s of w.sheep) { assert.ok(Math.hypot(s.x, s.z) < w.pl.R + (s.m === 'slot' || s.m === 'air' ? 8 : 1), `羊が島の外 ${s.m} ${Math.hypot(s.x, s.z).toFixed(1)}`); assert.ok(s.g > 0 && s.q >= 0 && Number.isFinite(s.q)); } assert.ok(w.sheep.length <= MAXN + 2, `羊が多すぎる ${w.sheep.length}`); }
    }
    assert.ok(w.over, '終わらない'); assert.ok(w.shots >= 12 && w.pops >= 5, `打${w.shots} 割${w.pops}`); assert.ok(w.best > 1000); assert.ok(Math.abs(boss - w.bossAt) < 1, '入道雲が来ない'); for (const e of ['hold', 'stage', 'zap', 'bolt', 'pop']) assert.ok(seen.has(e), `${e} がない`);
    const r = finish(newMeta(), w); assert.equal(r.meta.runs, 1); assert.ok(r.st.maxN >= 30);
  }));
}
