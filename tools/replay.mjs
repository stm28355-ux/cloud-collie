// 人の遊んだ回を、心臓部で丸ごと組み立て直す。設定の「操作の記録を書き出す」のファイルの runs（種と入力の列、最近10回）を読む。
// node tools/replay.mjs <記録.json> [--shots]（--shots：1発ごとの中身も）
import { readFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { newRun, step } from '../src/core/sim.js'; import { decode } from '../src/ui/input.js';
export function replay(r, each) { const w = newRun({ place: r.place, seed: r.seed, dog: r.dog, sky: r.sky, party: r.pen }); for (const s of r.in.split(' ')) { const [c, n] = s.split('x').map(Number); for (let i = 0; i < n; i++) { step(w, decode(c)); each?.(w); w.ev.length = 0; } } return w; }
const f = (v) => (v >= 1e8 ? `${(v / 1e8).toFixed(1)}億` : v >= 1e4 ? `${(v / 1e4).toFixed(1)}万` : String(Math.round(v)));
if (process.argv[2] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const L = JSON.parse(readFileSync(process.argv[2], 'utf8')).runs ?? []; if (!L.length) console.log('回の記録がない');
  for (const [i, r] of L.entries()) { const S = []; let hold = 0; let move = 0; let fell = 0; const w = replay(r, (q) => { if (q.mode === 'hold') hold++; else if (Math.hypot(q.dog.vx, q.dog.vz) > 1) move++; for (const e of q.ev) { if (e.e === 'topple') fell++; if (e.e === 'zap') S.push([q.t, e.res.volts, e.res.step, e.res.mul]); } }); const all = w.t * 60; const best = Math.max(0, ...S.map((s) => s[1]));
    console.log(`${i + 1}回目 v${r.v} ${r.place} ${r.sky} ${r.dog} 柵[${r.pen}]：一発 ${f(best)}（記録 ${f(r.best)}${Math.abs(best - r.best) > 1 ? '。合わない：版が違うかも' : ''}） 打つ${S.length}回 くずれ${fell} 羊${w.sheep.reduce((a, s) => a + s.n, 0)} 積む${Math.round((hold / all) * 100)}% 走る${Math.round((move / all) * 100)}%`);
    if (process.argv.includes('--shots')) console.log(S.map((s) => `  ${s[0].toFixed(0)}秒 ${f(s[1])} ${s[2].toFixed(1)}段 ×${s[3].toFixed(1)}`).join('\n')); }
}
