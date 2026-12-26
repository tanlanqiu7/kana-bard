import { ROWS, KEYS, YOKAI, RELICS, NODES } from './data.js';
import { STROKES } from './strokes.js';
import * as L from './logic.js';
import { audio, unlock, say, sfx } from './audio.js';

const $ = (q, el = document) => el.querySelector(q), app = $('#app'), modal = $('#modal'), rnd = Math.random;
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORE = 'kana-bard';

// ── 存檔 ──
let S = load(), B = null, busy = false, screen = 'home', typed = '';
function load() { try { const s = JSON.parse(localStorage.getItem(STORE)); if (s?.v === 1) { const d = L.newSave(); return { ...d, ...s, k: { ...d.k, ...s.k } }; } } catch { /* 開新檔 */ } return L.newSave(); }
// 戰鬥中存檔時，位置記成「還沒打這一場」，重新整理會回到地圖
function save() {
  const s = B && S.run ? { ...S, run: { ...S.run, col: S.run.col - 1, row: S.run.prev ?? 0 } } : S;
  try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* 無痕模式存不了，仍可玩 */ }
}
const syncAudio = () => { audio.voice = !!S.voice; audio.sfx = !!S.sfx; }; syncAudio();

// ── 小零件 ──
const img = (k, cls = '') => `<img class="${cls}" src="assets/art/${k}.webp" alt="" draggable="false">`;
const jp = (t, cls = '') => `<span lang="ja" class="jp ${cls}">${t}</span>`;
const caught = () => KEYS.filter(k => S.k[k].caught);
const btn = (act, label, cls = '', arg = '') => `<button class="btn ${cls}" data-act="${act}" data-arg="${arg}">${label}</button>`;
const SOUND = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15 9c1.6 1.6 1.6 4.4 0 6M17.6 6.5c3 3 3 8 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function strokes(k) {
  let t = .25; const p = STROKES[k].map(d => { const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', d); const len = Math.ceil(el.getTotalLength()) + 2, dur = .35 + len / 130, s = `<path d="${d}" style="--len:${len};--dur:${dur.toFixed(2)}s;--delay:${t.toFixed(2)}s"/>`; t += dur + .18; return s; }).join('');
  return `<svg class="strokes" viewBox="0 0 109 109" role="img" aria-label="${YOKAI[k].kana} 的筆順"><g class="grid"><path d="M54.5 4v101M4 54.5h101"/></g><g class="ghost">${STROKES[k].map(d => `<path d="${d}"/>`).join('')}</g><g class="draw">${p}</g></svg>`;
}
const redraw = el => { const o = $('.strokes', el), n = o.cloneNode(true); o.replaceWith(n); };
function toast(t) { const el = $('#toast'); el.textContent = t; el.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => el.className = '', 2600); }
function show(name, html) { screen = name; app.className = name; app.innerHTML = html; scrollTo(0, 0); }
function open(html, cls = '') { modal.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true">${html}</div>`; modal.className = 'on'; ($('.sheet button.main', modal) || $('.sheet button', modal))?.focus({ preventScroll: true }); }
function close() { modal.className = ''; modal.innerHTML = ''; }

// ── 首頁 ──
function home() {
  B = null; const n = caught().length, fresh = L.newTonight(S), r = S.run;
  show('home', `
    <div class="view"></div>
    <h1><span>百鬼夜歌</span></h1>
    ${img('hero', 'hero')}
    <div class="band">
      <p class="lead">${r ? `第 ${S.nights} 夜還沒走完。` : S.nights === 0 ? '今晚會遇到 5 隻妖怪，學會 5 個假名。' : fresh.length ? `今晚的新假名：${jp(fresh.map(k => YOKAI[k].kana).join('　'))}` : n < 10 ? '假名都見過了，把剩下的妖怪收服吧。' : '試玩版的 10 隻都收服了，隨時可以再走一夜練習。'}</p>
      ${r ? btn('resume', '繼續走夜路', 'main') + btn('abandon', '放棄這一夜', 'small') : btn('start', `啟程・第 ${S.nights + 1} 夜`, 'main')}
      <div class="row">${btn('codex', `百鬼繪卷 ${n}/10`)}${btn('savecode', '存檔碼')}${btn('settings', '說明設定')}</div>
    </div>`);
}
const STORY = ['你是四處流浪的年輕樂師，帶著一把三味線，唱遍每個小鎮。', '某一夜，百鬼夜行經過，妖怪們把你的歌聲一個音一個音地叼走了。', '每隻妖怪名字的第一個音，就是牠叼走的那個假名。唸對它，把聲音拿回來。'];
function story(i = 0) {
  open(`<div class="story"><p>${STORY[i]}</p></div>${btn(i < STORY.length - 1 ? 'story' : 'storyend', i < STORY.length - 1 ? '繼續' : '踏上夜路', 'main', i + 1)}`, 'scroll');
}

// ── 夜路地圖（由右往左走）──
const NX = [81, 68.5, 56, 43.5, 31, 18], NY = { 1: [60], 2: [45, 74], 3: [34, 58, 82] };
const pos = (c, r) => [NX[c], NY[S.run.map[c].length][r]];
function map() {
  const run = S.run; if (!run) return home();
  if (run.pending) return relic(run.pending);
  save(); const can = L.reachable(run); let lines = '', nodes = '';
  run.map.forEach((col, c) => col.forEach((n, r) => {
    const [x, y] = pos(c, r), now = c === run.col && r === run.row, go = c === run.col + 1 && can.includes(r), t = NODES[n.type];
    for (const to of n.to) { const [x2, y2] = pos(c + 1, to); lines += `<path class="${now ? 'on' : ''}" d="M${x},${y} C${(x + x2) / 2},${y} ${(x + x2) / 2},${y2} ${x2},${y2}"/>`; }
    nodes += `<button class="node ${n.type} ${go ? 'go' : ''} ${now ? 'now' : ''} ${c <= run.col ? 'past' : ''}" style="left:${x}%;top:${y}%" ${go ? `data-act="node" data-arg="${r}"` : 'disabled'} aria-label="${t.name}，${t.sub}"><b>${t.name}</b><i>${t.sub}</i></button>`;
  }));
  const [hx, hy] = run.col < 0 ? [92, 70] : pos(run.col, run.row);
  show('map', `${bar(run)}<div class="path"><div class="long"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${nodes}<div class="me" style="left:${hx}%;top:${hy}%">${img('hero')}</div></div></div>
    <p class="hint">${run.col < 0 ? '選一條路，往左走。' : run.col === run.map.length - 2 ? '前面就是首領了。' : '選下一站。'}</p>`);
  const p = $('.path'), go = () => { p.scrollLeft = p.scrollWidth * ((NX[Math.min(5, run.col + 1)] + hx) / 200) - p.clientWidth / 2; }; go(); setTimeout(go, 80);
}
function bar(run) {
  return `<header class="bar"><button class="ico" data-act="home" aria-label="回首頁"><svg viewBox="0 0 24 24"><path d="M14.5 5 8 12l6.5 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <div class="soul" aria-label="魂 ${run.hp}／${run.max}"><span>魂</span>${Array.from({ length: run.max }, (_, i) => `<i class="${i < run.hp ? 'on' : ''}"></i>`).join('')}</div>
    <button class="relics" data-act="relics" aria-label="查看身上的御守">${run.relics.length || run.atk ? run.relics.map(r => `<b>${RELICS[r].name[0]}</b>`).join('') + (run.atk ? `<b>琴${run.atk > 1 ? run.atk : ''}</b>` : '') : '<span>還沒有御守</span>'}</button></header>`;
}
function relics() { const run = S.run; open(`<h2>身上的御守</h2>${run.relics.length || run.atk ? `<ul class="list">${run.relics.map(r => `<li><b>${RELICS[r].name}</b>${RELICS[r].text}</li>`).join('')}${run.atk ? `<li><b>練過琴</b>每次攻擊傷害 +${run.atk}</li>` : ''}</ul>` : '<p>還沒有。在神社或打倒鳥居的強敵可以拿到。</p>'}${btn('close', '關閉', 'main')}`); }
function enter(r) {
  const run = S.run; run.col++; run.row = r; const { type } = run.map[run.col][r]; sfx.tap();
  if (type === 'rest') { run.pending = 'rest'; save(); return rest(); }
  if (type === 'shrine') return offer('shrine');
  B = L.startBattle(S, type, rnd); save(); if (type === 'boss') { battle(); intro('首領　餓者髑髏', () => ask()); } else wave();
}
function offer(from) { S.run.pending = { from, list: L.relicChoices(S.run, rnd) }; save(); relic(S.run.pending); }
function relic(p) {
  if (p === 'rest') return rest();
  show('event', `<div class="view v-shrine"></div><section class="paper"><h2>${p.from === 'shrine' ? '深夜的神社' : '強敵留下的東西'}</h2><p>選一樣帶走，效果到天亮為止。</p><div class="cards">${p.list.map(r => `<button class="omamori" data-act="relic" data-arg="${r}"><b>${RELICS[r].name}</b><span>${RELICS[r].text}</span></button>`).join('')}</div></section>`);
}
function rest() {
  const run = S.run;
  show('event', `<div class="view v-tea"></div><section class="paper"><h2>路邊的茶屋</h2><p>老闆娘端來熱茶，問你要不要彈一段。</p><div class="cards two"><button class="omamori" data-act="rest" data-arg="tea"><b>喝茶休息</b><span>回復 3 點魂（現在 ${run.hp}／${run.max}）</span></button><button class="omamori" data-act="rest" data-arg="tune"><b>調弦練琴</b><span>到天亮前，攻擊傷害 +1</span></button></div></section>`);
}
function done() { const run = S.run; run.pending = null; run.prev = run.row; map(); }

// ── 學新假名 ──
function wave() {
  const e = L.enemy(B);
  if (!S.k[e.key].seen) return teach(e.key);
  battle(); intro(YOKAI[e.key].name, () => ask());
}
function teach(k) {
  const y = YOKAI[k];
  show('teach', `<div class="view"></div><section class="paper lesson"><p class="eyebrow">新的妖怪擋在路上</p>
    <div class="who">${img(k)}<h2 class="tate" lang="ja"><ruby>${y.name}<rt>${y.yomi}</rt></ruby></h2></div>
    <div class="glyph">${strokes(k)}<div><strong class="romaji">${k}</strong><button class="btn hear" data-act="say" data-arg="${k}">${SOUND}聽發音</button><button class="btn small" data-act="sayname" data-arg="${k}">聽名字</button><button class="btn small" data-act="redraw">再寫一次</button></div></div>
    <p class="how">${y.say}</p><p class="memo">${y.memo}</p>
    ${btn('learned', '記住了，開打', 'main', k)}</section>`);
  hearLesson(k);
}
async function hearLesson(k) { await wait(350); if (screen !== 'teach') return; await say(k, true); await wait(250); if (screen === 'teach') say(k); }

// ── 戰鬥 ──
const sceneX = () => { const c = S.run.col; return B?.type === 'boss' ? 6 : [92, 74, 58, 40, 24, 6][c] ?? 50; };
function battle() {
  const e = L.enemy(B), boss = e.boss, y = boss ? null : YOKAI[e.key];
  show('battle', `${bar(S.run)}
    <div class="scene ${boss ? 'is-boss' : ''}" style="--x:${sceneX()}%">
      <div class="foe ${e.elite ? 'elite' : ''}">${img(boss ? 'boss' : e.key)}</div>${img('hero', 'hero')}
      ${boss ? '<div class="plate"><span class="tate" lang="ja">餓者髑髏</span></div>' : `<button class="plate" data-act="sayname" data-arg="${e.key}" aria-label="重聽妖怪名字 ${y.name}"><span class="tate" lang="ja">${y.name}</span>${SOUND}</button>`}
      <div class="foebar"><div class="hp"><i style="width:${e.hp / e.max * 100}%"></i></div><span class="num">${e.hp}</span>${e.cdMax ? `<span class="cd"></span>` : ''}${boss ? '' : '<span class="seal"></span>'}</div>
      <div class="combo"></div><div class="fx"></div>
      ${B.waves.length > 1 ? `<div class="count">第 ${B.i + 1}／${B.waves.length} 隻</div>` : ''}
    </div>
    <div class="ask"></div><div class="team"></div>`);
  paint();
}
function paint() {
  const run = S.run, e = L.enemy(B); if (screen !== 'battle') return;
  $('.foebar .hp i').style.width = e.hp / e.max * 100 + '%'; $('.foebar .num').textContent = e.hp;
  if (e.cdMax) { const c = $('.cd'); c.textContent = `${e.cd} 回合後出手`; c.classList.toggle('soon', e.cd <= 1); }
  if (!e.boss) $('.seal').innerHTML = S.k[e.key].caught ? '已收服' : '封印 ' + Array.from({ length: L.CATCH_AT }, (_, i) => `<i class="${i < S.k[e.key].ok ? 'on' : ''}"></i>`).join('');
  $('.soul').outerHTML = bar(run).match(/<div class="soul"[\s\S]*?<\/div>/)[0];
  $('.combo').innerHTML = [B.combo > 1 ? `${B.combo} 連擊` : '', B.triple ? '金棒 ×3' : '', B.shield ? '毛盾' : '', B.burn ? `狐火 ${B.burn}` : ''].filter(Boolean).map(t => `<span>${t}</span>`).join('');
  $('.team').innerHTML = S.team.length ? S.team.map(k => { const c = run.charge[k] || 0, on = L.canSkill(S, B, k) && !busy; return `<button class="mate ${c >= L.SKILL_COST ? 'ready' : ''}" data-act="skill" data-arg="${k}" ${on ? '' : 'disabled'} aria-label="${YOKAI[k].skill.name}：${YOKAI[k].skill.text}">${img(k)}<span><b>${YOKAI[k].skill.name}</b><small>${YOKAI[k].skill.text}</small><em>${Array.from({ length: L.SKILL_COST }, (_, i) => `<i class="${i < c ? 'on' : ''}"></i>`).join('')}</em></span></button>`; }).join('') : `<p class="empty">同一隻妖怪答對 ${L.CATCH_AT} 次就能收服，牠會在這裡幫你。</p>`;
}
async function intro(text, next) { busy = true; paint(); const fx = $('.fx'); fx.innerHTML = `<div class="title tate" lang="ja">${text}</div>`; await wait(calm ? 500 : 950); if (!B || screen !== 'battle') return; fx.innerHTML = ''; next(); }

function ask() {
  const q = L.nextQuestion(S, B, rnd); typed = ''; busy = false; renderAsk(); paint(); if (q.type === 'listen') say(q.k);
}
function renderAsk() {
  const q = B.q, y = YOKAI[q.k], opt = (o, i) => `<button class="opt ${q.type === 'listen' ? 'kana' : ''}" data-act="answer" data-arg="${o}" ${q.cut.includes(o) ? 'disabled' : ''}><small>${i + 1}</small>${q.type === 'listen' ? jp(YOKAI[o].kana) : o}</button>`;
  $('.ask').innerHTML = q.type === 'listen'
    ? `<div class="q"><button class="ofuda sound" data-act="say" data-arg="${q.k}" aria-label="再聽一次">${SOUND}</button><div><p>聽聲音，選假名</p><button class="link" data-act="cant">聽不到，改看拼音</button></div></div><div class="opts">${q.options.map(opt).join('')}</div>`
    : q.type === 'read'
      ? `<div class="q"><div class="ofuda">${jp(y.kana)}</div><div><p>這個怎麼唸？</p></div></div><div class="opts">${q.options.map(opt).join('')}</div>`
      : `<div class="q"><div class="ofuda">${jp(y.kana)}</div><div><p>不給選項了，拼出來</p><div class="typed"><b></b></div></div></div><div class="keys">${['k', 's', 't', 'n', '⌫'].map(c => `<button data-act="key" data-arg="${c}" ${c === '⌫' ? 'aria-label="刪除"' : ''}>${c}</button>`).join('')}${['a', 'i', 'u', 'e', 'o'].map(c => `<button class="v" data-act="key" data-arg="${c}">${c}</button>`).join('')}</div>`;
}
function key(c) { if (busy || B?.q?.type !== 'spell') return; if (c === '⌫') typed = typed.slice(0, -1); else if (typed.length < 3) typed += c; $('.typed b').textContent = typed; if (/[aiueo]$/.test(typed)) resolve(typed); }

const pop = (cls, t) => { const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = t; $('.fx')?.append(d); setTimeout(() => d.remove(), 1000); };
const anim = (q, c) => { const el = $(q); if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
async function play(ev) {
  for (const e of ev) {
    if (e.t === 'hit') { anim('.foe', 'hit'); if (e.kind === 'attack') { anim('.scene .hero', 'strum'); sfx.hit(B.combo); $('.fx').insertAdjacentHTML('beforeend', '<div class="slash"></div>'); const s = $('.fx .slash:last-child'); setTimeout(() => s.remove(), 450); } pop('dmg' + (e.kind === 'burn' ? ' fire' : ''), e.dmg); if (e.kind !== 'attack') await wait(260); }
    if (e.t === 'hurt') { if (e.why === 'cd') { await wait(420); pop('note', '對手出手了'); } anim('.scene', 'shake'); anim('.foe', 'lunge'); sfx.hurt(); pop('ouch', '−1 魂'); }
    if (e.t === 'block') { pop('note', '毛盾擋下了'); await wait(260); }
    if (e.t === 'bell') pop('note', '風鈴護住了連擊');
    if (e.t === 'skill') { sfx.skill(); pop('note', YOKAI[e.k].skill.name); }
  }
}
async function resolve(val) {
  if (busy || !B?.q) return; busy = true; const b = B, q = b.q, r = L.answer(S, b, val), y = YOKAI[q.k]; if (!r.lost) save();
  app.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (o.dataset.arg === q.k) o.classList.add('right'); else if (o.dataset.arg === val) o.classList.add('wrong'); });
  if (!r.ok) sfx.miss();
  const voiced = wait(r.ok ? 140 : 380).then(() => say(q.k)), acted = play(r.ev); paint(); await acted;
  if (B !== b || screen !== 'battle') return;
  if (r.ok) { if (q.type === 'listen') $('.ofuda').outerHTML = `<div class="ofuda">${jp(y.kana)}</div>`; await Promise.all([Promise.race([voiced, wait(900)]), wait(720)]); if (B === b && screen === 'battle') after(r); return; }
  const guess = KEYS.includes(val) ? val : null;
  $('.ask').innerHTML = `<div class="fix"><div class="q"><div class="ofuda">${jp(y.kana)}</div><div><p class="ans">${jp(y.kana)} 唸 <strong>${q.k}</strong></p>${guess ? `<p class="diff">你選的 ${jp(YOKAI[guess].kana)} 是 ${guess}</p>` : ''}</div><button class="ico say" data-act="say" data-arg="${q.k}" aria-label="聽 ${q.k} 的發音">${SOUND}</button></div><p class="memo">${y.memo}</p>${btn('next', '記住了，繼續', 'main')}</div>`;
  pendingNext = () => after(r);
}
let pendingNext = null;
async function after(r) {
  if (r.lost) return finish(false);
  if (r.down) {
    busy = true; $('.foe')?.classList.add('down'); sfx.skill(); await wait(calm ? 200 : 650); if (!B) return;
    if (!r.won) { B.i++; return wave(); }
    return won();
  }
  ask();
}
async function skill(k) {
  if (busy) return; const r = L.useSkill(S, B, k, rnd); if (!r) return; const b = B;
  if (k === 'e') app.querySelectorAll('.opt').forEach(o => { if (B.q.cut.includes(o.dataset.arg)) o.disabled = true; });
  if (r.down) busy = true; paint(); await play(r.ev); if (B === b && r.down) after(r);
}
function won() {
  const type = B.type, w = L.winBattle(S, B); B = null; if (type === 'boss') return finish(true, w.got);
  S.run.prev = S.run.row; if (w.relic) S.run.pending = { from: 'elite', list: L.relicChoices(S.run, rnd) }; save();
  if (w.got.length) return sealed(w.got, map); if (w.healed) toast('清酒：回復 1 點魂'); map();
}
let sealNext;
function sealed(list, next) {
  const [k, ...restK] = list, y = YOKAI[k]; sealNext = () => restK.length ? sealed(restK, next) : next(); sfx.seal();
  show('sealed', `<div class="view"></div><section class="paper"><p class="eyebrow">收進百鬼繪卷</p><div class="catch">${img(k)}<span class="stamp">封</span></div><h2 lang="ja"><ruby>${y.name}<rt>${y.yomi}</rt></ruby></h2>${btn('sayname', SOUND + '聽名字', 'small', k)}<p>你拿回了 ${jp(y.kana, 'big')} <strong>${k}</strong></p>
    <p class="skillbox"><b>${y.skill.name}</b>${y.skill.text}${S.team.includes(k) ? '<br>牠加入了同行的隊伍。' : '<br>隊伍已滿，可以在百鬼繪卷裡換人。'}</p>${btn('sealnext', '繼續', 'main')}</section>`); setTimeout(() => screen === 'sealed' && say(k, true), 700);
}
function finish(win, got = []) {
  const run = S.run, all = run.ok + run.miss; if (win) S.wins++; S.run = null; B = null; busy = false; save();
  const end = () => { win ? sfx.win() : sfx.lose(); const hard = KEYS.filter(k => S.k[k].seen && S.k[k].streak < 2).slice(0, 5);
    show('end ' + (win ? 'dawn' : 'dark'), `<div class="view"></div><section class="paper"><p class="eyebrow">第 ${S.nights} 夜</p><h2>${win ? '天亮了' : '夜還很長'}</h2><p>${win ? '百鬼散去，你又找回了幾個音。' : '你倒在路邊。學會的假名和收服的妖怪都還在，明晚再來。'}</p>
      <dl><div><dt>答對</dt><dd>${run.ok}／${all} 題</dd></div><div><dt>新學會</dt><dd>${run.learned.length ? jp(run.learned.map(k => YOKAI[k].kana).join(' ')) : '沒有'}</dd></div><div><dt>收服</dt><dd>${run.caught.length} 隻</dd></div></dl>
      ${hard.length ? `<p class="weak">還不太熟，點一下複習：</p><div class="chips">${hard.map(k => `<button data-act="detail" data-arg="${k}">${jp(YOKAI[k].kana)}</button>`).join('')}</div>` : ''}${btn('home', '回首頁', 'main')}</section>`); };
  got.length ? sealed(got, end) : end();
}

// ── 百鬼繪卷 ──
function codex() {
  const bonus = L.rowBonus(S.team);
  show('codex', `<header class="bar"><button class="ico" data-act="home" aria-label="回首頁"><svg viewBox="0 0 24 24"><path d="M14.5 5 8 12l6.5 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>百鬼繪卷</h2><span class="tally">${caught().length}／10</span></header>
    <section class="party"><h3>同行的夥伴</h3><div>${Array.from({ length: L.TEAM_MAX }, (_, i) => { const k = S.team[i]; return k ? `<button data-act="detail" data-arg="${k}">${img(k)}<span>${YOKAI[k].skill.name}</span></button>` : '<i>空位</i>'; }).join('')}</div>
      <p>${bonus.hp || bonus.atk ? `同行加成：${[bonus.hp && `あ行湊齊，魂上限 +${bonus.hp}`, bonus.atk && `か行湊齊，攻擊 +${bonus.atk}`].filter(Boolean).join('，')}` : '兩隻以上同一行會有加成：あ行加魂，か行加攻擊。'}</p></section>
    <section class="table">${ROWS.map(r => `<div class="col"><h3 lang="ja">${r.name}</h3>${r.keys.map(k => { const s = S.k[k]; return `<button class="yk ${s.caught ? '' : s.seen ? 'met' : 'none'}" data-act="${s.seen ? 'detail' : 'unknown'}" data-arg="${k}">${img(k)}<span><b lang="ja" class="jp">${s.seen ? YOKAI[k].kana : '？'}</b><small>${s.caught ? YOKAI[k].name : s.seen ? `再答對 ${Math.max(0, L.CATCH_AT - s.ok) || 1} 次` : '還沒遇到'}</small></span></button>`; }).join('')}</div>`).join('')}</section>`);
}
function detail(k) {
  const y = YOKAI[k], s = S.k[k], inTeam = S.team.includes(k), all = s.ok + s.miss;
  open(`<div class="lesson"><div class="who">${img(k)}<h2 class="tate" lang="ja"><ruby>${y.name}<rt>${y.yomi}</rt></ruby></h2></div>
    <div class="glyph">${strokes(k)}<div><strong class="romaji">${k}</strong><button class="btn hear" data-act="say" data-arg="${k}">${SOUND}聽 ${jp(y.kana)}</button><button class="btn small" data-act="sayname" data-arg="${k}">聽名字</button><button class="btn small" data-act="redraw">再寫一次</button></div></div>
    <p class="how">${y.say}</p><p class="memo">${y.memo}</p><p><b>${y.zh}。</b>${y.desc}</p><p class="skillbox"><b>${y.skill.name}</b>${y.skill.text}</p><p class="stat">答對 ${s.ok}／${all} 題，目前連對 ${s.streak} 題</p></div>
    <div class="row">${s.caught && screen === 'codex' ? btn('team', inTeam ? '離開隊伍' : '加入隊伍', '', k) : ''}${btn('close', '關閉', 'main')}</div>`, 'tall');
  say(k);
}
function team(k) {
  if (S.run) return toast('夜路走到一半不能換人，天亮再換。');
  if (S.team.includes(k)) S.team = S.team.filter(x => x !== k); else if (S.team.length >= L.TEAM_MAX) return toast('隊伍已經 3 隻了，先請一隻離開。'); else S.team.push(k);
  save(); sfx.tap(); close(); const y = scrollY; codex(); scrollTo(0, y);
}

// ── 存檔碼、設定 ──
function savecode() {
  open(`<h2>存檔碼</h2><p>進度存在這台裝置的瀏覽器裡。要換手機或電腦，或怕清除瀏覽資料時不見，就把這串複製起來。</p><textarea id="code" readonly rows="4" aria-label="你的存檔碼">${L.encode(S)}</textarea>${btn('copy', '複製存檔碼', 'main')}
    <h3>讀取存檔碼</h3><textarea id="paste" rows="3" placeholder="把存檔碼貼在這裡" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="貼上存檔碼"></textarea><div class="row">${btn('import', '讀取')}${btn('close', '關閉')}</div>`);
}
async function copy() { const t = $('#code'); try { await navigator.clipboard.writeText(t.value); } catch { t.focus(); t.select(); t.setSelectionRange(0, 9999); if (!document.execCommand('copy')) return toast('請長按上面的文字自己複製。'); } toast('已複製，貼到記事本或傳給自己。'); }
function importCode() {
  const d = L.decode($('#paste').value); if (!d) return toast('這串讀不出來，請確認有整串複製到。');
  open(`<h2>要換成這份進度嗎？</h2><p>存檔碼：走過 ${d.nights} 夜，收服 ${KEYS.filter(k => d.k[k].caught).length} 隻。</p><p>這台裝置目前：走過 ${S.nights} 夜，收服 ${caught().length} 隻。讀取後會被蓋掉。</p><div class="row">${btn('close', '取消')}${btn('importyes', '讀取', 'main')}</div>`); importCode.d = d;
}
function settings() {
  const sw = (k, t) => `<button class="switch" data-act="toggle" data-arg="${k}" role="switch" aria-checked="${!!S[k]}"><span>${t}</span><i></i></button>`;
  open(`<h2>怎麼玩</h2><ul class="list"><li><b>答對</b>攻擊妖怪，連對越多打得越痛。</li><li><b>答錯</b>少 1 點魂，那個假名很快會再出現。</li><li><b>收服</b>同一個假名累積答對 3 次，打贏後就會收服。</li><li><b>夥伴</b>每答對 4 題可以用一次技能，點下方的妖怪。</li><li><b>鍵盤</b>1～4 選答案，空白鍵重聽，Enter 繼續。</li></ul>
    <h3>聲音</h3>${sw('voice', '假名發音')}${sw('sfx', '三味線與音效')}${btn('say', '試聽 あ', 'small', 'a')}
    <h3>製作</h3><p class="credit">筆順：KanjiVG（Ulrich Apel，CC BY-SA 3.0）。假名發音：Fukujinzuke（Lingua Libre／Wikimedia Commons，CC BY 4.0，已剪去空白並調整音量）。部分妖怪名字：Open JTalk，HTS Voice “Mei”（名古屋工業大學，CC BY 3.0）。字型：Yuji Boku、Klee One、霞鶩文楷 TC（SIL OFL）。</p><div class="row">${btn('wipe', '清除進度', 'small')}${btn('close', '關閉', 'main')}</div>`);
}

// ── 操作 ──
const ACT = {
  start: () => { if (!S.intro) return story(); L.startRun(S, rnd); map(); }, story: i => story(+i), storyend: () => { S.intro = 1; close(); L.startRun(S, rnd); map(); },
  resume: () => map(), abandon: () => open(`<h2>放棄這一夜？</h2><p>學會的假名和收服的妖怪都會留下，只是要重新出發。</p><div class="row">${btn('abandonyes', '放棄')}${btn('close', '再想想', 'main')}</div>`), abandonyes: () => { S.run = null; save(); close(); home(); },
  home: () => { if (B) return open(`<h2>要離開戰鬥嗎？</h2><p>這場戰鬥會重來，已經答過的題目會算進熟練度。</p><div class="row">${btn('leave', '離開')}${btn('close', '繼續打', 'main')}</div>`); close(); home(); },
  leave: () => { const run = S.run; run.col--; run.row = run.prev ?? 0; B = null; busy = false; save(); close(); home(); },
  codex, savecode, settings, relics, close, copy, detail, team, skill, key, import: importCode,
  importyes: () => { S = { ...importCode.d, voice: S.voice, sfx: S.sfx }; save(); close(); home(); toast('讀取完成。'); },
  wipe: () => open(`<h2>清除所有進度？</h2><p>假名、妖怪和夜數都會歸零，沒辦法復原。建議先複製存檔碼。</p><div class="row">${btn('wipeyes', '清除')}${btn('close', '取消', 'main')}</div>`), wipeyes: () => { S = L.newSave(); syncAudio(); save(); close(); home(); },
  toggle: k => { S[k] = S[k] ? 0 : 1; syncAudio(); save(); $(`.switch[data-arg=${k}]`, modal).setAttribute('aria-checked', !!S[k]); },
  node: r => enter(+r), relic: r => { L.takeRelic(S.run, r); sfx.seal(); done(); }, rest: h => { L.rest(S.run, h); sfx.skill(); done(); },
  say: k => { if (!audio.voice) return toast('發音目前是關閉的，可以在說明設定裡打開。'); say(k); }, sayname: k => { if (!audio.voice) return toast('發音目前是關閉的，可以在說明設定裡打開。'); say(k, true); }, redraw: (_, el) => redraw(el.closest('.glyph')),
  learned: k => { L.learn(S, k); save(); battle(); intro(YOKAI[k].name, () => ask()); }, answer: v => resolve(v), next: () => { const f = pendingNext; pendingNext = null; f?.(); }, sealnext: () => sealNext(),
  cant: () => { if (busy) return; $('.ofuda').outerHTML = `<div class="ofuda latin">${B.q.k}</div>`; $('.ask .q div:last-child').innerHTML = '<p>這是哪個假名？</p>'; }, unknown: () => toast('還沒遇到牠。每一夜最多會出現 5 隻新妖怪。'),
};
document.addEventListener('pointerdown', unlock, { passive: true }); document.addEventListener('touchend', unlock, { passive: true });
document.addEventListener('click', e => { unlock(); if (e.target === modal && !$('.scroll', modal)) return close(); const el = e.target.closest('[data-act]'); if (el && !el.disabled) ACT[el.dataset.act](el.dataset.arg, el); });
document.addEventListener('keydown', e => {
  unlock(); if (e.target.matches('textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (modal.className) { if (e.key === 'Escape' && !$('.scroll', modal)) close(); return; }
  const main = $('.btn.main', app);
  if (screen === 'battle' && B?.q && !busy) {
    if (/^[1-4]$/.test(e.key) && B.q.options) { const o = app.querySelectorAll('.opt')[e.key - 1]; if (o && !o.disabled) o.click(); return; }
    if (B.q.type === 'spell' && /^[a-z]$/i.test(e.key)) return key(e.key.toLowerCase()); if (B.q.type === 'spell' && e.key === 'Backspace') return key('⌫');
    if (e.key === ' ' && B.q.type === 'listen') { e.preventDefault(); return say(B.q.k); }
  }
  if ((e.key === 'Enter' || e.key === ' ') && main && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); main.click(); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && B && !busy) paint(); });
home();
