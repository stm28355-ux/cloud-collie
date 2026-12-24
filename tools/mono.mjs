// 単調さの記録：打った一発ごとに「人が決めたこと」（ねらった雲・離した時・場所の使い方・おおかみ・にじ）を数える。
// 天気は、本当に遊ぶ時と同じ順で回す。
// node tools/mono.mjs <場所ごと.json> <時刻ごと.json> <日（天気）ごと.json> → 道具/単調さ.mjs で読む
import { writeFileSync } from 'node:fs'; import { newRun, riskOf, millAt, hillAt, under } from '../src/core/sim.js'; import { makeBot, play } from '../src/core/bot.js'; import { PLACES, bowl } from '../src/core/places.js'; import { SKYS } from '../src/core/weather.js'; import { SKY } from '../src/ui/words.js';
const TIME = ['朝', '昼', '夕方', '日ぐれ', '入道雲']; const NAME = { hinata: 'ひなた丘', suribachi: 'すりばち谷', fusha: '風車の尾根', koori: '氷の肩' };
function run(p, i, sky) { // 1発ごとの決め手（どれか1つか2つ）
  const out = []; const w = newRun({ place: p, seed: 500 + i, sky, party: [[], ['ame'], ['ame', 'yuyake'], ['niji', 'kiri', 'suji']][PLACES.findIndex((q) => q.id === p)] }); let h = null;
  play(w, makeBot('keen', i + 1), (q) => {
    if (q.mode === 'hold') h = { risk: riskOf(q.hold), mill: millAt(q, q.C.x, q.C.z), hill: hillAt(q, q.C.x, q.C.z), bowl: bowl(q.pl, q.C.x, q.C.z), wolf: q.wolves.some((o) => Math.hypot(o.x - q.C.x, o.z - q.C.z) < 7.5), c: under(q) };
    for (const e of q.ev) { if (e.e === 'hold') h = null; if (e.e === 'mark') out.push([q.t, '落雷の印へ走る']); if (e.e === 'dash') out.push([q.t, 'おおかみを追う']); if (e.e === 'gustwarn') out.push([q.t, '突風を待つ']); if (e.e !== 'bolt' || !h) continue;
      const a = []; if (h.c?.boss) a.push('殻を割る'); else if (h.c) a.push(`雲：${h.c.k}`); if (h.wolf) a.push('おおかみを仲間に'); if (h.risk >= 1) a.push('光る段まで粘る'); if (h.mill) a.push('風車で早くためる'); if (h.hill >= 2.5) a.push('高い所で打つ'); if (h.bowl > 0.4) a.push('くぼみで高く積む'); for (const x of a) out.push([q.t, x]); }
  }); return out;
}
const N = 8; const seg = (name, L) => ({ name, actions: L.reduce((o, [, x]) => ({ ...o, [x]: (o[x] ?? 0) + 1 }), {}) }); const all = PLACES.map((p) => [p.id, Array.from({ length: N }, (_, i) => run(p.id, i, SKYS[i])).flat()]); const D = PLACES.map((p) => SKYS.map((s, i) => run(p.id, i + 20, s)));
writeFileSync(process.argv[2], JSON.stringify({ game: 'Cloud Collie 場所', unit: '場所', segments: all.map(([id, L]) => seg(NAME[id], L)) }));
writeFileSync(process.argv[3], JSON.stringify({ game: 'Cloud Collie 1日', unit: '時刻', segments: TIME.map((t, i) => seg(t, all.flatMap(([, L]) => L.filter(([q]) => Math.min(4, Math.floor(q / (i === 4 ? 56.5 : 56.5))) === i)))) }));
writeFileSync(process.argv[4], JSON.stringify({ game: 'Cloud Collie 日', unit: '日（天気）', segments: SKYS.map((s, i) => seg(SKY[s]?.name ?? SKY[s]?.[0] ?? s, D.flatMap((r) => r[i]))) }));
