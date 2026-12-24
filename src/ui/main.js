// 画面の入口：読み込み → 題名（うしろでボットが遊ぶ）→ 地図 → 遊ぶ → 記念写真。
// 世界は 1/60 秒ずつ進め、描く時は残りの時間だけ先へずらす。入力は番号に直して残す（同じ回を組み立て直せる）。
import { newRun, step, DT, LEN, power, under, preview, shellNeed } from '../core/sim.js';
import { makeBot } from '../core/bot.js';
import { newMeta, finish, togglePen, opened, SAVE_VERSION } from '../core/meta.js';
import { DOGS } from '../core/sim.js';
import { KINDS, ORDER } from '../core/kinds.js';
import { View, NEED } from '../gfx/view.js';
import { load as loadAsset, setQuality } from '../gfx/assets.js';
import { portraits } from '../gfx/portrait.js';
import { VERSION } from '../version.js';
import { TEST, SCENE, SCENES, scene, loop } from './test.js';
import * as store from './store.js';
import * as input from './input.js';
import * as snd from './audio.js';
import * as hud from './hud.js';
import * as page from './pages.js';
import { openDialog, closeDialog, dialogOpen, setDialogFace } from './dialog.js';
import { startPlaylog, exportPlaylog, note, focusStart, focusEnd } from './playlog.js';
import { big } from './format.js';
import { KIND, SKY } from './words.js';
import { weather } from './art.js';

let m = store.load() ?? newMeta(); let rec = store.loadRecords(); const settings = { shake: true, low: null, buzz: true, ...store.loadSettings() }; snd.setAudio(settings);
const view = new View(document.getElementById('cv')); let P = {}; let mode = 'load'; let w = null; let bot = null; let acc = 0; let pw = 0; let pwT = 0; let stopT = 0; let slow = 0; let photo = null; let snap = 0; let codes = []; let last = null; let paused = false; let focusSheep = null; let hint = {}; let idle = 0; let overT = 0;
view.calm = settings.shake ? 1 : 0.35;
const persist = () => { store.save(m); store.saveRecords(rec); };
const setMode = (n) => { mode = n; document.body.dataset.screen = n; document.body.classList.toggle('playing', n === 'play'); input.state.enabled = n === 'play'; if (n !== 'play') input.clear(); };

// ---- 遊ぶ ----
function begin(o = {}) {
  closeDialog('go'); page.$page.innerHTML = ''; const seed = o.seed ?? (Date.now() % 1e6) + 1; w = newRun({ place: o.place ?? m.place, seed, party: o.party ?? m.pen, dog: o.dog ?? m.dog, sky: o.sky ?? page.skyOf(m, o.place ?? m.place) }); view.cow = opened(m, 'bell'); bot = null; codes = []; photo = null; snap = 0; acc = 0; pw = power(w); stopT = slow = overT = 0; hint = {}; paused = false; view.free = null; view.world(w); hud.reset(); setMode('play'); snd.setMusic('morning'); snd.play('go');
  if (!TEST) focusStart('一日', `${w.place}:${w.sky}:${seed}:${w.dogK}:${m.pen.join('.') || '-'}`);
}
function attract() { view.cow = opened(m, 'bell'); w = newRun({ place: m.place, seed: 7, party: ['ame', 'inazuma', 'suji', 'niji'], dog: m.dog }); bot = makeBot('keen', 3); for (let i = 0; i < 34 * 60; i++) { step(w, bot(w)); w.ev.length = 0; } view.free = null; view.world(w); acc = 0; }
function toTitle() { hud.reset(); if (!bot || mode === 'result') attract(); setMode('title'); page.title(P, m); snd.setMusic('title'); }
function toMap() { hud.reset(); if (!bot) attract(); setMode('map'); page.map(P, m, focusSheep); snd.setMusic('map'); }
function depart() { if (!m.runs) return begin(); toMap(); }
function end() {
  const r = finish(m, w); m = r.meta; for (const k of ['pops', 'wolvesIn', 'shots']) store.addCount(rec, k, r.st[k]); for (const k of ['best', 'maxStep', 'maxN', 'maxChain']) store.setMax(rec, k, r.st[k]); rec.laps.push({ p: w.place, d: w.dogK, best: r.st.best }); rec.laps = rec.laps.slice(-40); persist(); keepRun(r);
  if (!TEST) focusEnd('一日', '終わり', `${r.st.best}:${r.st.maxStep}段:${r.st.maxN}匹`); last = { ...r, place: w.place }; setMode('result'); page.result(P, r, w, photo); view.free = nightCam; snd.setMusic('night'); r.got.forEach((i, j) => setTimeout(() => mode === 'result' && snd.play('stamp', { n: j }), 900 + j * 420)); hud.reset();
}
// 操作の列（番号×続いたコマ数）。最近10回ぶん。操作の記録と一緒に書き出す
function keepRun(r) { if (TEST) return; try { const L = JSON.parse(localStorage.getItem('cloud-collie-runs') || '[]'); L.push({ at: Date.now(), v: VERSION, place: w.place, seed: w.seed, dog: w.dogK, sky: w.sky, pen: w.party, best: r.st.best, in: codes.map(([c, n]) => `${c}x${n}`).join(' ') }); while (L.length > 10) L.shift(); localStorage.setItem('cloud-collie-runs', JSON.stringify(L)); } catch { /* いっぱい */ } }
const nightCam = (v, dt) => { v.nt = (v.nt ?? 0) + dt; const c = v.cam; const a = v.yaw + v.nt * 0.06; const h = v.land.pl.h; const gx = w.G.x; const gz = w.G.z; const d = v.tall ? 17 : 14; const y = h(gx, gz); v.at.set(gx, y + 1.2, gz); c.position.set(gx + Math.sin(a) * d, Math.max(y + 4.5, h(gx + Math.sin(a) * d, gz + Math.cos(a) * d) + 1.2), gz + Math.cos(a) * d); c.lookAt(gx, y + 2.6, gz); c.updateMatrixWorld(); };

// 起きたこと → 音・札・揺れ
function happen(e) {
  view.event(e, w); if (mode !== 'play' && mode !== 'result') return; const at = (x, y, z) => view.project(x, y, z);
  if (e.e === 'hold') { snd.play('hold'); hint.hold = 1; } if (e.e === 'stage') { snd.play('stage', e); if (e.over && !hint.over) hint.over = w.t; }
  if (e.e === 'creak') { snd.play('creak'); input.buzz(0.4, 120); } if (e.e === 'topple') { snd.play('topple', e); input.buzz(0.8, 260); hud.sign('fell', '<b>くずれた！</b> 電気は半分のこる', 2.4); }
  if (e.e === 'bark') snd.play('bark', { dog: w.dogK, v: e.empty ? 0.7 : 0.45 }); if (e.e === 'zap') { snd.play('zap', { ...e, dog: w.dogK }); }
  if (e.e === 'bolt') { snd.play('bolt', e); input.buzz(1, 220); stopT = settings.shake ? 0.055 : 0; slow = 0.5; hud.boom(e.V, e.rec && w.shots > 1); hud.setBoom(1.7); hint.bark = (hint.bark ?? 0) + 1; if (e.rec) snap = 0.09; }
  if (e.e === 'hurt') { snd.play('hurt'); const c = w.clouds.find((q) => q.id === e.id); const p = c && at(c.x, w.pl.h(c.x, c.z) + 1.5, c.z); if (c && e.n === 0) hud.pop(p?.x ?? innerWidth / 2, p?.y ?? innerHeight / 2, `<img src="${P[c.k]}">あと ${big(c.need)}`, 'low'); }
  if (e.e === 'pop') { snd.play('pop', { n: e.n, count: e.count, big: e.shell !== undefined }); input.buzz(0.6, 110); const p = at(e.x, e.y, e.z) ?? { x: innerWidth / 2, y: 120 }; if (e.shell !== undefined) { p.x = innerWidth / 2; p.y = Math.max(200, innerHeight * 0.3) - e.n * 50; } hud.pop(p.x, p.y, e.shell !== undefined ? `<b>${e.shell + 1}</b>回 割った！` : `<img src="${P[e.k]}">＋${e.count}`, e.n ? 'chain' : ''); hint.pop = (hint.pop ?? 0) + 1; }
  if (e.e === 'boing') snd.play('boing', e); if (e.e === 'convert') { snd.play('convert'); const p = at(e.x, w.pl.h(e.x, e.z) + 2, e.z); if (p) hud.pop(p.x, p.y, `<img src="${P.okami}">＋1`, 'chain'); }
  if (e.e === 'wolf') { snd.play('wolf'); hint.wolf = w.t; } if (e.e === 'grab') { snd.play('grab'); hud.sign(`grab${w.t}`, '<b>くわえられた！</b> 追いかけて', 4); } if (e.e === 'save') { snd.play('save'); hud.sign('saved', '<b>とりかえした！</b>', 1.8); }
  if (e.e === 'shoo') snd.play('shoo'); if (e.e === 'lost') snd.play('lost'); if (e.e === 'boss') { snd.play('boss'); hud.sign('boss', '<b>入道雲が来た！</b> 何度でも割れる', 5); } if (e.e === 'mark') { snd.play('mark'); if ((m.tut.mark ?? 0) < 2 && !hint.mark) { hint.mark = 1; m.tut.mark = (m.tut.mark ?? 0) + 1; hud.sign('mark', '黄色い印に入ると、<b>電気がたまる</b>', 3.4); } }
  if (e.e === 'thunder') { snd.play('thunder'); if (e.n) { input.buzz(0.7, 160); const p = at(e.x, w.pl.h(e.x, e.z) + 1.5, e.z); if (p) hud.pop(p.x, p.y, '満タン！', 'chain'); } } if (e.e === 'gustwarn') { snd.play('gustwarn'); hud.sign('gust', '<b>突風が来る</b>', 2); } if (e.e === 'gust') snd.play('gust'); if (e.e === 'over') overT = 2.6;
  if (e.e === 'over') snd.play('over');
}
// 今やることの1行。はじめての日だけ順に出し、あとは出来事の時だけ
const KEYS = { keys: ['WASD', 'Space'], pad: ['左スティック', 'A'], touch: ['左の指', '右の指'] };
function guide(dt) {
  const d = KEYS[input.state.device] ?? KEYS.keys; const t = m.tut; const first = !t.done; const c = under(w, w.dog.x, w.dog.z);
  if (w.t < (first ? 1.2 : 3.2)) { hud.sign('start', first ? '' : w.sky === 'hare' ? '<b>おはよう！</b>' : `${weather(w.sky)}<b>${SKY[w.sky][0]}。</b>${SKY[w.sky][1]}`); return; }
  if (w.t > LEN - 20 && w.t < LEN - 14) { hud.sign('last', '<b>もうすぐ日がかわる</b>'); return; }
  if (first) {
    if (w.mode === 'hold') { const v = w.pv?.volts ?? 0; const cl = under(w); const go = (cl && v >= cl.need) || w.hold.wob > 0.35; hud.sign(go ? 'let' : 'grow', go ? '<b>はなす！</b>' : '<b>そのまま押しつづける</b>'); return; }
    if ((hint.bark ?? 0) >= 3 && hint.pop) { t.done = 1; persist(); hud.sign('', ''); return; }
    if (w.mode === 'free' && w.cool <= 0) { if (c && hud.nearest(w, pw)) hud.sign('press', `<kbd>${d[1]}</kbd><b>押しつづける</b>`); else hud.sign('to', `<kbd>${d[0]}</kbd><b>黄色い影へ</b>`); } return;
  }
  if (w.mode === 'hold') { if (w.hold.wob > 0.5) { hud.sign('wob', '<b>ぐらぐら！</b>'); return; } if (hint.over && (t.over ?? 0) < 2 && hint.over > 0) { t.over = (t.over ?? 0) + 1; hint.over = -1; hud.sign('over', '<b>光る段は、2つぶん！</b>', 2.6); return; } if (w.wolves.some((q) => q.look) && (t.wolf ?? 0) < 3 && !hint.wl) { hint.wl = 1; t.wolf = (t.wolf ?? 0) + 1; hud.sign('look', '<b>おおかみが見ている。</b>いま、はなすと…', 2.6); return; } }
  if (hint.wolf && w.t - hint.wolf < 3 && (t.wolf ?? 0) < 3) { hud.sign('wolf', '<b>おおかみ！</b> 塔を見せて、感電させよう'); return; }
  idle = w.mode === 'free' && !c ? idle + dt : 0; if (idle > 9) { hud.sign('idle', hud.nearest(w, pw) ? '<b>黄色い影へ</b>' : '白い影でも、2回打てばはじける'); return; } hud.sign('', '');
}
function tickPlay() {
  let c = 0;
  if (!bot) { const i = input.read(DT); const s = Math.sin(view.yaw); const k = Math.cos(view.yaw); c = input.encode(i.x * k + i.y * s, -i.x * s + i.y * k, i.hold); const L = codes[codes.length - 1]; if (L && L[0] === c) L[1]++; else codes.push([c, 1]); step(w, input.decode(c)); } else step(w, bot(w)); if (view.cow && mode === 'play' && Math.hypot(w.dog.vx, w.dog.vz) > 3 && Math.floor(w.t / 0.36) !== Math.floor((w.t - DT) / 0.36)) snd.play('cow', { i: Math.floor(w.t / 0.36) });
  for (const e of w.ev) happen(e); w.ev.length = 0;
}
let slowT = 0; let badT = 0;
function frame(ms) {
  const real = Math.min(0.1, ms / 1000); if (mode === 'load' || (document.hidden && !TEST)) return; let dt = real;
  if (paused || (dialogOpen() && mode === 'play')) { snd.charge(false); snd.tick(); return; }
  if (stopT > 0) { stopT -= real; dt = 0; } else if (slow > 0) { slow -= real; dt = real * (slow > 0.25 ? 0.45 : 0.8); }
  if (input.cam.yaw) { view.yaw += input.cam.yaw; view.userYaw = 1.6; input.cam.yaw = 0; } if (input.cam.pitch) { view.drag = Math.max(-0.3, Math.min(0.6, (view.drag ?? 0) + input.cam.pitch)); input.cam.pitch = 0; }
  acc += dt; let n = 0; while (acc >= DT && n++ < 7) { acc -= DT; if (w.over) { w.t += DT; idleWorld(); } else tickPlay(); if (mode === 'load') return; } if (n >= 7) acc = 0;
  pwT -= real; if (pwT <= 0) { pwT = 0.2; pw = power(w); view.power = pw; }
  view.reach = w.mode === 'hold' && (w.pv?.volts ?? 0) >= (under(w)?.need ?? 1e99);
  view.frame(dt, w, Math.min(acc, DT));
  if (snap > 0) { snap -= real; if (snap <= 0) shoot(); }
  if (mode === 'play') {
    hud.update(real, w, view, pw); hud.touch(input.stick, w.mode === 'hold', input.state.device === 'touch'); if (!bot) guide(real); const h = w.mode === 'hold'; const pv = h ? preview(w) : null; const fill = h ? w.hold.list.reduce((a, s) => a + Math.min(1, s.q / ((KINDS[s.k].base ?? KINDS[s.k].cap) * s.g)), 0) / w.hold.list.length : 0; snd.charge(h, h ? Math.min(1, fill * 0.7 + pv.step * 0.018) : 0, h && w.hold.lay.layers > Math.floor(w.hold.safe)); if (h && fill > 0.97 && !w.hold.rang) { w.hold.rang = 1; snd.play('full'); }
    snd.setMusic(w.t > w.bossAt && (w.t < w.bossAt + 40 || w.t > 226) ? 'storm' : w.t > 165 ? 'eve' : w.t > 60 ? 'day' : 'morning'); if (overT > 0) { overT -= real; if (overT <= 0) end(); }
  }
  snd.tick(); rec.playSec += real;
  // 重い機械では、影と細かさを落とす（自分で「軽い」を選んだ時はそのまま）
  if (settings.low === null && mode === 'play') { slowT = slowT * 0.97 + real * 0.03; badT = slowT > 1 / 32 ? badT + real : 0; if (badT > 2.5) { view.setLow(true); badT = -1e9; note('軽くした', String(Math.round(1 / slowT))); } }
}
// 終わった後：羊は草を食べ、雲は流れる
function idleWorld() { for (const s of w.sheep) { s.vx *= 0.94; s.vz *= 0.94; } for (const c of w.clouds) { if (!c.boss) { c.x += c.vx * DT; c.z += c.vz * DT; } } w.dog.vx *= 0.9; w.dog.vz *= 0.9; }
function shoot() { const s = view.R.domElement; const c = document.createElement('canvas'); const W = 960; const H = 720; c.width = W; c.height = H; const r = Math.max(W / s.width, H / s.height); const sw = W / r; const sh = H / r; c.getContext('2d').drawImage(s, (s.width - sw) / 2, (s.height - sh) * 0.35, sw, sh, 0, 0, W, H); photo = c.toDataURL('image/jpeg', 0.86); }

// ---- 窓：山小屋の掲示の紙（上に黄色い道しるべ） ----
setDialogFace(({ title }) => `<header><h2><span>${title}</span></h2><button data-act="close" aria-label="閉じる"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header><div class="body" data-dlg="body"></div><footer data-dlg="foot"></footer>`);
const armed = (b, label, go) => { let t = -1e9; const was = b.textContent; b.addEventListener('click', () => { if (performance.now() - t > 3000) { t = performance.now(); b.textContent = label; setTimeout(() => { if (b.isConnected) b.textContent = was; }, 3000); return; } go(); }); };
function help() { openDialog({ title: '遊び方', kind: 'help', body: page.helpHTML(P, m) + `<h3>操作</h3>${page.keysHTML}`, onClose: back }); }
const back = () => { if (mode === 'play') { acc = 0; input.clear(); } };
function pause() {
  if (mode !== 'play' || overT > 0) return; openDialog({ title: 'ひと休み', kind: 'pause', body: (el) => { el.innerHTML = `<nav class="stack"><button data-act="close2" data-main>つづける</button><button data-act="help">遊び方</button><button data-act="settings">設定</button><button data-act="quit">やめて地図へ</button></nav>`; armed(el.querySelector('[data-act=quit]'), 'もう一度押すと やめる', () => { if (!TEST) focusEnd('一日', 'やめた', String(Math.round(w.t))); snd.charge(false); closeDialog('quit'); bot = null; attract(); toMap(); }); }, onClose: back });
}
function openSettings() {
  openDialog({ title: '設定', kind: 'settings', onClose: back, body: (el) => {
    const range = (k, l) => `<label class="row"><span>${l}</span><input type="range" min="0" max="1" step="0.05" value="${settings[k]}" data-set="${k}"></label>`; const chk = (k, l, v) => `<label class="row"><span>${l}</span><input type="checkbox" ${v ? 'checked' : ''} data-set="${k}"></label>`;
    el.innerHTML = `${range('volume', '効果音')}${range('bgm', '音楽')}${chk('mute', '音を切る', settings.mute)}${chk('shake', '画面のゆれ', settings.shake)}${chk('low', '軽い絵にする', view.low)}<h3>操作</h3>${page.keysHTML}<h3>記録</h3>${page.recordsHTML(m, rec)}<h3>保存</h3><div class="row btns"><button data-act="export">書き出す</button><button data-act="import">読み込む</button></div><textarea data-io rows="2" placeholder="書き出した文字列をここへ"></textarea><div class="row"><span>操作の記録</span><button data-act="playlog">書き出す</button></div><div class="row"><span>初めから</span><button data-act="reset">消して始める</button></div><p class="ver">版 ${VERSION}</p>`;
    el.addEventListener('input', (e) => { const k = e.target.dataset.set; if (!k) return; settings[k] = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value); if (k === 'low') view.setLow(settings.low); view.calm = settings.shake ? 1 : 0.35; snd.setAudio(settings); store.saveSettings(settings); }); el.addEventListener('change', (e) => { if (e.target.dataset.set === 'volume') snd.play('save'); });
    const io = el.querySelector('[data-io]'); el.querySelector('[data-act=export]').addEventListener('click', () => { io.value = store.exportText({ ...m, rec }); io.select(); });
    el.querySelector('[data-act=import]').addEventListener('click', () => { try { const o = store.importText(io.value); rec = o.rec ?? rec; delete o.rec; m = { ...newMeta(), ...o }; persist(); closeDialog('import'); toTitle(); } catch (err) { io.value = ''; io.placeholder = err.message; } });
    el.querySelector('[data-act=playlog]').addEventListener('click', exportPlaylog); armed(el.querySelector('[data-act=reset]'), 'もう一度押すと 消える', () => { store.wipe(); m = newMeta(); rec = { counts: {}, max: {}, playSec: 0, laps: [] }; persist(); closeDialog('reset'); bot = null; toTitle(); });
  } });
}
const again = (fn) => { snd.wake(); snd.play('tap'); fn(); };
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act; const [k, v] = a.split(':');
  if (a === 'depart') again(depart); else if (a === 'map') again(() => { focusSheep = null; toMap(); }); else if (a === 'go') again(() => begin()); else if (a === 'again') again(() => begin({ place: last?.place ?? m.place })); else if (a === 'title') again(toTitle); else if (a === 'help') again(help); else if (a === 'settings') again(openSettings); else if (a === 'pause') again(pause); else if (a === 'close2') again(() => closeDialog('go'));
  else if (k === 'place') again(() => { focusSheep = null; if (opened(m, 'place', v) && m.place !== v) { m = { ...m, place: v }; persist(); attract(); } keepScroll(() => page.map(P, m)); }); else if (k === 'dog') again(() => { focusSheep = null; if (opened(m, 'dog', v) && m.dog !== v) { setDog(v); return; } keepScroll(() => page.map(P, m, null, true)); }); else if (k === 'sheep') again(() => { focusSheep = v; m = togglePen(m, v); persist(); keepScroll(() => page.map(P, m, v)); });
});
function keepScroll(fn) { const s = page.$page.querySelector('#map')?.scrollTop ?? 0; const f = page.$page.querySelector('.flock')?.scrollLeft ?? 0; fn(); const q = page.$page.querySelector('#map'); if (q) q.scrollTop = s; const g = page.$page.querySelector('.flock'); if (g) g.scrollLeft = f; }
function setDog(v) { m = { ...m, dog: v }; persist(); snd.play('bark', { dog: v }); w.dogK = v; w.D = DOGS[v]; attract(); keepScroll(() => page.map(P, m, null, true)); }
addEventListener('keydown', (e) => { if (e.code === 'Escape') { if (mode === 'play' && !dialogOpen() && performance.now() - escT > 80) pause(); } if (e.repeat || dialogOpen()) return; if ((e.code === 'Space' || e.code === 'Enter') && !e.target.closest?.('button')) { const b = page.$page.querySelector('.way.big'); if (b && mode !== 'play' && performance.now() - shownAt > 350) { e.preventDefault(); b.click(); } } });
let escT = 0; let shownAt = 0; new MutationObserver(() => { if (!document.body.dataset.dialog) escT = performance.now(); }).observe(document.body, { attributes: true, attributeFilter: ['data-dialog'] }); new MutationObserver(() => { shownAt = performance.now(); }).observe(page.$page, { childList: true });
input.on.any = () => snd.wake(); input.on.menu = () => (dialogOpen() ? closeDialog('pad') : pause()); addEventListener('pointerdown', () => snd.wake(), { capture: true, once: false });
addEventListener('resize', () => view.resize()); document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !dialogOpen() && !TEST) pause(); });

// ---- 確かめの場面 ----
const demo = (t, o = {}) => { w = newRun({ place: o.place ?? 'hinata', seed: o.seed ?? 1, party: o.party ?? ['suji', 'inazuma'], dog: o.dog ?? 'collie', sky: o.sky ?? 'hare' }); const b = makeBot(o.skill ?? 'keen', 1); let g = 0; while (w.t < t && g++ < 2e4) { step(w, b(w)); w.ev.length = 0; } while (o.until && !o.until(w) && g++ < 4e4) { step(w, b(w)); w.ev.length = 0; } page.$page.innerHTML = ''; view.free = null; view.world(w); if (w.mode !== 'free') { view.at.set(w.C.x, w.pl.h(w.C.x, w.C.z) + 4, w.C.z); view.dist = 17; view.pitch = 0.05; } bot = b; setMode('play'); hud.reset(); m.tut = { done: 1 }; paused = !!o.freeze; for (let i = 0; i < 50; i++) { if (i < 6) { step(w, b(w)); for (const e of w.ev) view.event(e, w); w.ev.length = 0; } pw = power(w); view.power = pw; view.frame(DT * (i < 6 ? 1 : 2), i < 6 ? w : w); } hud.update(0.1, w, view, pw); };
const rich = () => ({ ...newMeta(), runs: 23, badges: { hinata: [1, 1, 1], suribachi: [1, 1, 0], fusha: [1, 0, 0], koori: [0, 0, 0] }, best: { hinata: { best: 8.4e6 }, suribachi: { best: 3.1e7 }, fusha: { best: 9.9e5 } }, seen: { siro: 900, ame: 120, inazuma: 80, yuki: 12, kuro: 60, yuyake: 44, suji: 30, okami: 9, kiri: 8 }, pen: ['suji', 'inazuma'], tut: { done: 1 }, place: 'suribachi', dog: 'shiba' });
scene('start', '題名', () => { m = newMeta(); toTitle(); });
scene('play', '走っている所', () => demo(66, { until: (q) => q.mode === 'free' && q.t > 66.8 && Math.hypot(q.dog.vx, q.dog.vz) > 7, freeze: 1 }));
scene('hold', '積んでいる所', () => demo(120, { until: (q) => q.mode === 'hold' && q.hold.t > 2.4, freeze: 1 }));
scene('night', '入道雲', () => demo(240, { place: 'koori', dog: 'samoyed', until: (q) => q.mode === 'hold' && q.hold.t > 2, freeze: 1 }));
scene('first', '初めての日', () => { m = newMeta(); begin({ seed: 5 }); });
scene('map', '地図', () => { m = rich(); toMap(); }); scene('map0', '始めの地図', () => { m = { ...newMeta(), runs: 1 }; focusSheep = 'niji'; toMap(); });
scene('result', '結果', () => { demo(200, { place: 'fusha', dog: 'shiba', until: (q) => q.mode === 'hold' && q.hold.t > 2 }); shoot(); m = { ...rich(), badges: { hinata: [1, 1, 0], suribachi: [0, 0, 0], fusha: [0, 0, 0], koori: [0, 0, 0] } }; w.best = 8888.8e8; w.maxChain = 12; w.maxStep = 38; w.wolvesIn = 7; w.pops = 123; w.t = 285; w.over = true; w.mode = 'free'; w.hold = null; for (const s of w.sheep) { s.m = 'walk'; s.y = w.pl.h(s.x, s.z); } bot = null; paused = false; end(); });
scene('help', '遊び方', () => { m = rich(); toTitle(); help(); }); scene('settings', '設定', () => { m = rich(); toTitle(); openSettings(); }); scene('pause', 'ひと休み', () => { demo(80, {}); paused = false; bot = null; pause(); });

// ---- 始める ----
window.__ready = false; page.load(0); if (settings.low || input.state.device === 'touch') setQuality(0.8); // スマホは、面の数を6割に
(async () => {
  hud.build({}); const need = [...NEED(m.dog), ...Object.keys(DOGS).filter((d) => d !== m.dog).map((d) => ['quad', d])]; let n = 0; await Promise.all(need.map(([a, b]) => loadAsset(a, b).then(() => page.load(++n / need.length))));
  P = portraits(view.R, [...ORDER.map((k) => ['sheep', k]), ...Object.keys(DOGS).map((d) => ['quad', d])]); view.resize(); hud.build(P); input.start(document.getElementById('cv')); if (settings.low) view.setLow(true);
  if (TEST && SCENES[SCENE]) SCENES[SCENE].setup(); else toTitle();
  if (!TEST) startPlaylog(); loop(frame); window.__scenes = Object.entries(SCENES).map(([name, v]) => ({ name, note: v.note })); if (TEST) { window.__go = (s) => { closeDialog('go'); bot = null; paused = false; overT = 0; SCENES[s].setup(); }; window.__g = { get w() { return w; }, get m() { return m; }, set m(v) { m = v; }, get mode() { return mode; }, view, live() { bot = null; paused = false; }, step: (k) => { for (let i = 0; i < k && mode === 'play'; i++) { if (w.over) break; tickPlay(); } }, bot: (s) => { bot = s ? makeBot(s, 1) : null; }, end, begin, frame, snd, shellNeed, KIND, SAVE_VERSION }; } setTimeout(() => { window.__ready = true; }, 400);
})();
