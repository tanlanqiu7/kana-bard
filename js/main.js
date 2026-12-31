import { ROWS, KEYS, ALL, ALL_ROWS, KATA_ROWS, YOKAI, WORDS, PARTS, SONGS, rom, hira, baseOf, isKata, isWord, isYoon, beats, romaji, RARE, RELICS, NODES, MOVES, EVENTS } from './data.js';
import { SKILLS, BONUS, skillText } from './skills.js';
import { STORY } from './story.js';
import { LORE } from './lore.js';
import { STROKES as HIRA_STROKES } from './strokes.js';
import { KATA_STROKES } from './strokes-kata.js';
import { EVOLVE, evolveText } from './evolve.js';
import * as L from './logic.js';
import * as N from './night.js';
import { audio, unlock, say, sayWord, sfx, preload } from './audio.js';

const STROKES = { ...HIRA_STROKES, ...KATA_STROKES };
const $ = (q, el = document) => el.querySelector(q), app = $('#app'), modal = $('#modal'), rnd = Math.random;
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORE = 'kana-bard-2', OLD = 'kana-bard'; // 試玩版的存檔留著不動，當備份

// ── 存檔 ──
let S = load(), B = null, busy = false, screen = 'home', typed = '';
function load() {
  const read = n => { try { return JSON.parse(localStorage.getItem(n)); } catch { return null; } };
  const s = read(STORE), old = !s && read(OLD), d = s?.v === 2 ? L.normalize(s) : old?.v === 1 ? L.migrate(old) : L.newSave(); L.detune(d); return d;
}
// 冒險戰鬥中存檔時，位置記成「還沒打這一場」，重新整理會回到地圖
function save() {
  const s = B && B.run === S.run ? { ...S, run: { ...S.run, col: S.run.col - 1, row: S.run.prev ?? 0, ...B.before } } : S;
  try { localStorage.setItem(STORE, JSON.stringify(s)); } catch { /* 無痕模式存不了，仍可玩 */ }
}
const syncAudio = () => { audio.voice = !!S.voice; audio.sfx = !!S.sfx; }; syncAudio();

// ── 小零件 ──
const img = (k, cls = '') => `<img class="${cls}" src="assets/art/${k}.webp" alt="" draggable="false">`;
// 妖怪現在的樣子：進化過就用進化後的圖。片假名還沒打贏首領前，先用原本的樣子
const pic = k => k === 'xbar' ? k : L.evolved(S, hira(k)) ? 'x' + hira(k) : hira(k), yimg = (k, cls) => img(pic(k), cls);
const chapName = i => ALL_ROWS[i].kata ? `片假名・第${NUM[i - ROWS.length + 1]}章` : `第${NUM[i + 1]}章`;
const jp = (t, cls = '') => `<span lang="ja" class="jp ${[...t].length === 2 ? 'duo' : ''} ${cls}">${t}</span>`;
const caught = () => L.caughtKeys(S), team3 = () => S.team.length ? S.team.map(k => yimg(k)).join('') : '';
const BACK = `<svg viewBox="0 0 24 24"><path d="M14.5 5 8 12l6.5 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const NUM = Array.from({ length: 30 }, (_, n) => (n > 19 ? '二' : '') + (n > 9 ? '十' : '') + ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'][n % 10]), back = (to, label) => `<button class="ico" data-act="${to}" aria-label="${label}">${BACK}</button>`;
const lvTag = r => `<span class="lv lv${r.lv}">${L.LEVELS[r.lv]}</span>${r.off ? '<span class="lv off">走音</span>' : L.isWeak(r) ? '<span class="lv weakly">弱點</span>' : ''}`;
const skillOf = k => ({ name: SKILLS[k].name, text: skillText(k, L.power(S.k[k]) || 2) });
const btn = (act, label, cls = '', arg = '') => `<button class="btn ${cls}" data-act="${act}" data-arg="${arg}">${label}</button>`;
const SOUND = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15 9c1.6 1.6 1.6 4.4 0 6M17.6 6.5c3 3 3 8 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function strokes(k) {
  const y = YOKAI[k], two = isYoon(k), list = two ? [...STROKES[y.head].map(d => [d, 0]), ...STROKES['s_' + y.ride].map(d => [d, 78])] : STROKES[k].map(d => [d, 0]), at = x => x ? ` transform="translate(${x})"` : '';
  let t = .25; const p = list.map(([d, x]) => { const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', d); const len = Math.ceil(el.getTotalLength()) + 2, dur = .35 + len / 130, s = `<path d="${d}"${at(x)} style="--len:${len};--dur:${dur.toFixed(2)}s;--delay:${t.toFixed(2)}s"/>`; t += dur + .18; return s; }).join('');
  return `<svg class="strokes" viewBox="0 0 ${two ? 187 : 109} 109" role="img" aria-label="${YOKAI[k].kana} 的筆順"><g class="grid"><path d="${two ? 'M93.5 4v101M4 54.5h179' : 'M54.5 4v101M4 54.5h101'}"/></g><g class="ghost">${list.map(([d, x]) => `<path d="${d}"${at(x)}/>`).join('')}</g><g class="draw">${p}</g></svg>`;
}
// 筆順、發音與例字。促音和長音沒有單音，改列單字
const sample = (w, zh) => { zh ??= WORDS.find(t => t.w === w).zh; return `<button data-act="word" data-arg="${w}" aria-label="聽 ${w}">${SOUND}<b lang="ja" class="jp">${w}</b><small>${romaji(w)}・${beats(w).length} 拍</small><small>${zh}</small></button>`; };
function glyph(k, label) {
  if (isWord(k)) return `<div class="words">${[YOKAI[k].ex, ...L.wordsFor(S, k).map(x => x.w).filter(w => w !== YOKAI[k].ex)].slice(0, 4).map(w => sample(w)).join('')}</div>`;
  const y = YOKAI[k], w = isYoon(k) && WORDS.find(x => PARTS[x.w].includes(k)), ex = y.eg ? sample(y.eg, y.mean) : w && sample(w.w), twin = isKata(k) ? `<p class="twin">${jp(YOKAI[hira(k)].kana)}<i>→</i>${jp(y.kana)}</p>` : '';
  return `<div class="glyph ${isYoon(k) ? 'wide' : ''}">${strokes(k)}<div>${twin}<strong class="romaji">${rom(k)}</strong><button class="btn hear" data-act="say" data-arg="${k}">${SOUND}${label}</button><button class="btn small" data-act="sayname" data-arg="${k}">聽名字</button><button class="btn small" data-act="redraw">再寫一次</button></div></div>${ex ? `<div class="words one">${ex}</div>` : ''}`;
}
const redraw = el => { const o = $('.strokes', el), n = o.cloneNode(true); o.replaceWith(n); };
function toast(t) { const el = $('#toast'); el.textContent = t; el.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => el.className = '', 2600); }
function show(name, html) { screen = name; app.className = name; app.innerHTML = html; scrollTo(0, 0); }
function open(html, cls = '') { modal.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true">${html}</div>`; modal.className = 'on'; ($('.sheet button.main', modal) || $('.sheet button', modal))?.focus({ preventScroll: true }); }
// 暫停：視窗開著時倒數會停，樣式表同時把題目藏起來
const canPause = () => screen === 'battle' && B && !modal.className;
function pause() { if (canPause()) open(`<h2>暫停中</h2><p>時間停住了，題目先收起來。</p>${btn('resume', '繼續', 'main')}`, 'paused'); }
function resume() { close(); if (B?.q && !busy && screen === 'battle') hear(); }
function close() { modal.className = ''; modal.innerHTML = ''; }

// ── 首頁 ──
function home() {
  B = null; L.detune(S); const r = S.run, i = L.nextChapter(S), row = ROWS[i], off = L.offKeys(S).length, can = L.canAdventure(S);
  preload(L.seenKeys(S));
  const grow = KATA_ROWS.find(r => L.chapterOpen(S, ALL_ROWS.indexOf(r)) && !L.chapterDone(S, r)), song = SONGS.find(g => L.songOpen(S, g) && !L.songDone(S, g)); // 可以進化的那一行
  const main = (grow || song) && (!row || shelf === 'kata') ? grow ? `${ROWS.find(r => r.id === grow.kata)?.name || 'ー 和濁點'}可以進化了` : '歌名首領在等你' : row ? `第${NUM[i + 1]}章　${STORY[row.id].title}` : ROWS.length < 10 ? '新的章節還在路上' : '平假名都學完了，再練熟就能進化';
  const adv = !can ? '先在繪卷學會 5 個假名' : r ? `第${NUM[r.d]}重走到一半，繼續` : off ? `有 ${off} 個假名走音了` : `已開到第${NUM[S.tier]}重`;
  show('home', `
    <div class="view"></div>
    <h1><span>百鬼夜歌</span></h1>
    ${img('hero', 'hero')}
    <div class="band">
      <div class="modes"><button class="mode main" data-act="scroll"><b>繪卷</b><span>主線・學新的</span><small>${main}${row && shelf !== 'kata' && grow ? '<br>有妖怪可以進化了' : ''}</small></button>
      <button class="mode night" data-act="gate" ${can ? '' : 'disabled'}><b>百鬼夜行</b><span>冒險・練舊的</span><small>${adv}</small></button></div>
      <div class="row">${btn('codex', `圖鑑 ${caught().length}/${KEYS.length}`)}${btn('savecode', '存檔碼')}${btn('settings', '說明設定')}</div>
    </div>`);
}
const PROLOGUE = ['你是四處流浪的年輕樂師，帶著一把三味線，唱遍每個小鎮。', '某一夜，百鬼夜行經過，妖怪們把你的歌聲一個音一個音地叼走了。', '每隻妖怪名字的第一個音，就是牠叼走的那個假名。唸對它，把聲音拿回來。'];
let tale;
// 一頁一頁的劇情，看完接著做 next
function story(lines, last, next, i = 0) {
  tale = () => i < lines.length - 1 ? story(lines, last, next, i + 1) : (close(), next());
  open(`<div class="story"><p>${lines[i]}</p></div>${btn('tale', i < lines.length - 1 ? '繼續' : last, 'main')}`, 'scroll');
}

// ── 主線：繪卷 ──
let shelf = L.nextChapter(S) < 0 ? 'kata' : 'hira'; // 繪卷現在翻到哪一頁
const STAGE = { learn: '遇見', drill: '小戰鬥', boss: '首領' };
function chapters() {
  if (!S.intro) return story(PROLOGUE, '踏上夜路', () => { S.intro = 1; save(); chapters(); });
  const kata = shelf === 'kata', list = kata ? KATA_ROWS : ROWS, now = kata ? KATA_ROWS.findIndex(r => L.chapterOpen(S, ALL_ROWS.indexOf(r)) && !L.chapterDone(S, r)) : L.nextChapter(S);
  const what = (row, x) => x.keys ? row.sets && YOKAI[x.keys[0]].kin ? `${jp(x.keys.map(k => YOKAI[k].kana).join('・'))}行` : jp(x.keys.map(k => YOKAI[k].kana).join('')) : x.type === 'boss' ? `<span lang="ja">${S.k[L.bossKey(row)].seen ? L.bossOf(row).name : '？'}</span>` : row.keys.length > 1 ? '整行混著考' : '用單字練';
  const wait = row => { if (row.sets) return '前十章片假名和平假名的濁音、半濁音都走完，就會打開。'; const left = L.kataLeft(S, row); return `${left.map(k => S.k[k].seen ? jp(YOKAI[k].kana) : '？').join('、')} 練到「熟悉」就能進化。${left.some(k => S.k[k].seen) ? '去百鬼夜行練。' : ''}`; };
  show('chapters', `<header class="bar">${back('home', '回首頁')}<h2>繪卷</h2><button class="link" data-act="codex">圖鑑</button></header><div class="tabs" role="group" aria-label="選擇要學的字"><button data-act="shelf" data-arg="hira" aria-pressed="${!kata}">平假名</button><button data-act="shelf" data-arg="kata" aria-pressed="${kata}">片假名・進化</button></div><div class="chaps">${kata ? '<p class="how">同一個音，換一種寫法。一行的妖怪都練到「熟悉」，那一行就能進化。</p>' : ''}${list.map((row, j) => {
    const i = ALL_ROWS.indexOf(row), open = L.chapterOpen(S, i), n = L.cleared(S, row), st = L.stages(row), done = n >= st.length, keys = row.sets ? ['xbar', ...row.sets.slice(1).flat()] : row.keys;
    return `<section class="chap ${done ? 'done' : open ? 'cur' : 'shut'}" ${j === now ? 'id="now"' : ''}><h3><small>${kata ? `${row.name}　` : ''}第${NUM[j + 1]}章</small>${open ? STORY[row.id].title : '還沒走到'}</h3>
      <div class="syl">${keys.map(k => `<span class="${S.k[k].seen ? 'lv' + S.k[k].lv : ''}">${jp(S.k[k].seen || open ? YOKAI[k].kana : '？')}</span>`).join('')}</div>${kata && !open ? `<p class="need">${wait(row)}</p>` : ''}
      ${open ? `<div class="stages">${st.map((x, m) => `<button class="stage ${m < n ? 'past' : m === n ? 'go' : ''}" ${m <= n ? `data-act="stage" data-arg="${i}.${m}"` : 'disabled'}><b>${STAGE[x.type]}</b><small>${what(row, x)}</small></button>`).join('')}</div>` : ''}</section>`;
  }).join('')}${kata ? `<section class="songs"><h3>歌名首領</h3><p>要用片假名把歌名從頭唱到尾，牠才會倒下。</p>${SONGS.map(g => { const open = L.songOpen(S, g), won = L.songDone(S, g), from = ALL_ROWS.findIndex(r => r.id === g.after); return `<button class="song ${won ? 'past' : ''}" data-act="song" data-arg="${g.id}" ${open ? '' : 'disabled'}>${img(g.art)}<span><b>${won ? jp(g.song) : open ? g.name : '？'}</b><small>${won ? `唱出來了・${g.name}` : open ? `歌名有 ${g.keys.length} 個字` : L.chapterDone(S, ALL_ROWS[from]) ? `還差 ${jp(g.keys.filter(k => !S.k[k].seen).map(k => YOKAI[k].kana).join('、'))} 沒學` : `走完片假名第${NUM[from - ROWS.length + 1]}章就會出現`}</small></span></button>`; }).join('')}</section>` : ''}</div>`);
  $('#now')?.scrollIntoView({ block: 'center' });
}
function stage(arg) {
  const [ch, st] = arg.split('.').map(Number), row = ALL_ROWS[ch], go = () => {
    const run = L.startStage(S, ch, st), type = L.stages(row)[st].type; B = L.startBattle(S, run, type, rnd); preload(row.keys);
    if (type === 'boss') { battle(); intro('章末首領　' + L.bossOf(row).name, () => ask()); } else wave();
  };
  if (st === 0 && L.cleared(S, row) === 0) return story(STORY[row.id].in, '走吧', go); go();
}
// 歌名首領
function song(id, retry) {
  const g = SONGS.find(x => x.id === id), go = () => { const run = L.startSong(S, id); run.again = L.songDone(S, g); B = L.startBattle(S, run, 'boss', rnd); preload(g.keys); battle(); intro('歌名首領　' + g.name, () => ask()); };
  L.songDone(S, g) || retry === true ? go() : story(g.in, '唱給牠聽', go);
}
function songEnd(win, run) {
  const g = L.songOf(run), first = win && !run.again; B = null; busy = false; save();
  const end = () => { win ? sfx.win() : sfx.lose(); show('end ' + (win ? 'dawn' : 'dark'), `<div class="view"></div><section class="paper"><p class="eyebrow">歌名首領　${g.name}</p><h2>${win ? jp(g.song) : '差一點'}</h2><p>${win ? `你用片假名唱出了整個歌名：${jp(g.keys.map(k => YOKAI[k].kana).join('・'))}` : '學過的字都還在，再唱一次就好。'}</p>${score(run)}${win ? btn('scroll', '回繪卷', 'main') : btn('resong', '再唱一次', 'main', g.id) + btn('scroll', '回繪卷')}</section>`); };
  first ? story([g.out], '記在心裡', end) : end();
}
function stageEnd(win, run, got) {
  if (run.song) return songEnd(win, run); const row = ALL_ROWS[run.ch], kata = !!row.kata, r = win ? L.winStage(S, run) : null, more = win && run.stage + 1 < L.stages(row).length; B = null; busy = false; save();
  const end = () => { win ? sfx.win() : sfx.lose();
    show('end ' + (win ? 'dawn' : 'dark'), `<div class="view"></div><section class="paper"><p class="eyebrow">${chapName(run.ch)}　${STORY[row.id].title}</p><h2>${!win ? '差一點' : more ? '過關了' : '這一章走完了'}</h2>
      <p>${!win ? '學過的假名都還在，這一關重打就好。' : more ? '前面還有路。' : `${jp((row.sets ? row.sets.flat() : row.keys).map(k => YOKAI[k].kana).join(' '))} 都會在百鬼夜行裡出現。去練到「熟悉」，${kata ? row.sets ? '歌名就難不倒你了' : '進化特性就會生效' : '牠們的技能就會解鎖'}。`}</p>${score(run)}
      ${win ? more ? btn('stage', '下一關', 'main', `${run.ch}.${run.stage + 1}`) : btn('gate', '去百鬼夜行練習', 'main') : btn('stage', '再打一次', 'main', `${run.ch}.${run.stage}`)}${btn('scroll', '回繪卷')}</section>`); };
  const told = () => r?.chapter ? story([STORY[row.id].out], '記在心裡', end) : end();
  got.length ? sealed(got, told) : told();
}
const score = run => `<dl><div><dt>答對</dt><dd>${run.ok}／${run.ok + run.miss} 題</dd></div><div><dt>新學會</dt><dd>${run.learned.length ? jp(run.learned.map(k => YOKAI[k].kana).join(' ')) : '沒有'}</dd></div><div><dt>收服</dt><dd>${run.caught.length} 隻</dd></div></dl>`;

// ── 冒險：出發前 ──
let tier = 0;
function gate() {
  if (S.run) return map(); L.detune(S); tier = tier && tier <= S.tier ? tier : S.tier;
  const seen = L.seenKeys(S), off = L.offKeys(S), weak = seen.filter(k => !S.k[k].off && L.isWeak(S.k[k])), chip = k => `<button data-act="detail" data-arg="${k}">${jp(YOKAI[k].kana)}</button>`;
  show('gate', `<div class="view v-gate"></div><section class="paper"><div class="head">${back('home', '回首頁')}<h2>百鬼夜行</h2></div>
    <p>路線、對手和御守每次都不一樣，只會出你學過的 ${seen.length} 個假名。</p>
    <div class="tiers" role="group" aria-label="選難度">${Array.from({ length: S.tier }, (_, i) => `<button data-act="tier" data-arg="${i + 1}" aria-pressed="${tier === i + 1}">${NUM[i + 1]}</button>`).join('')}<span>重</span></div>
    <p class="skillbox"><b>每題 ${L.baseLimit(tier)} 秒</b>${tier === 1 ? '時間到算答錯。看結果、選路線時會暫停。' : tier < 4 ? '對手更耐打，會襲擊和催促。' : tier < 7 ? '對手更耐打，還會吸走技能，連唸變成 3 個字。' : '對手出招更快，襲擊一次扣 2 點魂。'}</p>
    ${off.length ? `<div><p class="weak">走音了，答對 2 次就恢復：</p><div class="chips">${off.slice(0, 12).map(chip).join('')}</div></div>` : ''}${weak.length ? `<div><p class="weak">弱點，會比較常出現：</p><div class="chips">${weak.slice(0, 6).map(chip).join('')}</div></div>` : ''}
    <div class="going">${team3()}${btn('codex', '換夥伴', 'small')}</div>
    ${btn('depart', `出發・第${NUM[tier]}重`, 'main')}</section>`);
}

// ── 夜路地圖（由右往左走）──
const NY = { 1: [60], 2: [45, 74], 3: [34, 58, 82] };
const nx = c => 81 - 63 * c / (S.run.map.length - 1);
const pos = (c, r) => [nx(c), NY[S.run.map[c].length][r]];
function map() {
  const run = S.run; if (!run) return home();
  if (run.pending) return relic(run.pending);
  save(); preload(L.seenKeys(S)); const can = L.reachable(run); let lines = '', nodes = '';
  run.map.forEach((col, c) => col.forEach((n, r) => {
    const [x, y] = pos(c, r), now = c === run.col && r === run.row, go = c === run.col + 1 && can.includes(r), t = NODES[n.type];
    for (const to of n.to) { const [x2, y2] = pos(c + 1, to); lines += `<path class="${now ? 'on' : ''}" d="M${x},${y} C${(x + x2) / 2},${y} ${(x + x2) / 2},${y2} ${x2},${y2}"/>`; }
    nodes += `<button class="node ${n.type} ${go ? 'go' : ''} ${now ? 'now' : ''} ${c <= run.col ? 'past' : ''}" style="left:${x}%;top:${y}%" ${go ? `data-act="node" data-arg="${r}"` : 'disabled'} aria-label="${t.name}，${n.kind === 'exam' ? '考字' : t.sub}${n.keys ? '，' + n.keys.map(k => YOKAI[k].kana).join('、') : ''}"><b>${t.name}</b><i>${n.keys ? n.keys.map(k => `<span class="${S.k[k].off || L.isWeak(S.k[k]) ? 'weakly' : ''}">${jp(YOKAI[k].kana)}</span>`).join('') : n.kind === 'exam' ? '考字' : t.sub}</i></button>`;
  }));
  const [hx, hy] = run.col < 0 ? [92, 70] : pos(run.col, run.row);
  show('map', `${bar(run)}<div class="path"><div class="long"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${nodes}<div class="me" style="left:${hx}%;top:${hy}%">${img('hero')}</div></div></div>
    <p class="hint">${run.col < 0 ? '選一條路，往左走。' : run.col === run.map.length - 2 ? '前面就是首領了。' : '選下一站。'}<button class="link" data-act="abandon">放棄這一夜</button></p>`);
  const p = $('.path'), go = () => { p.scrollLeft = p.scrollWidth * ((nx(Math.min(run.map.length - 1, run.col + 1)) + hx) / 200) - p.clientWidth / 2; }; go(); setTimeout(go, 80);
}
function bar(run) {
  return `<header class="bar">${back('home', '離開')}
    <div class="soul" aria-label="魂 ${run.hp}／${run.max}"><span>魂</span>${Array.from({ length: run.max }, (_, i) => `<i class="${i < run.hp ? 'on' : ''}"></i>`).join('')}</div>
    ${run.mode === 'story' ? `<span class="relics">${run.song ? '歌名首領' : chapName(run.ch)}</span>` : `<span class="coins" aria-label="銅錢 ${run.coins} 文">${run.coins}<small>文</small></span><button class="relics" data-act="relics" aria-label="查看身上的御守">${run.relics.length || run.atk ? run.relics.map(r => `<b>${RELICS[r].name[0]}</b>`).join('') + (run.atk ? `<b>琴${run.atk > 1 ? run.atk : ''}</b>` : '') : '<span>還沒有御守</span>'}</button>`}</header>`;
}
const rtext = (r, lv = 1) => RELICS[r].text[lv - 1];
function relics() { const run = S.run; open(`<h2>身上的御守</h2>${run.relics.length || run.atk || run.ema || run.child || run.gourd || run.trial || run.debt || run.half || run.solo ? `<ul class="list">${run.relics.map(r => `<li><b>${RELICS[r].name}${L.rl(run, r) > 1 ? '・供奉' : ''}</b>${rtext(r, L.rl(run, r))}</li>`).join('')}${[[run.child, '座敷童子', `每場勝利多 4 文，再答錯 ${run.child} 次就離開`], [run.gourd, '葫蘆', '魂歸零時救你一次'], [run.trial, '修行', `再打贏 ${run.trial} 場，攻擊 +2`], [run.debt, '賒帳', `還欠 ${run.debt} 文`], [run.half, '迷途之家', '下一間神社半價'], [run.solo, '躲起來', '下一次遇到的鬼火只剩 1 隻']].map(([on, name, text]) => on ? `<li><b>${name}</b>${text}</li>` : '').join('')}${run.ema ? `<li><b>繪馬</b>寫了 ${jp(YOKAI[run.ema.k].kana)}，已經拿到 ${run.ema.got} 文</li>` : ''}${run.atk ? `<li><b>練過琴</b>每次攻擊傷害 +${run.atk}</li>` : ''}</ul>` : '<p>還沒有。在神社用銅錢換，或打倒鳥居的強敵就能拿到。</p>'}${btn('close', '關閉', 'main')}`); }
function enter(r) {
  const run = S.run; run.col++; run.row = r; const { type } = run.map[run.col][r]; sfx.tap();
  if (type === 'rest') { run.pending = 'rest'; save(); return rest(); }
  if (type === 'shrine') return offer('shrine');
  if (type === 'event') { run.pending = { event: N.eventId(run, rnd, run.map[run.col][r].kind) }; save(); return tell(run.pending.event); }
  B = L.startBattle(S, run, type, rnd, run.map[run.col][r].keys); save(); if (type === 'boss') { battle(); intro('首領　餓者髑髏', () => ask()); } else wave();
}
function offer(from) { S.run.pending = { from, list: N.choices(S.run, rnd, from === 'shrine'), half: S.run.half }; S.run.half = false; save(); relic(S.run.pending); }
function relic(p) {
  if (p === 'rest') return rest(); if (p.exam) return exam(p.exam); if (p.event) return tell(p.event);
  const run = S.run, shop = p.from === 'shrine', C = N.COST, fee = n => N.price(run, n);
  const ware = r => `<button class="omamori rare${RELICS[r].rare}" data-act="relic" data-arg="${r}" ${shop && run.coins < fee(N.priceOf(r)) ? 'disabled' : ''}><b>${RELICS[r].name}<em>${RARE[RELICS[r].rare]}${shop ? `・${fee(N.priceOf(r))} 文` : ''}</em></b><span>${rtext(r)}</span></button>`;
  const job = (what, name, cost, text, off) => `<button class="omamori" data-act="${what}" ${off || run.coins < fee(cost) ? 'disabled' : ''}><b>${name}<em>${fee(cost)} 文</em></b><span>${off || text}</span></button>`;
  show('event', `<div class="view v-shrine"></div><section class="paper ${shop ? 'shop' : ''}"><div class="head"><h2>${shop ? '深夜的神社' : '強敵留下的東西'}</h2>${shop ? `<span class="coins" aria-label="銅錢 ${run.coins} 文">${run.coins}<small>文</small></span>` : ''}</div><p>${shop ? p.half ? '今晚全部半價，效果到天亮為止。' : '御守和祈求的效果都到天亮為止。' : '選一樣帶走，效果到天亮為止。'}</p><div class="cards">${p.list.map(ware).join('')}</div>${shop ? `<div class="cards jobs">${job('lot', '抽籤', C.lot, '運氣好有稀有御守，運氣差少 1 點魂', p.lot && `抽過了：${p.lot}`)}${job('ema', '寫繪馬', C.ema, '選一個字今晚更常出現，答對傷害 +3、多 1 文（最多 10 文）', run.ema && `已經寫了「${YOKAI[run.ema.k].kana}」`)}${job('offer', '供奉', C.offer, '讓一樣御守變強', !N.canUp(run).length && '沒有可以供奉的御守')}</div>${btn('pass', '離開神社')}` : p.list.length ? '' : btn('pass', '什麼都沒有，繼續走', 'main')}</section>`);
}
// 供奉、賣掉、交換時挑一樣御守
function choose(title, list, act, arg, up) { open(`<h2>${title}</h2><div class="cards">${list.map(r => `<button class="omamori" data-act="${act}" data-arg="${arg}${r}"><b>${RELICS[r].name}</b><span>${rtext(r, L.rl(S.run, r))}${up ? `<br>供奉後：${rtext(r, 2)}` : ''}</span></button>`).join('')}</div>${btn('close', '再想想')}`); }
function again(msg) { sfx.seal(); save(); close(); relic(S.run.pending); toast(msg); }
function rest() {
  const run = S.run;
  show('event', `<div class="view v-tea"></div><section class="paper"><h2>路邊的茶屋</h2><p>老闆娘端來熱茶，問你要不要彈一段。</p><div class="cards two"><button class="omamori" data-act="rest" data-arg="tea"><b>喝茶休息</b><span>回復 3 點魂（現在 ${run.hp}／${run.max}）</span></button><button class="omamori" data-act="rest" data-arg="feast" ${run.coins < N.COST.feast ? 'disabled' : ''}><b>點一桌好菜・${N.COST.feast} 文</b><span>魂全部回復（你有 ${run.coins} 文）</span></button><button class="omamori" data-act="rest" data-arg="tune"><b>調弦練琴</b><span>到天亮前，攻擊傷害 +1</span></button></div></section>`);
}
function tell(id) {
  const e = EVENTS[id], card = (o, i) => { const no = N.blocked(S.run, o[2], S); return `<button class="omamori" data-act="event" data-arg="${id}.${i}" ${no ? 'disabled' : ''}><b>${o[0]}</b><span>${o[1]}${no ? `（${no}）` : ''}</span></button>`; };
  show('event', `<div class="view v-shrine"></div><section class="paper"><p class="eyebrow">怪談</p><h2>${e.title}</h2><p>${e.text}</p><div class="cards two">${card(e.a, 'a')}${card(e.b, 'b')}</div>${N.blocked(S.run, e.a[2], S) && N.blocked(S.run, e.b[2], S) ? btn('pass', '繼續走', 'main') : ''}</section>`);
}
const settle = msg => { sfx.tap(); close(); done(); toast(msg); };
// 會考假名的怪談：不計時，答錯會告訴你正確答案
const ASKS = { listen: '聽聲音，選假名', mirror: '哪一個字左右寫反了？', chain: '這個怎麼唸？', spell: '自己拼出來', pair: '聽聲音，選對的字', gap: '這一行漏了哪個字？', huge: '這是哪個字的一角？', rush: '這個怎麼唸？' };
const paper = (x, count, body) => show('event exam', `<div class="view v-shrine"></div><section class="paper"><p class="eyebrow">${EVENTS[S.run.pending.event].title}　${count}</p>${body}</section>`);
function board(x) { // 點名與翻牌
  busy = false; if (x.kind === 'order') return paper(x, `${x.i + 1}／${x.items.length}`, `<div class="q"><p>照五十音的順序點</p></div><div class="opts five">${x.board.map(k => `<button class="opt kana" data-act="reply" data-arg="${k}" ${x.items.slice(0, x.i).some(t => t.k === k) ? 'disabled' : ''}>${jp(YOKAI[k].kana)}</button>`).join('')}</div>`);
  paper(x, `翻錯 ${x.wrong}／3`, `<div class="q"><p>把假名和拼音配成一對</p></div><div class="opts cards8">${x.cards.map((c, i) => { const open = x.up.includes(i) || x.done.includes(c.k); return `<button class="opt ${open ? c.kana ? 'kana' : '' : 'back'} ${x.done.includes(c.k) ? 'right' : ''}" data-act="flip" data-arg="${i}" ${open ? 'disabled' : ''} aria-label="${open ? rom(c.k) : `第 ${i + 1} 張牌`}">${open ? c.kana ? jp(YOKAI[c.k].kana) : rom(c.k) : ''}</button>`; }).join('')}</div>`);
}
async function flip(i) {
  if (busy) return; const run = S.run, x = run.pending.exam, r = N.flip(x, +i); if (!r) return; sfx.tap(); if (x.cards[i].kana) say(x.cards[i].k); board(x); if (r === 'one') return;
  busy = true; const up = x.up; x.up = []; save(); if (r === 'miss') sfx.miss(); await wait(r === 'match' ? 500 : 1100); busy = false; if (S.run === run && screen === 'event exam') exam(x);
}
// 河童相撲的 20 秒：看答案、開視窗、切到別的 App 時會停
let race = 0;
function startRace(x) {
  clearInterval(race); let last = performance.now();
  race = setInterval(() => {
    const now = performance.now(), dt = Math.min(250, now - last) / 1000; last = now; if (S.run?.pending?.exam !== x || screen !== 'event exam') return clearInterval(race); if (busy || modal.className || document.hidden) return;
    x.left = Math.max(0, x.left - dt); const i = $('.timer i'); if (i) i.style.transform = `scaleX(${x.left / 20})`; if (!x.left) { x.over = true; clearInterval(race); exam(x); }
  }, 100);
}
function exam(x) {
  if (x.over) return settle(N.reward(S.run, x, rnd)); if (x.kind === 'order' || x.kind === 'memory') return board(x); if (x.kind === 'rush') startRace(x);
  busy = false; const { k, opts } = x.items[x.i], kana = jp(YOKAI[k].kana), ear = x.kind === 'listen' || x.kind === 'pair', glyph = ear || x.kind === 'mirror' || x.kind === 'gap';
  const card = x.kind === 'mirror' ? '' : x.kind === 'gap' ? `<div class="sutra">${x.items[x.i].row.map(t => t === k ? '<i>？</i>' : jp(YOKAI[t].kana)).join('')}</div>` : x.kind === 'huge' ? `<div class="ofuda huge c${x.items[x.i].corner}">${kana}</div>` : ear ? (S.voice ? `<button class="ofuda sound" data-act="say" data-arg="${k}" aria-label="再聽一次">${SOUND}</button>` : `<div class="ofuda latin">${rom(k)}</div>`) : `<div class="ofuda">${kana}</div>`;
  paper(x, x.kind === 'rush' ? `答對 ${x.right}` : `${x.i + 1}／${x.items.length}`, `${x.kind === 'rush' ? `<div class="timer"><i style="transform:scaleX(${x.left / 20})"></i></div>` : ''}<div class="q">${card}<p>${ear && !S.voice ? '這是哪個假名？' : ASKS[x.kind]}</p></div>
    ${opts ? `<div class="opts">${opts.map((o, i) => `<button class="opt ${glyph ? 'kana' : ''}" data-act="reply" data-arg="${o}"><small>${i + 1}</small>${glyph ? jp(YOKAI[o].kana, x.kind === 'mirror' && o === k ? 'flip' : '') : rom(o)}</button>`).join('')}</div>` : `<form class="write"><input aria-label="輸入拼音" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="3"><button class="btn main">送出</button></form>`}`);
  if (ear && S.voice) say(k); $('.write input')?.focus({ preventScroll: true });
  const f = $('.write'); if (f) f.onsubmit = e => { e.preventDefault(); const v = $('input', f).value.trim().toLowerCase(); if (v) reply(v); };
}
async function reply(v) {
  if (busy) return; const run = S.run, x = run.pending.exam, { k } = x.items[x.i], ok = N.reply(S, x, v); busy = true; save(); ok ? sfx.tap() : sfx.miss(); say(k);
  app.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (o.dataset.arg === k) o.classList.add('right'); else if (o.dataset.arg === v) o.classList.add('wrong'); }); if ($('.write button')) $('.write button').disabled = true;
  $('.exam .q p').innerHTML = `${ok ? '答對了' : '可惜'}，${jp(YOKAI[k].kana)} 唸 <strong>${rom(k)}</strong>`; if (x.kind === 'huge') $('.huge')?.classList.remove('huge'); await wait(x.kind === 'rush' ? ok ? 180 : 900 : x.kind === 'order' && ok ? 250 : ok ? 800 : 1900); busy = false; if (S.run === run && screen === 'event exam') exam(x);
}
function done() { const run = S.run; run.pending = null; run.prev = run.row; map(); }

// ── 學新假名 ──
function wave() {
  const e = L.enemy(B);
  if (e.key && !S.k[e.key].seen) return teach(e.key);
  battle(); intro(YOKAI[e.key].name, () => ask());
}
// 片假名的兩點和小圈，一行一起教
function teachRow(k) {
  const y = YOKAI[k], dry = y.kin.filter(t => !YOKAI[t].eg);
  show('teach', `<div class="view"></div><section class="paper lesson"><p class="eyebrow">換了一種寫法的怒相和笑相</p><div class="who">${yimg(k)}<div class="kin">${y.kin.map(t => `<button data-act="say" data-arg="${t}" aria-label="聽 ${YOKAI[t].kana}">${jp(YOKAI[t].kana)}<small>${jp(YOKAI[hira(t)].kana)} ${rom(t)}</small></button>`).join('')}</div></div>
    <p class="memo">${y.memo}</p><div class="words">${y.kin.filter(t => YOKAI[t].eg).slice(0, 4).map(t => sample(YOKAI[t].eg, YOKAI[t].mean)).join('')}</div>${dry.length ? `<p class="how">${jp(dry.map(t => YOKAI[t].kana).join('、'))} 現在的外來語幾乎不用，看過就好。</p>` : ''}
    ${btn('learned', '記住了，開打', 'main', k)}</section>`); say(k);
}
function teach(k) {
  if (YOKAI[k].kin) return teachRow(k); const y = YOKAI[k], kata = isKata(k);
  show('teach', `<div class="view"></div><section class="paper lesson"><p class="eyebrow">${!kata ? '新的妖怪擋在路上' : k === 'xbar' ? '片假名專用的長音' : '牠想學另一種寫法'}</p>
    <div class="who">${yimg(k)}<h2 class="tate" lang="ja"><ruby>${y.name}<rt>${y.yomi}</rt></ruby></h2></div>
    ${glyph(k, '聽發音')}
    ${kata && k !== 'xbar' ? '' : `<p class="how">${y.say}</p>`}<p class="memo">${y.memo}</p>
    ${btn('learned', '記住了，開打', 'main', k)}</section>`);
  hearLesson(k);
}
async function hearLesson(k) { await wait(350); if (screen !== 'teach') return; await say(k, true); await wait(250); if (screen === 'teach') say(k); }

// ── 戰鬥 ──
const sceneX = () => { const run = B.run; return run.mode === 'story' ? 95 - (run.ch * 9 + run.stage * 7) % 90 : 92 - 86 * run.col / (run.map.length - 1); };
const foeName = e => e.name || (e.key ? YOKAI[e.key].name : '餓者髑髏');
function battle() {
  const e = L.enemy(B), boss = e.boss, big = boss && e.art.startsWith('boss');
  show('battle', `${bar(B.run)}
    <div class="scene ${big ? 'is-boss' : boss ? 'is-lord' : ''}" style="--x:${sceneX()}%">
      <div class="foe ${e.elite ? 'elite' : ''}">${e.art ? img(e.art) : yimg(e.key)}</div>${img('hero', 'hero')}
      ${!e.key ? `<div class="plate"><span class="tate" lang="ja">${foeName(e)}</span></div>` : `<button class="plate" data-act="sayname" data-arg="${e.key}" aria-label="重聽妖怪名字 ${foeName(e)}"><span class="tate ${foeName(e).length > 5 ? 'lname' : ''}" lang="ja">${foeName(e)}</span>${SOUND}</button>`}
      <div class="foebar"><div class="hp"><i style="width:${e.hp / e.max * 100}%"></i></div><span class="num">${e.hp}</span>${e.cdMax ? `<span class="cd"></span>` : ''}${boss || isKata(e.key) || S.k[e.key].caught ? '' : '<span class="seal"></span>'}</div>
      <div class="combo"></div><div class="fx"></div><button class="ico pause" data-act="pause" aria-label="暫停"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="4" fill="none"/></svg></button>
      ${B.waves.length > 1 ? `<div class="count">第 ${B.i + 1}／${B.waves.length} 隻</div>` : ''}
    </div>
    <div class="timer" ${B.run.mode === 'adv' ? '' : 'hidden'}><i></i></div><div class="ask"></div><div class="team"></div>`);
  paint();
}
function paint() {
  if (!B || screen !== 'battle') return; const run = B.run, e = L.enemy(B);
  $('.foebar .hp i').style.width = e.hp / e.max * 100 + '%'; $('.foebar .num').textContent = e.hp;
  if (e.cdMax) { const c = $('.cd'); c.textContent = `${e.cd} 題後 ${MOVES[L.nextMove(e)].name}`; c.title = MOVES[L.nextMove(e)].text; c.classList.toggle('soon', e.cd <= 1); }
  if ($('.seal')) $('.seal').innerHTML = S.k[e.key].caught ? '已收服' : '封印 ' + Array.from({ length: L.CATCH_AT }, (_, i) => `<i class="${i < S.k[e.key].ok ? 'on' : ''}"></i>`).join('');
  $('.soul').outerHTML = bar(run).match(/<div class="soul"[\s\S]*?<\/div>/)[0];
  $('.combo').innerHTML = L.status(B).map(t => `<span>${t}</span>`).join('');
  $('.team').innerHTML = S.team.length ? S.team.map(k => { const c = run.charge[k] || 0, on = L.canSkill(S, B, k) && !busy, lock = !L.power(S.k[k]), s = skillOf(k); return `<button class="mate ${lock ? 'lock' : on || c >= L.costOf(B, k) ? 'ready' : ''}" data-act="skill" data-arg="${k}" ${on ? '' : 'disabled'} aria-label="${s.name}：${lock ? '還沒解鎖' : s.text}">${yimg(k)}<span><b>${s.name}${L.evo(S, k) ? '<i class="evo">進</i>' : ''}</b><small>${lock ? '練到「熟悉」就能用' : s.text}</small><em>${lock ? '' : Array.from({ length: L.costOf(B, k) }, (_, i) => `<i class="${i < c ? 'on' : ''}"></i>`).join('')}</em></span></button>`; }).join('') : `<p class="empty">同一隻妖怪答對 ${L.CATCH_AT} 次就能收服，牠會在這裡幫你。</p>`;
}
async function intro(text, next) { const b = B; busy = true; paint(); const fx = $('.fx'); fx.innerHTML = `<div class="title tate" lang="ja">${text}</div>`; await wait(calm ? 500 : 950); if (B !== b || screen !== 'battle') return; fx.innerHTML = ''; next(); }

// 作答倒數：只有輪到你答題時才走，看結果、開視窗、切到別的 App 都會停
const T = { left: 0, total: 0, used: 0, last: 0, on: false, id: 0 };
function startClock(ready) {
  T.total = T.left = L.limitOf(S, B); T.used = 0; T.on = false; drawClock(); const q = B.q, id = ++T.id;
  Promise.resolve(ready).then(() => { if (B?.q !== q || T.on) return; T.on = true; T.last = performance.now(); requestAnimationFrame(now => tick(now, id)); });
}
function tick(now, id) {
  if (id !== T.id) return; if (!T.on || !B || screen !== 'battle') { T.on = false; return; }
  const dt = Math.min(250, now - T.last) / 1000; T.last = now;
  if (!busy && !modal.className && !document.hidden) { T.used += dt; if (T.total) { T.left = Math.max(0, T.left - dt); drawClock(); } if (T.total && !T.left) { T.on = false; return resolve(null); } }
  requestAnimationFrame(n => tick(n, id));
}
function drawClock() { const el = $('.timer'); if (!el) return; el.classList.toggle('still', !T.total); $('i', el).style.transform = `scaleX(${T.total ? T.left / T.total : 0})`; el.classList.toggle('low', T.left < T.total * .3); }

const EAR = ['listen', 'beat', 'pair', 'join'], byEar = q => EAR.includes(q.type) && !q.quiet;
const hear = () => { const q = B.q; if (byEar(q)) return q.word ? sayWord(q.word.w) : say(q.k); };
function ask(q = L.nextQuestion(S, B, rnd)) {
  typed = q.lead || ''; busy = false; renderAsk(); paint();
  // 聽音題等聲音播完才開始算；聲音載不出來最多等 2.5 秒
  startClock(byEar(q) ? Promise.race([hear(), wait(2500)]) : null);
}
const CONS = ['k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w', 'c', 'f'], VOWELS = ['a', 'i', 'u', 'e', 'o'];
function keypad() { // 學到濁音才多出 g z d b p j，改成一列 8 個
  const more = KEYS.some(k => YOKAI[k].base && S.k[k].seen), one = (c, cls = '') => `<button class="${cls}" data-act="key" data-arg="${c}">${c}</button>`, send = '<button class="send" data-act="send" disabled>送出</button>', del = '<button data-act="key" data-arg="⌫" aria-label="刪除">⌫</button>';
  return more ? `<div class="keys more">${[...CONS, 'g', 'z', 'd', 'b', 'p'].map(c => one(c)).join('')}${one('j')}${VOWELS.map(c => one(c, 'v')).join('')}${del}${send}</div>` : `<div class="keys">${CONS.map(c => one(c)).join('')}${send}${VOWELS.map(c => one(c, 'v')).join('')}${del}</div>`;
}
let head = ''; // 拼合體時先選好的大字
const TAILS = { ya: 'ゃ', yu: 'ゅ', yo: 'ょ' };
function joiner(q) {
  return `<div class="join"><div class="opts">${q.heads.map((h, i) => `<button class="opt kana" data-act="head" data-arg="${h}" aria-pressed="${head === h}" ${q.cut.includes(h) ? 'disabled' : ''}><small>${i + 1}</small>${jp(YOKAI[h].kana)}</button>`).join('')}</div><div class="opts three">${Object.entries(TAILS).map(([r, t], i) => `<button class="opt kana" data-act="ride" data-arg="${r}" ${head ? '' : 'disabled'}><small>${i + 5}</small>${jp(t)}</button>`).join('')}</div></div>`;
}
function renderAsk() {
  const q = B.q, y = YOKAI[q.k], kana = ['listen', 'find', 'kpair', 'kpair2', 'title'].includes(q.type), face = o => YOKAI[q.type === 'kpair2' ? hira(o) : o].kana, fog = q.fog ? '<i class="fog"></i>' : ''; head = q.type === 'join' && q.heads.includes(head) && !q.cut.includes(head) ? head : '';
  const opt = (o, i) => `<button class="opt ${kana ? 'kana' : q.type === 'pair' ? 'kana phrase' : ''}" data-act="answer" data-arg="${o}" ${q.cut.includes(o) ? 'disabled' : ''}>${q.type === 'beat' ? '' : `<small>${i + 1}</small>`}${kana ? jp(face(o)) : q.type === 'pair' ? jp(o) : q.type === 'beat' ? `${o} 拍` : rom(o)}</button>`;
  const latin = t => `<div class="ofuda latin ${t.length > 3 ? 'word' : ''}">${t}</div>`, show = q.type === 'beat' && (q.quiet || B.run.mode === 'story'); // 主線打拍子時看得到字
  const card = q.type === 'title' ? `<div class="chain title-q">${q.seq.map((k, i) => `<div class="ofuda ${i < q.at ? 'past' : i === q.at ? 'now' : ''}">${i < q.at ? jp(YOKAI[k].kana) : `<small>${k === 'xbar' ? '拉長' : rom(k)}</small>`}</div>`).join('')}</div>` : q.seq ? `<div class="chain">${q.seq.map((k, i) => `<div class="ofuda ${i < q.at ? 'past' : i === q.at ? 'now' : ''}">${jp(YOKAI[k].kana)}${i === q.at ? fog : ''}</div>`).join('')}</div>`
    : (byEar(q) ? `<button class="ofuda sound" data-act="hear" aria-label="再聽一次">${SOUND}</button>` : '') + (show ? `<div class="ofuda word">${jp(q.word.w)}</div>` : q.quiet || q.type === 'find' ? latin(q.word ? romaji(q.word.w) : rom(q.k)) : byEar(q) ? '' : `<div class="ofuda">${jp(q.type === 'kpair' ? YOKAI[hira(q.k)].kana : y.kana)}${fog}</div>`);
  const kind = isKata(q.k) ? '片假名' : '平假名', say = q.type === 'title' ? '用片假名唱出歌名' : q.seq ? '由左到右，連續唸' : { listen: `聽聲音，選${kind}`, find: `這是哪個${kind}？`, kpair: '哪個片假名同音？', kpair2: '哪個平假名同音？', read: '這個怎麼唸？', spell: '自己拼出來', beat: '這個詞有幾拍？', pair: q.quiet ? '哪一個寫對了？' : '聽聲音，選寫對的', join: head ? '再選騎在上面的小字' : q.quiet ? '這是哪一隻合體？先選大的字' : '聽到哪一隻合體？先選大的字' }[q.type];
  $('.ask').innerHTML = `<div class="q">${card}<div><p>${say}</p>${q.rush ? '<p class="tag">被催促了</p>' : ''}${byEar(q) && !show ? `<button class="link" data-act="cant">聽不到，改看${q.type === 'beat' ? '字' : '拼音'}</button>` : q.type === 'spell' ? `<div class="typed"><b>${typed}</b></div>` : ''}</div></div>`
    + (B.hint && q.type !== 'title' && !(q.type === 'pair' && y.memo.includes(q.word.w)) ? `<p class="memo">${y.memo}</p>` : '') + (B.next.length && q.type !== 'title' ? `<p class="soonq">接下來：${B.next.map((k, i) => B.reroll ? `<button class="link" data-act="reroll" data-arg="${i}" aria-label="換掉 ${YOKAI[k].kana}">${jp(YOKAI[k].kana)}</button>` : jp(YOKAI[k].kana)).join(B.reroll ? ' ' : '　')}${B.reroll ? '（點字可換）' : ''}</p>` : '')
    + (q.type === 'spell' ? keypad() : q.type === 'join' ? joiner(q) : `<div class="opts">${q.options.map(opt).join('')}</div>`);
}
// 打到母音就算送出；只有一個 n 的時候要按送出，因為後面可能還有母音
function key(c) {
  if (busy || B?.q?.type !== 'spell') return; if (c === '⌫') typed = typed.slice(0, -1); else if (typed.length < 3) typed += c;
  $('.typed b').textContent = typed; $('.keys .send').disabled = !typed; if (/[aiueo]$/.test(typed) || typed === 'nn') send();
}
function send() { if (busy || B?.q?.type !== 'spell' || !typed) return; resolve(L.spellOk(B.q.k, typed) ? B.q.k : isKata(B.q.k) && ALL.includes('x' + typed) ? 'x' + typed : typed); }

const pop = (cls, t) => { const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = t; $('.fx')?.append(d); setTimeout(() => d.remove(), 1000); };
const anim = (q, c) => { const el = $(q); if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
// 升級的提示；一行都熟悉了，順便說可以進化
function upText(k, lv) {
  const h = hira(k), row = !isKata(k) && KATA_ROWS.find(r => r.kata === YOKAI[k].row), ready = lv === 2 && row && !L.kataLeft(S, row).length;
  return `${isKata(k) ? jpText(k) : YOKAI[k].name} 升到「${L.LEVELS[lv]}」` + (ready ? `，${ROWS.find(r => r.id === row.kata).name}可以進化了` : isKata(k) ? EVOLVE[h] && L.evolved(S, h) ? lv === 2 ? '，進化特性生效' : '，進化特性變強' : '' : lv === 2 ? '，技能解鎖' : '，技能變強');
}
const jpText = k => `片假名 ${YOKAI[k].kana}`;
async function play(ev) {
  for (const e of ev) {
    if (e.t === 'hit') { anim('.foe', 'hit'); if (e.kind === 'attack') { anim('.scene .hero', 'strum'); sfx.hit(B.combo); $('.fx').insertAdjacentHTML('beforeend', '<div class="slash"></div>'); const s = $('.fx .slash:last-child'); setTimeout(() => s.remove(), 450); } pop('dmg' + (e.kind === 'burn' ? ' fire' : ''), e.dmg); if (e.kind !== 'attack') await wait(260); }
    if (e.t === 'hurt') {  anim('.scene', 'shake'); anim('.foe', 'lunge'); sfx.hurt(); pop('ouch', `−${e.n} 魂`); }
    if (e.t === 'block') { pop('note', '擋下了'); await wait(260); }
    if (e.t === 'bell') pop('note', '風鈴護住了連擊');
    if (e.t === 'move') { await wait(420); pop('note big', MOVES[e.m].name); await wait(260); }
    if (e.t === 'skill') { sfx.skill(); pop('note', SKILLS[e.k].name); }
    if (e.t === 'say') { pop('note', e.text); await wait(200); }
    if (e.t === 'sleep') { T.total = 0; drawClock(); }
    if (e.t === 'tuned') toast(`${YOKAI[e.k].kana} 的音準回來了`);
    if (e.t === 'up') { sfx.seal(); toast(upText(e.k, e.lv)); }
  }
}
async function resolve(val) {
  if (busy || !B?.q) return; busy = true; const b = B, q = b.q, k = q.k, r = L.answer(S, b, val, rnd, T.used), y = YOKAI[k]; if (!r.lost) save();
  const good = q.type === 'join' ? [y.head, y.ride] : [q.right || k], bad = q.type === 'join' ? [YOKAI[val]?.head, YOKAI[val]?.ride] : [val]; app.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (good.includes(o.dataset.arg)) o.classList.add('right'); else if (bad.includes(o.dataset.arg)) o.classList.add('wrong'); });
  const tell = () => q.word ? sayWord(q.word.w) : k === 'xbar' ? wait(200) : say(k);
  if (r.again) { play(r.ev); await wait(500); if (B !== b || screen !== 'battle') return; typed = q.lead || ''; busy = false; renderAsk(); paint(); return; }
  if (r.partial) { sfx.tap(); play(r.ev); if (k !== 'xbar') say(k); await wait(260); if (B !== b || screen !== 'battle') return; busy = false; renderAsk(); return; }
  if (!r.ok) { sfx.miss(); if (val === null) pop('note', '時間到'); }
  const voiced = wait(r.ok ? 140 : 380).then(tell), acted = play(r.ev); paint(); await acted;
  if (B !== b || screen !== 'battle') return;
  if (r.ok) { if (byEar(q) || q.fog && !q.seq) $('.ofuda').outerHTML = q.word ? $('.ofuda.word') ? '' : `<div class="ofuda word">${jp(q.word.w)}</div>` : `<div class="ofuda">${jp(y.kana)}</div>`; await Promise.all([Promise.race([voiced, wait(900)]), wait(720)]); if (B === b && screen === 'battle') after(r); return; }
  const both = isKata(k) && k !== 'xbar' ? `${jp(YOKAI[hira(k)].kana)}＝${jp(y.kana)}` : jp(y.kana), guess = ALL.includes(val) && !isWord(val) ? val : null;
  const fixed = q.word ? `<div class="ofuda word">${jp(q.word.w)}</div><div><p class="ans"><strong>${romaji(q.word.w)}</strong></p><p>${q.word.zh}，${beats(q.word.w).length} 拍：${jp(beats(q.word.w).join('・'))}</p>${val === null ? '<p class="diff">時間到了，沒關係，再看一次。</p>' : `<p class="diff">你選的是 ${q.type === 'beat' ? val + ' 拍' : jp(val)}</p>`}</div>`
    : `<div class="ofuda">${jp(y.kana)}</div><div><p class="ans">${k === 'xbar' ? '這裡要拉長一拍' : `${both} 唸 <strong>${rom(k)}</strong>`}</p>${val === null ? '<p class="diff">時間到了，沒關係，再看一次。</p>' : guess ? `<p class="diff">你選的 ${jp(YOKAI[q.type === 'kpair2' ? hira(guess) : guess].kana)} 是 ${rom(guess)}</p>` : ''}</div>`;
  $('.ask').innerHTML = `<div class="fix"><div class="q">${fixed}<button class="ico say" data-act="${q.word ? 'word' : 'say'}" data-arg="${q.word ? q.word.w : k}" aria-label="再聽一次">${SOUND}</button></div><p class="memo">${y.memo}</p>${btn('next', '記住了，繼續', 'main')}</div>`;
  pendingNext = () => after(r);
}
let pendingNext = null;
async function after(r) {
  if (r.lost || r.won) close(); // 戰鬥結束了，「要離開嗎」就不用再問
  if (r.lost) return B.run.mode === 'story' ? stageEnd(false, B.run, []) : finish(false);
  if (r.down) {
    busy = true; $('.foe')?.classList.add('down'); sfx.skill(); await wait(calm ? 200 : 650); if (!B) return;
    close(); if (!r.won) { L.nextWave(B); return wave(); }
    return won();
  }
  ask();
}
async function skill(k, as) {
  if (busy) return;
  if (k === 'ta' && !as && L.evo(S, k) && L.canSkill(S, B, k)) { const can = L.disguises(S, B), two = B.two = B.two?.every(t => can.includes(t)) ? B.two : L.shuffle(can, rnd).slice(0, 2); if (two.length > 1) return open(`<h2>要變成誰？</h2><div class="cards">${two.map(t => `<button class="omamori" data-act="become" data-arg="${t}"><b>${YOKAI[t].name}</b><span>${SKILLS[t].name}：${skillText(t, L.power(S.k[k]))}</span></button>`).join('')}</div>${btn('close', '先不變')}`); }
  const r = L.useSkill(S, B, k, rnd, as); if (!r) return; const b = B;
  if (r.ev.some(e => e.t === 'fresh') && !r.down) { ask(B.q); return play(r.ev); }
  if (r.ev.some(e => e.t === 'ask')) { const q = B.q; if (q.lead && !typed) typed = q.lead; renderAsk(); }
  if (r.down) busy = true; paint(); await play(r.ev); if (B === b && r.down) after(r);
}
function won() {
  const type = B.type, run = B.run, w = L.winBattle(S, B); if (run.mode === 'story') return stageEnd(true, run, w.got); B = null; busy = false; if (type === 'boss') return finish(true, w.got);
  S.run.prev = S.run.row; if (w.relic) S.run.pending = { from: 'elite', list: N.choices(S.run, rnd) }; save();
  if (w.got.length) return sealed(w.got, () => { map(); toast([`得到 ${w.coins} 文`, ...w.notes].join('，')); }); map(); toast(`得到 ${w.coins} 文${w.coins > 10 ? '，答得漂亮' : ''}${w.healed ? `，清酒回復 ${w.healed} 點魂` : ''}${w.notes.map(t => '，' + t).join('')}`);
}
let sealNext;
// 打贏片假名的首領：整行一起進化
function evolveShow(list, next) {
  const mark = list.some(k => YOKAI[k].kin), show5 = mark ? ['xbar', ...ALL_ROWS.at(-1).sets.slice(1).flat()] : list; sealNext = next; sfx.seal();
  show('sealed evolve', `<div class="view"></div><section class="paper"><p class="eyebrow">${mark ? '怒相和笑相也換上了新樣子' : '整行進化'}</p><div class="grown">${show5.map((k, i) => `<figure style="--i:${i}"><div>${k === 'xbar' ? '' : img(hira(k), 'old')}${img(k, 'new')}</div><figcaption>${jp(YOKAI[k].kana)}<small lang="ja">${k === 'xbar' ? YOKAI[k].name : YOKAI[k].yomi}</small></figcaption></figure>`).join('')}</div><p>${mark ? '你學會了 ー、兩點和小圈，看得懂的歌名多了一大半。' : '名字的讀音換成了片假名。招式和原本一樣，等片假名練到「熟悉」，還會多一個進化特性。'}</p>${btn('sealnext', '繼續', 'main')}</section>`);
}
function sealed(list, next) {
  const grown = list.filter(isKata), plain = list.filter(k => !isKata(k)); if (grown.length) return evolveShow(grown, plain.length ? () => sealed(plain, next) : next);
  const [k, ...restK] = list, y = YOKAI[k]; sealNext = () => restK.length ? sealed(restK, next) : next(); sfx.seal();
  show('sealed', `<div class="view"></div><section class="paper"><p class="eyebrow">收進圖鑑</p><div class="catch">${yimg(k)}<span class="stamp">封</span></div><h2 lang="ja"><ruby>${y.name}<rt>${y.yomi}</rt></ruby></h2>${btn('sayname', SOUND + '聽名字', 'small', k)}<p>你拿回了 ${jp(y.kana, 'big')} <strong>${isWord(k) ? '' : rom(k)}</strong></p>
    <p class="skillbox"><b>${skillOf(k).name}</b>${skillOf(k).text}${L.power(S.k[k]) ? '' : '<br>在百鬼夜行練到「熟悉」就能使用。'}${S.team.includes(k) ? '<br>牠加入了同行的隊伍。' : ''}</p>${btn('sealnext', '繼續', 'main')}</section>`); setTimeout(() => screen === 'sealed' && say(k, true), 700);
}
function finish(win, got = []) {
  const run = S.run, higher = win && L.winRun(S), ups = run.up; S.run = null; B = null; busy = false; if (higher) tier = S.tier; save();
  const end = () => { win ? sfx.win() : sfx.lose(); const hard = L.seenKeys(S).filter(k => L.isWeak(S.k[k])).slice(0, 5);
    show('end ' + (win ? 'dawn' : 'dark'), `<div class="view"></div><section class="paper"><p class="eyebrow">百鬼夜行・第${NUM[run.d]}重</p><h2>${win ? '天亮了' : '夜還很長'}</h2><p>${higher ? `第${NUM[S.tier]}重開啟了，每題剩 ${L.baseLimit(S.tier)} 秒。` : win ? '百鬼散去，路上安靜了下來。' : '你倒在路邊。熟練度和妖怪都還在，再出發就好。'}</p>
      <dl><div><dt>答對</dt><dd>${run.ok}／${run.ok + run.miss} 題</dd></div><div><dt>升級</dt><dd>${ups.length} 隻</dd></div><div><dt>找回音準</dt><dd>${run.tuned.length} 個</dd></div></dl>
      ${ups.length ? `<div class="ups">${ups.map(k => `<button data-act="detail" data-arg="${k}">${yimg(k)}${jp(YOKAI[k].kana)}<small>${L.LEVELS[S.k[k].lv]}</small></button>`).join('')}</div>` : ''}
      ${hard.length ? `<p class="weak">還不太熟，點一下複習：</p><div class="chips">${hard.map(k => `<button data-act="detail" data-arg="${k}">${jp(YOKAI[k].kana)}</button>`).join('')}</div>` : ''}${btn('gate', '再走一夜', 'main')}${btn('home', '回首頁')}</section>`); };
  got.length ? sealed(got, end) : end();
}

// ── 百鬼繪卷 ──
let from = 'home';
function codex() {
  if (screen !== 'codex') from = ['gate', 'chapters'].includes(screen) ? { gate: 'gate', chapters: 'scroll' }[screen] : 'home';
  const mine = ROWS.map(r => [r, S.team.filter(k => YOKAI[k].row === r.id).length - 1]).filter(x => x[1] > 0);
  show('codex', `<header class="bar">${back(from, '返回')}<h2>圖鑑</h2><span class="tally">${caught().length}／${KEYS.length}</span></header>
    <section class="party"><h3>同行的夥伴</h3><div>${Array.from({ length: L.TEAM_MAX }, (_, i) => { const k = S.team[i]; return k ? `<button data-act="detail" data-arg="${k}">${yimg(k)}<span>${SKILLS[k].name}</span></button>` : '<i>空位</i>'; }).join('')}</div>
      <p>${mine.length ? `同行加成：${mine.map(([r, n]) => `${r.name}湊齊，${BONUS[r.id][1]}${n}`).join('；')}` : '兩隻以上同一行會有加成，每一行的加成不一樣。'}</p></section>
    <section class="table">${ROWS.map(r => `<div class="col ${r.by ? "trio" : ""}"><h3 lang="ja">${r.name}</h3>${r.keys.map(k => { const s = S.k[k]; return `<button class="yk ${s.caught ? '' : s.seen ? 'met' : 'none'}" data-act="${s.seen ? 'detail' : 'unknown'}" data-arg="${k}">${yimg(k).replace('<img', '<img loading="lazy"')}<span><b lang="ja" class="jp">${s.seen ? YOKAI[k].kana : '？'}${S.k['x' + k]?.seen ? `<i>${YOKAI['x' + k].kana}</i>` : ''}</b><small>${s.caught ? YOKAI[k].name + (L.evolved(S, k) ? '・進化' : '') : s.seen ? `再答對 ${Math.max(0, L.CATCH_AT - s.ok) || 1} 次` : '還沒遇到'}${s.seen ? `<br>${lvTag(s)}` : ''}</small></span></button>`; }).join('')}</div>`).join('')}${S.k.xbar.seen ? `<div class="col"><h3>片假名專用</h3><button class="yk" data-act="detail" data-arg="xbar">${img('xbar')}<span><b lang="ja" class="jp">ー</b><small>${YOKAI.xbar.name}<br>${lvTag(S.k.xbar)}</small></span></button></div>` : ''}</section>`);
}
const HOW = (r, word, kata) => kata ? hows(r, word).replace('，技能解鎖。', '。').replace('技能已經是完全體。', '已經完全學會了。') : hows(r, word);
const hows = (r, word) => word && r.lv > 1 && r.lv < 4 && !r.off ? r.lv === 2 ? '在百鬼夜行答對 5 次，升到熟練。' : `在百鬼夜行 ${L.FAST} 秒內答對 5 次，升到精通。` : r.off ? `太久沒練，走音了。再答對 ${r.off} 次就恢復。` : ['', '在百鬼夜行答對 3 次，升到熟悉，技能解鎖。', '在百鬼夜行答對 5 次，升到熟練，之後要自己拼。', `在百鬼夜行自己拼，${L.FAST} 秒內答對 5 次，升到精通。`, '技能已經是完全體。偶爾回來練，別讓牠走音。'][r.lv];
// 進化特性那一格：還沒生效時說清楚還差什麼
const evoBox = h => !EVOLVE[h] || !S.k['x' + h].seen ? '' : `<p class="skillbox evo"><b>進化特性</b>${evolveText(h, S.k['x' + h].lv)}${L.evo(S, h) ? '' : L.evolved(S, h) ? `（片假名 ${jp(YOKAI['x' + h].kana)} 練到「熟悉」就生效）` : '（打贏這一章的首領後進化）'}</p>`;
function detail(k) {
  const kata = isKata(k), h = hira(k), pair = kata ? k !== 'xbar' && h : S.k['x' + k]?.seen && 'x' + k, y = YOKAI[k], s = S.k[k], inTeam = S.team.includes(k), all = s.ok + s.miss;
  open(`<div class="lesson">${pair ? `<div class="tabs" role="group"><button data-act="detail" data-arg="${h}" aria-pressed="${!kata}">平假名 ${jp(YOKAI[h].kana)}</button><button data-act="detail" data-arg="x${h}" aria-pressed="${kata}">片假名 ${jp(YOKAI['x' + h].kana)}</button></div>` : ''}<div class="who">${yimg(k)}<h2 class="tate" lang="ja"><ruby>${y.name}<rt>${y.yomi}</rt></ruby></h2></div>
    ${glyph(k, `聽 ${jp(y.kana)}`)}
    <p class="how">${y.say}</p><p class="memo">${y.memo}</p>${kata ? '' : `<p class="skillbox"><b>${skillOf(k).name}</b>${skillOf(k).text}（充能 ${L.fullOf(k)} 題）${L.power(s) ? '' : '（還沒解鎖）'}</p>`}${evoBox(h)}<div class="grow"><p>${lvTag(s)}<span class="xp">${Array.from({ length: L.NEED[s.lv] || 0 }, (_, i) => `<i class="${i < s.xp ? 'on' : ''}"></i>`).join('')}</span></p><p>${HOW(s, y.word, kata)}一局最多升一級。</p></div><section class="lore"><h3>妖怪介紹</h3><p><b>${y.zh}</b></p>${(LORE[h] || `${y.desc}\n${LORE[y.base]}`).split('\n').map(p => `<p>${p}</p>`).join('')}</section><p class="stat">答對 ${s.ok}／${all} 題，目前連對 ${s.streak} 題${s.mix.length ? `<br>最近容易和 ${s.mix.map(x => jp(YOKAI[x].kana)).join('、')} 搞混` : ''}</p></div>
    <div class="row">${s.caught && !kata && screen === 'codex' ? btn('team', inTeam ? '離開隊伍' : '加入隊伍', '', k) : ''}${btn('close', '關閉', 'main')}</div>`, 'tall');
  say(k);
}
function team(k) {
  if (S.run) return toast('百鬼夜行走到一半不能換人，天亮再換。');
  if (S.team.includes(k)) S.team = S.team.filter(x => x !== k); else if (S.team.some(x => baseOf(x) === baseOf(k))) { const old = S.team.find(x => baseOf(x) === baseOf(k)); S.team = S.team.map(x => x === old ? k : x); toast(`${YOKAI[old].name}換成${YOKAI[k].name}，同一隻妖怪只能帶一種相`); } else if (S.team.length >= L.TEAM_MAX) return toast('隊伍已經 3 隻了，先請一隻離開。'); else S.team.push(k);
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
  open(`<h2>要換成這份進度嗎？</h2><p>存檔碼：學過 ${L.seenKeys(d).length} 個假名，收服 ${KEYS.filter(k => d.k[k].caught).length} 隻。</p><p>這台裝置目前：學過 ${L.seenKeys(S).length} 個假名，收服 ${caught().length} 隻。讀取後會被蓋掉。</p><div class="row">${btn('close', '取消')}${btn('importyes', '讀取', 'main')}</div>`); importCode.d = d;
}
function settings() {
  const sw = (k, t) => `<button class="switch" data-act="toggle" data-arg="${k}" role="switch" aria-checked="${!!S[k]}"><span>${t}</span><i></i></button>`;
  open(`<h2>怎麼玩</h2><ul class="list"><li><b>繪卷</b>主線，一章學一行新假名，不計時。走完一章就能走下一章。</li><li><b>百鬼夜行</b>冒險，只出學過的假名，每題限時。贏了開更高的難度。</li><li><b>銅錢</b>打贏鬼火就有，全對、答得快會更多。可以在神社買御守、抽籤、寫繪馬、供奉，也可以在茶屋點菜，天亮就歸零。</li><li><b>弱點</b>答錯會變成弱點，選錯的那個字也會。弱點和搞混的字會更常出現，快用完時間才答對不算練熟。</li><li><b>熟練度</b>初見、熟悉、熟練、精通，也就是妖怪的等級。只有百鬼夜行能升級，越熟技能越強。</li><li><b>走音</b>太久沒練的假名會走音，答對 2 次就恢復。</li><li><b>夥伴</b>答對幾題就充能幾格，充滿就能點下方的妖怪用技能。</li><li><b>對手</b>血條旁邊會預告招式：${Object.values(MOVES).map(m => `${m.name}（${m.text}）`).join('、')}。</li><li><b>變相</b>第 11 章起，同一隻妖怪會換臉：濁音是怒相、半濁音是笑相、拗音是兩隻合體。技能和本尊相同，各多一點效果，隊伍裡只能帶其中一種。</li><li><b>進化</b>一行的平假名都練到「熟悉」，繪卷的「片假名・進化」就會打開那一行。打贏首領，整行一起進化。片假名的熟練度分開算，練到「熟悉」才有進化特性。</li><li><b>歌名首領</b>學完那首歌用到的片假名就會出現，要從頭到尾唱出歌名才會倒下。</li><li><b>打拍子</b>日文每個假名算一拍，っ、ん 和拉長的音也各算一拍，小小的 ゃゅょ 不另外算。</li><li><b>鍵盤</b>1～4 選答案，打拍子直接按拍數，拼合體再用 5～7 選小字，拼字直接打，空白鍵重聽，Enter 繼續，Esc 暫停。</li><li><b>暫停</b>戰鬥畫面右下的按鈕。時間會停，題目會收起來；切到別的 App 也會自動暫停。</li></ul>
    <h3>聲音</h3>${sw('voice', '假名發音')}${sw('sfx', '三味線與音效')}${btn('say', '試聽 あ', 'small', 'a')}
    <h3>製作</h3><p class="credit">筆順：KanjiVG（Ulrich Apel，CC BY-SA 3.0）。發音：Fukujinzuke（Lingua Libre／Wikimedia Commons，CC BY 4.0），已剪去空白並調整音量；妖怪名字除了鬼和狐，是用單音錄音拼接、調整音高與長度而成。字型：Yuji Boku、Klee One、霞鶩文楷 TC（SIL OFL）。</p><div class="row">${btn('wipe', '清除進度', 'small')}${btn('close', '關閉', 'main')}</div>`);
}

// ── 操作 ──
const ACT = {
  scroll: () => { close(); chapters(); }, stage, tale: () => tale(), gate: () => { close(); gate(); }, tier: d => { tier = +d; const y = $('.paper').scrollTop; gate(); $('.paper').scrollTop = y; }, depart: () => { L.startRun(S, tier, rnd); map(); }, send,
  event: a => {
    const [id, i, r] = a.split('.'), what = EVENTS[id][i][2], run = S.run, from = !r && N.pickFrom(run, what);
    if (what.startsWith('exam-')) { run.pending = { event: id, exam: N.makeExam(S, what.slice(5), rnd) }; save(); return exam(run.pending.exam); }
    if (from) return choose({ sell: '要賣掉哪一樣？', bless: '要供奉哪一樣？', swap: '要換掉哪一樣？', burn: '要燒掉哪一樣？' }[what], from, 'event', a + '.', what === 'bless'); settle(N.act(S, run, what, rnd, r));
  },
  reply: v => reply(v), flip: i => flip(i), lot: () => { const p = S.run.pending, r = !p.lot && N.lot(S.run, rnd); if (!r) return; p.lot = r[0]; p.list = p.list.filter(x => !S.run.relics.includes(x)); again(`${r[0]}：${r[1]}`); },
  ema: () => { const weak = N.weakest(S); open(`<h2>要寫哪個假名？</h2><p>選不熟的最划算。弱點和走音排在前面。</p><div class="chips many">${weak.map(k => `<button data-act="wish" data-arg="${k}" class="${S.k[k].off || L.isWeak(S.k[k]) ? 'weakly' : ''}">${jp(YOKAI[k].kana)}</button>`).join('')}</div>${btn('close', '再想想')}`); },
  wish: k => { if (N.wish(S.run, k)) again(`繪馬寫上了「${YOKAI[k].kana}」`); }, offer: () => choose('要供奉哪一樣？', N.canUp(S.run), 'offerup', '', true), offerup: r => { if (N.offer(S.run, r)) again(`${RELICS[r].name}變強了`); },
  abandon: () => open(`<h2>放棄這一夜？</h2><p>熟練度和妖怪都會留下，只是要重新出發。</p><div class="row">${btn('abandonyes', '放棄')}${btn('close', '再想想', 'main')}</div>`), abandonyes: () => { S.run = null; save(); close(); home(); },
  home: () => { if (B) return open(`<h2>要離開戰鬥嗎？</h2><p>這場戰鬥會重來，已經答過的題目會算進熟練度。</p><div class="row">${btn('leave', '離開')}${btn('close', '繼續打', 'main')}</div>`); close(); home(); },
  leave: () => { if (!B || L.enemy(B).hp <= 0) return close(); // 已經打贏了，讓勝利照常結算
    const run = B.run; if (run.hp < 1) { close(); return run.mode === 'story' ? stageEnd(false, run, []) : finish(false); } if (run === S.run) { run.col--; run.row = run.prev ?? 0; Object.assign(run, B.before); } B = null; busy = false; save(); close(); run.mode === 'story' ? chapters() : home(); },
  shelf: t => { shelf = t; chapters(); }, song, resong: id => song(id, true), become: t => { close(); B.two = null; skill('ta', t); }, reroll: i => { if (!busy && L.reroll(S, B, +i, rnd)) { sfx.tap(); renderAsk(); } },
  codex, savecode, settings, relics, pause, resume, close, copy, detail, team, skill: k => skill(k), key, import: importCode,
  importyes: () => { S = { ...importCode.d, voice: S.voice, sfx: S.sfx }; tier = 0; shelf = L.nextChapter(S) < 0 ? 'kata' : 'hira'; save(); close(); home(); toast('讀取完成。'); },
  wipe: () => open(`<h2>清除所有進度？</h2><p>假名、妖怪和熟練度都會歸零，沒辦法復原。建議先複製存檔碼。</p><div class="row">${btn('wipeyes', '清除')}${btn('close', '取消', 'main')}</div>`), wipeyes: () => { S = L.newSave(); tier = 0; shelf = 'hira'; syncAudio(); save(); close(); home(); },
  toggle: k => { S[k] = S[k] ? 0 : 1; syncAudio(); save(); $(`.switch[data-arg=${k}]`, modal).setAttribute('aria-checked', !!S[k]); },
  node: r => enter(+r), pass: () => done(), relic: r => { const p = S.run.pending; if (p.from !== 'shrine') { N.take(S.run, r); sfx.seal(); return done(); } if (!N.buy(S.run, r)) return; p.list = p.list.filter(x => x !== r); again(`換到${RELICS[r].name}`); }, rest: h => { N.rest(S.run, h); sfx.skill(); done(); },
  say: k => { if (!audio.voice) return toast('發音目前是關閉的，可以在說明設定裡打開。'); say(k); }, sayname: k => { if (!audio.voice) return toast('發音目前是關閉的，可以在說明設定裡打開。'); say(k, true); }, redraw: (_, el) => redraw(el.closest('.glyph')),
  learned: k => { L.learn(S, B.run, k); save(); battle(); intro(YOKAI[k].name, () => ask()); }, answer: v => resolve(v), next: () => { const f = pendingNext; pendingNext = null; f?.(); }, sealnext: () => sealNext(),
  cant: () => { if (busy) return; if (B.q.type === 'listen') B.q.type = 'find'; else B.q.quiet = true; renderAsk(); }, hear: () => audio.voice ? hear() : toast('發音目前是關閉的，可以在說明設定裡打開。'), word: w => audio.voice ? sayWord(w) : toast('發音目前是關閉的，可以在說明設定裡打開。'),
  head: h => { if (busy) return; head = h; sfx.tap(); renderAsk(); }, ride: r => { if (!busy && head) resolve(L.joined(head, r)); }, unknown: () => toast('還沒遇到牠。走到繪卷的那一章就會出現。'),
};
document.addEventListener('pointerdown', unlock, { passive: true }); document.addEventListener('touchend', unlock, { passive: true });
document.addEventListener('click', e => { unlock(); if (e.target === modal && !$('.scroll, .paused', modal)) return close(); const el = e.target.closest('[data-act]'); if (el && !el.disabled) ACT[el.dataset.act](el.dataset.arg, el); });
document.addEventListener('keydown', e => {
  unlock(); if (e.target.matches('textarea, input') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (modal.className) { if (e.key === 'Escape' && !$('.scroll', modal)) $('.paused', modal) ? resume() : close(); return; }
  if (e.key === 'Escape' && canPause()) return pause();
  const main = $('.btn.main', app);
  if (screen === 'battle' && B?.q && !busy) {
    if (/^[0-9]$/.test(e.key) && (B.q.options || B.q.heads)) { const o = B.q.type === 'beat' ? $(`.opt[data-arg="${e.key}"]`) : app.querySelectorAll('.opt')[e.key - 1]; if (o && !o.disabled) o.click(); return; }
    if (B.q.type === 'spell' && /^[a-z]$/i.test(e.key)) return key(e.key.toLowerCase()); if (B.q.type === 'spell' && e.key === 'Backspace') return key('⌫'); if (B.q.type === 'spell' && e.key === 'Enter') { e.preventDefault(); return send(); }
    if (e.key === ' ' && byEar(B.q)) { e.preventDefault(); return hear(); }
  }
  if (screen === 'event exam' && /^[1-8]$/.test(e.key)) { const o = app.querySelectorAll('.opt')[e.key - 1]; if (o && !o.disabled) o.click(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && main && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); main.click(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (B?.run.mode === 'adv') pause(); } else if (B && !busy) paint(); });
home();
