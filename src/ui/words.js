// 画面に出す言葉。名前は単独、説明は短い1行（かっこで説明しない）。数字は core が正。
import { NIJI, SPIRE, GROW, GROW_SIRO } from '../core/kinds.js';
import { PLACES } from '../core/places.js';
export const KIND = {
  siro: ['しろ', '雲がはじけるたびに、毛がよくのびる'],
  ame: ['あまぐも', 'すぐ上の2匹の電気が2倍'],
  inazuma: ['いなずま', 'たくさん、早くたまる'],
  yuki: ['ゆき', '塔がくずれにくくなる'],
  kuro: ['くろ', '満タンがない。長く積むほどたまる'],
  hoshi: ['ほし', '打っても電気がへらない'],
  kiri: ['きり', '一番電気の多い羊のまねをする'],
  yuyake: ['ゆうやけ', '高い段にいるほど、電気がふえる'],
  niji: ['にじ', 'いる種類が多いほど、全部がふえる'],
  suji: ['すじ', `首が長い。てっぺんに${SPIRE}匹まで、1匹で1段`],
  nyudo: ['にゅうどう', '一番下の台。1匹で2段'],
  okami: ['もじゃおおかみ', 'みんながふるえて、早くたまる'],
};
export const PLACE = {
  hinata: ['ひなた丘', '丘の上は、3段ぶん高い'],
  suribachi: ['すりばち谷', '真ん中はくずれにくい。ふちは高い'],
  fusha: ['風車の尾根', '風車のそばは、電気が早い。突風でゆれる'],
  koori: ['氷の肩', '雪山の上は、6段ぶん高い。坂はくずれやすい'],
};
export const SKY = {
  hare: ['はれ', 'いつもの空'],
  niji: ['にじの日', 'にじの雲が、朝から来る'],
  mure: ['群れ雲の日', '雲が4つずつ固まって来る。続けて割れる'],
  kaze: ['風の日', '雲が速い。走るだけで電気がたまる'],
  kami: ['かみなりの日', '黄色い印が、朝から落ちる'],
  okami: ['おおかみの日', 'おおかみが、つぎつぎ来る'],
  nyudo: ['入道雲の日', '入道雲が、昼すぎに来る'],
  dai: ['大きな雲の日', '大きい雲だけ。羊が5匹ずつふる'],
};
export const DOG = {
  collie: ['コリー', '群れをまとめるのがうまい'],
  shiba: ['しば', '足が速くて、早く積む'],
  corgi: ['コーギー', '足が短い。塔がくずれにくい'],
  samoyed: ['サモエド', '自分の毛でも、電気がたまる'],
};
const time = (a) => (a < 60 ? '朝' : a < 110 ? '昼' : a < 165 ? '昼すぎ' : a < 226 ? '夕方' : '夜');
// 会える所：まだ会っていない羊にも出す
export function whereIs(k) {
  if (k === 'nyudo') return '夜の入道雲を割る'; if (k === 'niji') return 'どこでも、昼すぎから。にじの日は朝から';
  if (k === 'okami') return 'おおかみを、塔のそばで感電させる';
  return PLACES.filter((p) => p.sky.some((s) => s[2] === k)).map((p) => `${PLACE[p.id][0]}の${time(p.sky.find((s) => s[2] === k)[0])}`).slice(0, 2).join('・');
}
export const BADGE = { best: (n, f) => `一発 ${f(n)}`, maxN: (n) => `羊 ${n}匹`, wolvesIn: (n) => `おおかみを ${n}匹 群れに`, kindN: (n) => `羊の種類 ${n}つ`, maxStep: (n) => `${n}段の塔`, maxChain: (n) => `雲を ${n}つ 続けて`, shells: (n) => `入道雲を ${n}回 割る` };
export const RULE = { niji: Math.round(NIJI * 100), grow: Math.round((GROW - 1) * 100), growSiro: Math.round((GROW_SIRO - 1) * 100) };
