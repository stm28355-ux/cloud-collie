// 羊の種類。w：塔で積まれる順（小さいほど下）。cap：ためられる電気。rate：たまる速さ（1 で約3秒で満タン）
// 決まりは、画面では絵と短い1行で見せる（ui/words.js）。数字はここが正。
export const KINDS = {
  nyudo: { w: 0, cap: 60, rate: 1, r: 1.05, size: 2 }, // 一番下の台。1匹で2段ぶん
  okami: { w: 1, cap: 18, rate: 1, r: 0.52 }, // こわくてみんながふるえる：全員のたまる速さ +12%
  yuki: { w: 2, cap: 8, rate: 1, r: 0.52 }, // くっつく：くずれにくくなる
  siro: { w: 3, cap: 10, rate: 1, r: 0.5 }, // 打つたびに毛がよくのびる
  ame: { w: 4, cap: 6, rate: 1, r: 0.5 }, // すぐ上の2匹の電気を2倍にして通す
  kuro: { w: 5, cap: 1e9, rate: 1.5, base: 10, r: 0.5 }, // 満タンがない。長く積むほどたまる
  inazuma: { w: 6, cap: 26, rate: 1.6, r: 0.5 }, // たくさん、早くたまる
  hoshi: { w: 7, cap: 55, rate: 0.45, r: 0.5 }, // 打っても電気がへらない
  kiri: { w: 8, cap: 10, rate: 1, r: 0.5 }, // 塔で一番電気の多い羊のまね
  yuyake: { w: 9, cap: 4, rate: 1, r: 0.48 }, // 高い段にいるほど、段の数だけ倍
  niji: { w: 10, cap: 10, rate: 1, r: 0.5 }, // 塔にいる種類の数で、全体が倍
  suji: { w: 11, cap: 8, rate: 1, r: 0.42, size: 1 }, // 首の長いアルパカ。てっぺんに5匹まで1列に立ち、1匹で1段
};
export const ORDER = Object.keys(KINDS);
export const GROW = 1.03; export const GROW_SIRO = 1.05; // 雲が1つはじけるたびに、群れの毛（ためられる電気）がのびる。しろは塔にいる時に多くのびる
export const FEAR = 0.1; // もじゃおおかみ1匹ごとに、みんなのたまる速さ
export const FULL = 3.2; // ふつうの羊が満タンになるまでの秒
export const NIJI = 0.05;
export const YUKI = 0.9; // ゆきの数の平方根ごとに、くずれずに積める段
export const RISK = 2; // 光る段1つは、何段ぶんに数えるか（1 = ふつう） // にじ1匹×種類1つごとの倍率
export const SPIRE = 5;
