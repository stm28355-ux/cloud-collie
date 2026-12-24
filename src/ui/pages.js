// 遊んでいない間の画面：ポスターの題名・1枚の登山地図（場所・犬・柵）・夕方の記念写真（結果）・登山道の絵巻（遊び方）。
import { lettering, badge, lock, FIG, weather } from './art.js';
import { island } from './mapart.js';
import { skyFor } from '../core/weather.js';
import { KIND, PLACE, SKY, DOG, BADGE, whereIs, RULE } from './words.js';
import { BADGES, opened, needFor, total, penList, GIFTS } from '../core/meta.js';
import { PLACES } from '../core/places.js';
import { DOGS } from '../core/sim.js';
import { SPIRE } from '../core/kinds.js';
import { big, num, time } from './format.js';
export const $page = document.getElementById('page');
export const skyOf = (m, id) => skyFor(m.runs, PLACES.findIndex((p) => p.id === id));
export const sign = (label, act, cls = '') => `<button class="way ${cls}" data-act="${act}"><span>${label}</span></button>`;
export function load(p = 0) {
  if (!document.getElementById('poster')) $page.innerHTML = `<section id="poster" class="loading"><div class="frame"></div><h1>${lettering('CLOUD')}${lettering('COLLIE')}</h1><div class="sunup"><i></i></div></section>`;
  document.querySelector('.sunup i').style.transform = `translateY(${(1 - p) * 100}%)`;
}
export function title(P, m) {
  $page.innerHTML = `<section id="poster"><div class="frame"><span>ひつじ雲の番犬</span><span>${total(m) ? `印 ${total(m)} / 12` : '朝から夜まで 5分'}</span></div><h1>${lettering('CLOUD', P.siro)}${lettering('COLLIE', P.yuyake)}</h1><nav class="pole">${sign('でかける', 'depart', 'big')}${m.runs ? sign('地図', 'map', 'left') : ''}${sign('遊び方', 'help', m.runs ? '' : 'left')}${sign('設定', 'settings', m.runs ? 'left' : '')}</nav></section>`;
}
const SPOT = { hinata: [23, 66], suribachi: [40, 25], fusha: [66, 68], koori: [80, 27] };
export function map(P, m, focus = null, focusDog = false) {
  const pl = PLACES.map((p) => {
    const ok = opened(m, 'place', p.id); const [x, y] = SPOT[p.id]; const b = m.best[p.id];
    return `<button class="spot ${m.place === p.id ? 'sel' : ''} ${ok ? '' : 'off'}" style="left:${x}%;top:${y}%" data-act="place:${p.id}"><img src="${island(p.id, 260, !ok)}" alt=""><span class="nm">${PLACE[p.id][0]}</span>${ok ? `<span class="fc">${weather(skyOf(m, p.id))}</span><span class="bs">${BADGES[p.id].map(([k], i) => badge(k, m.badges[p.id][i])).join('')}</span>${b ? `<span class="hi">${big(b.best)}</span>` : ''}` : `<span class="lk">${lock}印 ${needFor('place', p.id)}</span>`}</button>`;
  }).join('');
  const path = `<svg class="trail" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M23 66C30 50 28 34 40 27S56 50 62 62S74 42 80 28" /></svg>`;
  const dogs = Object.keys(DOGS).map((d) => { const ok = opened(m, 'dog', d); return `<button class="stamp ${m.dog === d ? 'sel' : ''} ${ok ? '' : 'off'}" data-act="dog:${d}"><i><img src="${P[d]}" alt=""></i><b>${DOG[d][0]}</b>${ok ? '' : `<em>${lock}印 ${needFor('dog', d)}</em>`}</button>`; }).join('');
  const max = opened(m, 'pen'); const nextPen = GIFTS.find((g) => g.pen && g.n > total(m)); const pen = Array.from({ length: max }, (_, i) => { const k = m.pen[i]; return k ? `<button class="in" data-act="sheep:${k}"><img src="${P[k]}" alt="${KIND[k][0]}"></button>` : '<span class="in none"></span>'; }).join('');
  const flock = penList.map((k) => { const ok = !!m.seen[k]; return `<button class="ew ${ok ? '' : 'off'} ${m.pen.includes(k) ? 'gone' : ''} ${focus === k ? 'sel' : ''}" data-act="sheep:${k}"><img src="${P[k]}" alt=""><b>${ok ? KIND[k][0] : '？'}</b></button>`; }).join('');
  const f = focus ? line(m, focus) : `<b class="sky">${weather(skyOf(m, m.place))}${SKY[skyOf(m, m.place)][0]}</b>${SKY[skyOf(m, m.place)][1]}<b>${focusDog ? DOG[m.dog][0] : PLACE[m.place][0]}</b>${focusDog ? DOG[m.dog][1] : PLACE[m.place][1]}`;
  const bl = BADGES[m.place].map(([k, n], i) => `<li class="${m.badges[m.place][i] ? 'on' : ''}">${badge(k, m.badges[m.place][i])}<span>${BADGE[k](n, big)}</span></li>`).join('');
  $page.innerHTML = `<section id="map"><div class="sheet"><div class="folds"></div>${path}${pl}<div class="legend"><b>${PLACE[m.place][0]}</b><ul>${bl}</ul></div><svg class="north" viewBox="0 0 40 60"><path d="M20 2L32 40 20 32 8 40z"/><text x="20" y="58">N</text></svg></div><aside><div class="dogs">${dogs}</div><p class="say">${f}</p>${sign('出発', 'go', 'big')}</aside><div class="meadow"><div class="pen"><small>連れていく羊${nextPen ? `<em>印 ${nextPen.n} で ＋1</em>` : ''}</small><div>${pen}</div></div><div class="flock">${flock}</div></div><button class="back" data-act="title" aria-label="もどる"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg></button><nav class="corner"><button data-act="help">遊び方</button><button data-act="settings">設定</button></nav></section>`;
}
export function line(m, k) { const ok = !!m.seen[k]; return `<b>${KIND[k][0]}</b>${KIND[k][1]}<br><small>${ok ? `今までに ${num(m.seen[k])}匹` : `会える所：${whereIs(k)}`}</small>`; }
export function result(P, r, w, photo) {
  const { st, got, news, met, record, meta: m } = r; const p = w.place;
  const row = [['段', st.maxStep], ['羊', st.maxN], ['続けて', st.maxChain], ['はじけた雲', st.pops], ['群れに入れたおおかみ', st.wolvesIn]].filter(([, v]) => v > 0).map(([a, v]) => `<li><span>${a}</span><b>${num(v)}</b></li>`).join('');
  const st3 = BADGES[p].map(([k, n], i) => `<div class="st ${m.badges[p][i] ? 'on' : ''} ${got.includes(i) ? 'new' : ''}" style="--i:${i}">${badge(k, m.badges[p][i])}<span>${BADGE[k](n, big)}</span></div>`).join('');
  const gift = news.map((g) => (g.place ? `<div class="gift"><img src="${island(g.place, 260)}" alt=""><b>${PLACE[g.place][0]}</b>へ行ける</div>` : g.dog ? `<div class="gift"><img src="${P[g.dog]}" alt=""><b>${DOG[g.dog][0]}</b>が来た</div>` : g.pen ? '<div class="gift pen"><b>柵が広くなった</b>もう1匹 連れていける</div>' : '<div class="gift bell"><b>金のカウベル</b>12の印がそろった</div>')).join('') + (met.length ? `<div class="gift met">${met.slice(0, 5).map((k) => `<img src="${P[k]}" alt="${KIND[k][0]}">`).join('')}<b>はじめて会った羊</b></div>` : '');
  $page.innerHTML = `<section id="result"><figure class="card">${photo ? `<img src="${photo}" alt="きょうの一発の写真">` : '<i class="blank"></i>'}<figcaption><small>${weather(w.sky)}${PLACE[p][0]}　きょうの一発</small><b id="big">${big(st.best)}</b><em>ボルト</em>${record && m.runs > 1 ? '<strong>新しい記録</strong>' : ''}</figcaption></figure><div class="side"><div class="sts">${st3}</div><ul class="rows">${row}</ul><div class="gifts">${gift}</div><div class="ways">${sign(`もう一度<i>${weather(skyOf(m, p))}${SKY[skyOf(m, p)][0]}</i>`, 'again', 'big sky')}${sign('地図へ', 'map', 'left')}</div></div></section>`;
}
const TRAIL = [
  ['shadow', '雲の下へ', '地面の丸い影の上が、雲の真下。黄色く光る影なら、いまの群れで届く。'],
  ['hold', '押しつづける', '犬がぐるぐる回って、羊が塔になる。毛がこすれて電気がたまる。'],
  ['bark', 'はなす', '「ワン！」で電気が下から上へ。電気 × 段の数が、雲にぶつかる。'],
  ['rain', '雲が羊に', 'はじけた雲は羊になって降ってくる。あまった電気は、となりの雲へ。はじけるたびに、毛ものびる。'],
  ['risk', '光る段', '黄色い輪より上の段は、2つぶん。でも、ぐらついてくる。くずれると電気が半分。'],
  ['hill', '丘の上', '高い所で積むと、その高さも段になる。坂ではくずれやすい。'],
  ['wolf', 'おおかみ', '光る塔を見に来る。近くにいる時にはなすと、もじゃもじゃになって群れに入る。'],
  ['boss', '入道雲', '夜に来る。何度でも割れる。黄色い印に立つと、かみなりの電気がたまる。'],
];
export function helpHTML(P, m) {
  const t = TRAIL.map(([k, a, b], i) => `<li><i>${i + 1}</i>${FIG[k]}<b>${a}</b><p>${b}</p></li>`).join('');
  const s = Object.keys(KIND).map((k) => { const ok = !!m.seen[k]; return `<li class="${ok ? '' : 'off'}"><img src="${P[k]}" alt=""><div><b>${KIND[k][0]}</b><p>${KIND[k][1]}</p><small>${whereIs(k)}</small></div></li>`; }).join('');
  return `<ol class="trailroll">${t}</ol><h3>羊の帖</h3><p class="order">塔は、この順に下から積まれる。電気も下から上へ通る。</p><ul class="book">${s}</ul><h3>きょうの天気</h3><p class="order">出かけるたびに、場所ごとに変わる。</p><ul class="book wxs">${Object.keys(SKY).map((k) => `<li>${weather(k)}<div><b>${SKY[k][0]}</b><p>${SKY[k][1]}</p></div></li>`).join('')}</ul><h3>細かい決まり</h3><ul class="rules"><li>雲が1つはじけるたびに、群れの毛が ${RULE.grow}% のびて、電気が多くたまる。塔にいるしろは ${RULE.growSiro}%。</li><li>にじは、1匹につき、いる種類1つごとに全部が ${RULE.niji}% ふえる。</li><li>すじは、てっぺんに${SPIRE}匹まで。あとは、ほかの羊と同じ段に入る。</li><li>押しながら動くと、塔ごとゆっくり動く。</li><li>雲を続けてはじけさせると、2つめから羊が1匹ずつ多い。</li><li>羊が130匹をこえると、同じ種類どうしが1つになって大きくなる。力はそのまま。</li></ul>`;
}
export const keysHTML = '<ul class="keys"><li><b>動く</b><span>WASD・矢印</span></li><li><b>押す</b><span>Space・左クリック</span></li><li><b>見回す</b><span>Q・E・右ドラッグ</span></li><li><b>指</b><span>左で動く・右で押す</span></li><li><b>コントローラー</b><span>左スティック・A</span></li></ul>';
export function recordsHTML(m, rec) {
  const c = [['出かけた日', num(m.runs)], ['はじけた雲', num(rec.counts.pops ?? 0)], ['群れに入れたおおかみ', num(rec.counts.wolvesIn ?? 0)], ['一番大きい一発', big(rec.max.best ?? 0)], ['一番高い塔', `${num(rec.max.maxStep ?? 0)}段`], ['一番多い羊', `${num(rec.max.maxN ?? 0)}匹`], ['遊んだ時間', time(rec.playSec)]];
  return `<ul class="rows">${c.map(([a, v]) => `<li><span>${a}</span><b>${v}</b></li>`).join('')}</ul>`;
}
