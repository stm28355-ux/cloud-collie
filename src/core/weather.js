// きょうの天気：1回ごとに空の決まりが1つ変わる。場所ごとに違い、出かけるたびに変わる（乱数の種は出かけた回数）。
export const WEATHER = {
  hare: {}, // はれ。いつもの空
  niji: { niji: [50, 24] }, // にじの雲が朝から来る：[始まる秒, 間]
  mure: { flock: 4 }, // 雲が4つ固まって来る
  kaze: { wind: 1.45, run: 14, need: 0.7 }, // 雲が速い。走るだけで電気がたまる
  kami: { mark: [14, 5.6] }, // 黄色い印が朝から落ちる：[始まる秒, 間]
  okami: { wolf: [16, 8, 6] }, // おおかみが多い：[始まる秒, 間, 一度に何匹まで]
  nyudo: { boss: 96 }, // 入道雲が昼すぎに来る
  dai: { tier: 2, need: 0.42 }, // 大きい雲だけ。5匹ずつふる
};
export const SKYS = Object.keys(WEATHER);
// 出かけた回数 runs の時の、i 番目の場所の天気。同じ日に同じ天気は並ばない
export function skyFor(runs, i) {
  if (!runs) return 'hare'; const L = SKYS.slice(1); const n = L.length; let x = Math.imul(Math.floor(runs / n) + 1, 2654435761) >>> 0; for (let k = n - 1; k > 0; k--) { x = (Math.imul(x ^ (x >>> 15), 2246822519) + 1) >>> 0; const j = x % (k + 1); [L[k], L[j]] = [L[j], L[k]]; } return L[(runs + i * 2) % n];
}
