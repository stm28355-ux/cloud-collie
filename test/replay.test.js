// 人の回の記録（種と入力の列）から、同じ1日を組み立て直せる
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { newRun, step } from '../src/core/sim.js'; import { encode, decode } from '../src/ui/input.js'; import { makeBot } from '../src/core/bot.js'; import { replay } from '../tools/replay.mjs';
test('入力の列から、同じ回になる', () => {
  const r = { place: 'fusha', seed: 77, dog: 'corgi', sky: 'kaze', pen: ['ame', 'suji'] }; const w = newRun({ place: r.place, seed: r.seed, dog: r.dog, sky: r.sky, party: r.pen }); const bot = makeBot('normal', 3); const L = [];
  while (!w.over) { const i = bot(w); const c = encode(i.x, i.z, i.hold); const l = L[L.length - 1]; if (l && l[0] === c) l[1]++; else L.push([c, 1]); step(w, decode(c)); w.ev.length = 0; }
  const q = replay({ ...r, in: L.map((a) => a.join('x')).join(' ') }); assert.ok(w.shots > 10); assert.equal(q.t, w.t); assert.equal(q.shots, w.shots); assert.equal(q.sheep.length, w.sheep.length); assert.equal(q.dog.x, w.dog.x); assert.equal(q.pops, w.pops);
});
