// 遊戲規則（不碰畫面，方便測試）。rnd 一律由外面傳入。
import { ROWS, KEYS, ALL, ALL_ROWS, YOKAI, MOVES, WORDS, PARTS, beats, hira, rom, baseOf, isWord, isYoon, isKata, same, SONGS } from './data.js';
import { EVOLVE } from './evolve.js';
import { SKILLS, BONUS, LOOKALIKE } from './skills.js';
import { STORY } from './story.js';

export const CATCH_AT = 3, SKILL_COST = 4, TEAM_MAX = 3, TIER_MAX = 10, FAST = 5, ADV_MIN = 5;
export const LEVELS = ['', '初見', '熟悉', '熟練', '精通'], NEED = [0, 3, 5, 5], GAP = [0, 2, 3, 7, 14];
export const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
export const shuffle = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const clock = { today: () => Math.floor(Date.now() / 864e5) };

// ── 存檔 ──
// lv 熟練度（也是妖怪等級）、xp 這一級累積、weak 弱點、off 走音還要答對幾題、day 最後練對的日子、mix 最近和它搞混的假名
const blank = () => ({ seen: 0, ok: 0, miss: 0, streak: 0, caught: 0, lv: 0, xp: 0, weak: 0, off: 0, day: 0, mix: [] });
export function newSave() {
  return { v: 2, k: Object.fromEntries(ALL.map(k => [k, blank()])), team: [], ch: {}, tier: 1, nights: 0, wins: 0, intro: 0, voice: 1, sfx: 1, run: null };
}
// 補齊欄位：之後新增假名時，舊存檔會自動多出空白的那幾格
export function normalize(s) { const d = newSave(); return { ...d, ...s, v: 2, k: Object.fromEntries(ALL.map(k => [k, { ...blank(), ...s.k?.[k] }])), team: (s.team || []).filter(k => KEYS.includes(k)), run: s.run ? { ...newRun(6, 'adv'), ...s.run } : null }; }
// 試玩版（v1）的進度換成新格式
export function migrate(old) {
  const s = normalize(old), day = clock.today();
  for (const k of KEYS) { const r = s.k[k]; if (!r.seen) continue; r.lv = r.caught ? r.ok >= 10 && r.streak >= 5 ? 3 : 2 : 1; r.day = day; }
  if (s.k.ke.seen) { s.k.ke.weak = 6; s.k.ke.lv = Math.min(2, s.k.ke.lv); } // 試玩回饋：け 最容易忘
  for (const row of ROWS) { const st = stages(row), n = st.filter(x => x.keys && x.keys.every(k => s.k[k].seen)).length; if (n) s.ch[row.id] = row.keys.every(k => s.k[k].caught) ? st.length : n; }
  if (s.run) s.run = s.run.map && seenKeys(s).length >= ADV_MIN ? { ...newRun(6, 'adv'), ...s.run, d: 1 } : null;
  return s;
}
export const seenKeys = s => ALL.filter(k => s.k[k].seen);
// 冒險用的：片假名學到 3 個以上才加進來，不然選項湊不齊
export const usable = s => { const ks = seenKeys(s), few = ks.filter(k => isKata(k) && !isWord(k)).length < 3; return few ? ks.filter(k => !isKata(k)) : ks; };
export const seenKana = s => usable(s).filter(k => !isWord(k)); // 有單音的，連唸和怪談用
export const caughtKeys = s => KEYS.filter(k => s.k[k].caught);
// 太久沒練的假名會走音
export function detune(s) { const t = clock.today(); for (const k of ALL) { const r = s.k[k]; if (r.seen && !r.off && t - r.day > GAP[r.lv]) r.off = 2; } }
export const offKeys = s => ALL.filter(k => s.k[k].off);
export const isWeak = r => r.weak >= 3;
const SLOW = .7; // 用掉七成以上的時間才答對，還不算熟，弱點分數不減
const blur = (r, x) => { r.mix = [x, ...r.mix.filter(t => t !== x)].slice(0, 3); };
// 記一次對錯。答錯 +2；選成別的假名時，學過的那個也 +1，兩個字互相記成容易搞混
function note(s, k, val, slow) {
  if (isKata(k) && val && !isKata(val)) val = 'x' + val; // 自己拼錯時打的是拼音，算到片假名那邊
  const r = s.k[k], g = isWord(val) ? null : s.k[val];
  if (val === k) { r.ok++; r.streak++; if (!slow) r.weak = Math.max(0, r.weak - 1); if (r.streak >= 5) r.mix = []; return; }
  r.miss++; r.streak = 0; r.weak = Math.min(6, r.weak + 2); if (g?.seen) { g.weak = Math.min(6, g.weak + 1); blur(r, val); blur(g, k); }
}
// 進化：打贏片假名那一章的首領；特性要片假名練到「熟悉」才有。回傳片假名的熟練度，沒有就是 0
export const evolved = (s, k) => !!s.k['x' + k]?.caught;
export const evo = (s, k) => EVOLVE[k] && evolved(s, k) && s.k['x' + k].lv > 1 ? s.k['x' + k].lv : 0;
export const power = r => r.lv < 2 ? 0 : Math.max(2, r.lv - (r.off ? 1 : 0));

// ── 主線：一行一章，先分批認識，再小戰鬥，最後是章末首領 ──
export function stages(row) {
  if (row.sets) return [...row.sets.map(keys => ({ type: 'learn', keys })), { type: 'drill' }, { type: 'boss' }];
  const n = row.keys.length, cut = n > 3 ? Math.floor(n / 2) : n, learn = row.by ? Array.from({ length: n / row.by }, (_, i) => row.keys.slice(i * row.by, (i + 1) * row.by)) : [row.keys.slice(0, cut), row.keys.slice(cut)].filter(a => a.length);
  return [...learn.map(keys => ({ type: 'learn', keys })), { type: 'drill' }, { type: 'boss' }];
}
export const cleared = (s, row) => s.ch[row.id] || 0;
export const chapterDone = (s, row) => cleared(s, row) >= stages(row).length;
const DAKU = ['g', 'z', 'd', 'b', 'p'];
export const chapterOpen = (s, i) => ALL_ROWS[i].sets ? ALL_ROWS.every(r => !(r.kata && !r.sets || DAKU.includes(r.id)) || chapterDone(s, r)) : ALL_ROWS[i].kata ? kataLeft(s, ALL_ROWS[i]).length === 0 : i === 0 || chapterDone(s, ROWS[i - 1]);
// 片假名那一行要等同一行的平假名都練到「熟悉」；回傳還沒到的
export const kataLeft = (s, row) => row.sets ? [] : row.keys.map(k => YOKAI[k].kata).filter(k => s.k[k].lv < 2);
export const nextChapter = s => ROWS.findIndex(r => !chapterDone(s, r));
export const bossKey = row => STORY[row.id]?.boss ?? row.keys[row.keys.length - 1];

// 章末首領：多半是這一行的妖怪，第 22 章是鵺
export const bossOf = row => { const f = STORY[row.id]?.foe, key = bossKey(row); return f || { name: YOKAI[key].name, art: key === 'n' ? 'boss_n' : key, hp: key === 'n' ? 64 : 44, key }; };
const newRun = (hp, mode) => ({ mode, hp, max: hp, atk: 0, relics: [], charge: {}, ok: 0, miss: 0, learned: [], caught: [], up: [], tuned: [], pending: null, slow: 0, combo: 0, coins: 0, plus: [], told: [], ema: null, next: {}, later: [], solo: false, child: 0, bean: 0, half: false, trial: 0, debt: 0, gourd: false });
export const rl = (run, id) => run.relics.includes(id) ? run.plus.includes(id) ? 2 : 1 : 0; // 御守等級：0 沒有、1 有、2 供奉過
export function startStage(s, ch, stage) { const run = newRun(6 + bonus(s.team).hp, 'story'); run.ch = ch; run.stage = stage; return run; }
// 歌名首領：打贏前面那一章才會出現，要依序唱出歌名才會倒下
export const songOpen = (s, g) => chapterDone(s, ALL_ROWS.find(r => r.id === g.after)) && g.keys.every(k => s.k[k].seen);
export const songDone = (s, g) => !!s.ch[g.id];
export function startSong(s, id) { const g = SONGS.find(x => x.id === id), run = startStage(s, ALL_ROWS.findIndex(r => r.id === g.after), 0); run.song = id; return run; }
export const songOf = run => SONGS.find(g => g.id === run.song);
export function winStage(s, run) { const row = ALL_ROWS[run.ch], first = cleared(s, row) <= run.stage; if (first) s.ch[row.id] = run.stage + 1; return { first, chapter: first && chapterDone(s, row) }; }

// ── 冒險：每次隨機的夜路 ──
export const canAdventure = s => seenKeys(s).length >= ADV_MIN;
export function makeMap(rnd) {
  const cols = [
    Array(rnd() < .5 ? 2 : 3).fill('battle'),
    shuffle(['battle', 'battle', 'event'], rnd),
    shuffle(['shrine', 'rest', 'battle', 'event'], rnd).slice(0, 3),
    shuffle(rnd() < .5 ? ['battle', 'elite'] : ['battle', 'elite', 'battle'], rnd),
    ['event', 'event'], // 整站都是怪談，每一夜至少遇到一次
    shuffle(['battle', 'event', 'elite', 'battle'], rnd).slice(0, 3),
    shuffle(['rest', 'shrine'], rnd),
    ['boss'],
  ];
  const twin = shuffle(['exam', 'tale'], rnd);
  return cols.map((c, i) => c.map((type, r) => {
    const next = cols[i + 1]; if (!next) return { type, to: [] };
    const at = c.length === 1 ? 0 : r / (c.length - 1) * (next.length - 1);
    const to = new Set([Math.floor(at), Math.ceil(at)]);
    if (to.size === 1 && next.length > 1) to.add(Math.max(0, Math.min(next.length - 1, at + (r === 0 ? 1 : -1))));
    return { type, to: [...to].sort(), ...(type === 'event' ? { kind: c.every(t => t === 'event') ? twin[r] : rnd() < .5 ? 'exam' : 'tale' } : {}) }; // 怪談分會考字的和不考的
  }));
}
export function startRun(s, d, rnd) { s.nights++; s.run = { ...newRun(6 + bonus(s.team).hp, 'adv'), d, map: makeMap(rnd), col: -1, row: 0 };
  for (const col of s.run.map) for (const n of col) if (FOES[n.type]) n.keys = draw(s, usable(s), FOES[n.type], rnd); // 地圖上先看得到會遇到誰
  return s.run;
}
const FOES = { battle: 2, elite: 1 };
export const reachable = run => run.col < 0 ? run.map[0].map((_, i) => i) : run.map[run.col][run.row].to;
export function winRun(s) { s.wins++; const up = s.run.d === s.tier && s.tier < TIER_MAX; if (up) s.tier++; return up; }

// 同一行的夥伴湊在一起有加成
export function bonus(team) {
  const b = { hp: 0, atk: 0, time: 0, charge: 0, shield: 0 };
  for (const r of ROWS) { const n = team.filter(k => YOKAI[k].row === r.id).length; if (n > 1) b[BONUS[r.id][0]] += n - 1; }
  return b;
}

// 每題幾秒：8 秒起，每升一重少 0.6 秒，最短 3 秒。自己拼的題目多 1.5 秒
export const baseLimit = d => Math.max(3, Math.round((8 - .6 * (d - 1)) * 10) / 10);
export function limitOf(s, b) {
  const { run, q } = b; if (run.mode !== 'adv' || b.sleep || q.free) return 0;
  let t = baseLimit(run.d) + run.slow + bonus(s.team).time + rl(run, 'suna') - (rl(run, 'yoto') ? 1 : 0) + (q.type === 'spell' ? 1.5 : q.word || q.type === 'join' ? 2 : 0) - (b.hurry || 0) + (b.bank || 0);
  if (q.seq) t *= 1 + .7 * (q.seq.length - 1);
  return Math.max(2.5, q.rush ? t * .6 : t);
}

// ── 戰鬥 ──
const need = r => 1 + (4 - r.lv) * .8 + r.weak * .9 + (r.off ? 3 : 0);
export function weighted(keys, w, rnd) { let t = keys.reduce((a, k) => a + w(k), 0) * rnd(); for (const k of keys) if ((t -= w(k)) <= 0) return k; return keys[keys.length - 1]; }
export function draw(s, from, n, rnd) { const out = []; while (out.length < n) { const left = from.filter(k => !out.includes(k)); if (!left.length) break; out.push(weighted(left, k => need(s.k[k]), rnd)); } return out; }

const MOVESET = d => ['fog', 'chain', ...(d > 1 ? ['claw', 'rush'] : []), ...(d > 3 ? ['drain'] : [])];
const foe = (hp, cd, moves, more) => ({ hp, max: hp, ...(cd ? { cd, cdMax: cd, moves, mi: 0 } : {}), ...more });
export function makeWaves(s, run, type, rnd, keys) {
  if (run.song) { const g = songOf(run); return [foe(g.hp, 4, ['chain', 'claw', 'fog', 'claw'], { boss: true, art: g.art, name: g.name, title: g.keys })]; }
  if (run.mode === 'story') {
    const row = ALL_ROWS[run.ch], st = stages(row)[run.stage];
    if (st.type === 'learn') return st.keys.map(key => foe(9, 0, null, { key }));
    if (st.type === 'drill') return (row.keys.length < 3 ? Array(3).fill(row.keys[0]) : draw(s, row.keys, 3, rnd)).map(key => foe(12, 0, null, { key }));
    const f = bossOf(row), last = f.hp > 44; return [foe(f.hp, 4, last ? ['fog', 'chain', 'claw', 'drain'] : ['fog', 'chain', 'claw'], { key: f.key, name: f.name, boss: true, last, art: f.art })];
  }
  const d = run.d, pool = usable(s);
  if (type === 'boss') return [foe(75 + d * 24, d > 8 ? 2 : 3, ['chain', 'claw', 'fog', ...(d > 1 ? ['rush', 'claw'] : []), ...(d > 2 ? ['drain'] : [])], { boss: true, art: 'boss' })];
  if (type === 'elite') return (keys || draw(s, pool, 1, rnd)).map(key => foe(44 + d * 10, d > 8 ? 2 : 3, shuffle(['claw', ...shuffle(MOVESET(d).filter(m => m !== 'claw'), rnd).slice(0, 2)], rnd), { key, elite: true }));
  return (keys || draw(s, pool, 2, rnd)).map(key => foe(18 + d * 6, d > 4 ? 3 : 4, shuffle(MOVESET(d), rnd).slice(0, 2), { key }));
}
// 把效果排給接下來幾場，同一場的會加在一起
const join = (a, b) => { for (const k in b) a[k] = (a[k] || 0) + b[k]; return a; };
export const soon = (run, ...list) => list.forEach((o, i) => { run.later[i] = join({ ...run.later[i] }, o); });
export function startBattle(s, run, type, rnd, keys) {
  const before = { combo: run.combo, next: run.next, later: [...run.later], solo: run.solo }, solo = run.solo && type === 'battle'; if (solo) { run.solo = false; keys = (keys || draw(s, seenKeys(s), 1, rnd)).slice(0, 1); }
  const bo = bonus(s.team), c = bo.charge + rl(run, 'magatama'), combo = run.combo, nx = join({ ...run.next }, run.later.shift()); run.combo = 0; run.next = {};
  if (c) for (const k of s.team) charge(run, k, c);
  const b = { run, type, waves: makeWaves(s, run, type, rnd, keys), asked: 0, quick: 0, missed: 0, i: 0, combo, shield: bo.shield + (nx.shield || 0), mult: 1, fog: 0, rush: false, chain: 0, sung: [], uses: {}, next: [], best: combo, clap: 0, mute: nx.deaf || 0, free: nx.free || 0, shoes: rl(run, 'waraji'), greed: rl(run, 'donyoku') > 0, bell: rl(run, 'furin'), retry: [], last: null, q: null, before, solo, team: s.team, keep: run.keep?.n > 0 ? { ...run.keep } : null || null, dmg: nx.dmg || 0, hurry: nx.hurry || 0, dog: nx.dog, mercy: nx.mercy || 0 };
  if (nx.freeze) for (const e of b.waves) if (e.cdMax) e.cd += nx.freeze;
  for (const e of b.waves) { if (e.cdMax && nx.hasty) { e.cdMax = Math.max(2, e.cdMax - 1); e.cd = Math.max(1, e.cd - 1); } if (e.cdMax && nx.late) { e.cdMax++; e.cd++; } if (nx.weaken) e.hp = e.max = Math.ceil(e.max * .75); }
  return b;
}
export const enemy = b => b.waves[b.i];
export const nextMove = e => e.cdMax ? e.moves[e.mi % e.moves.length] : null;
const charge = (run, k, n) => { run.charge[k] = Math.max(0, Math.min(fullOf(k), (run.charge[k] || 0) + n)); };

// 見到新的假名：標記為學過
export function learn(s, run, k) { for (const t of YOKAI[k].kin || [k]) { const r = s.k[t]; if (r.seen) continue; r.seen = 1; r.lv = 1; r.day = clock.today(); run.learned.push(t); } }

const TWIN = ['xhe', 'xbe', 'xpe', 'xri']; // ヘ、リ 和平假名長得一樣，不考配對
const sameScript = (a, b) => isKata(a) === isKata(b);
export function makeOptions(s, k, rnd, { type = 'read', known = false } = {}) {
  const rowOf = ALL_ROWS.find(r => r.id === YOKAI[k].row).keys, all = ALL.filter(x => x !== k && sameScript(x, k) && !isWord(x) && !same(k, x, type !== 'find') && !(k === 'xbar' && /^x[aiueo]$/.test(x)) && (s.k[x].seen || !YOKAI[x].base || YOKAI[x].row === YOKAI[k].row)), seen = all.filter(x => s.k[x].seen);
  const score = x => (s.k[x].seen ? 4 : 0) + (LOOKALIKE[k]?.has(x) ? s.k[k].lv > 1 ? 4 : 2 : 0) + (s.k[k].mix.includes(x) ? 5 : 0) + (rowOf.includes(x) ? 1.5 : 0) + rnd() * 3;
  return shuffle([k, ...(known && seen.length >= 2 ? seen : all).map(x => [score(x), x]).sort((a, b) => b[0] - a[0]).filter(([, x], i, a) => !a.slice(0, i).some(([, t]) => rom(t) === rom(x))).slice(0, 3).map(x => x[1])], rnd);
}

function pickKey(s, b, rnd) {
  if (b.redo) return b.redo.k;
  if (b.next.length) return b.next.shift();
  const e = enemy(b), pool = b.run.mode === 'adv' ? usable(s) : seenKeys(s), c = pool.filter(x => x !== b.last), from = c.length ? c : pool, w = k => need(s.k[k]);
  for (const r of b.retry) r.wait--;
  if (b.run.ema && b.run.ema.k !== b.last && pool.includes(b.run.ema.k) && rnd() < .18) return b.run.ema.k; // 繪馬許願的字更常出現
  const due = b.retry.findIndex(r => r.wait <= 0);
  if (due >= 0 && (b.retry[due].k !== b.last || pool.length === 1)) return b.retry.splice(due, 1)[0].k;
  if (b.run.mode === 'adv') return e.key && e.key !== b.last && rnd() < .3 ? e.key : weighted(from, w, rnd);
  // 主線以這一行為主，混一點舊的；首領舊的比較多
  if (!e.boss && e.key !== b.last && rnd() < .5) return e.key;
  const mine = e.title || ALL_ROWS[b.run.ch].keys, row = from.filter(k => mine.includes(k)), old = from.filter(k => !row.includes(k) && sameScript(k, mine[0]));
  if (!row.length && !old.length) return weighted(from, w, rnd); // 第一個片假名：先穿插平假名
  return weighted(row.length && (!old.length || rnd() < (e.boss ? .55 : .8)) ? row : old, w, rnd);
}
// 單字題：打拍子數有幾拍，或聽聲音分辨長短。只用全部學過的假名
export const wordsFor = (s, k) => WORDS.filter(x => x.k === k && PARTS[x.w].every(p => p === k || s.k[p].seen));
export function wordQuestion(s, k, type, rnd, last) {
  const can = wordsFor(s, k), left = can.filter(x => x.w !== last), word = pick(left.length ? left : can, rnd), n = beats(word.w).length;
  if (type === 'beat') { const from = Math.max(1, n - Math.floor(rnd() * 4)); return { type, word, right: String(n), options: [0, 1, 2, 3].map(i => String(from + i)) }; }
  return { type, word, right: word.w, options: shuffle([word.w, ...word.x], rnd) };
}
// 拼合體：先選大的字，再選小的 ゃゅょ
const HEADS = KEYS.filter(k => KEYS.some(y => YOKAI[y].head === k));
export const joined = (head, ride) => KEYS.find(k => YOKAI[k].head === head && YOKAI[k].ride === ride);
const headsFor = (s, k, rnd) => { const h = YOKAI[k].head, near = HEADS.filter(x => x !== h && !same(x, h)).map(x => [(LOOKALIKE[h]?.has(x) ? 3 : 0) + (s.k[joined(x, 'ya')].seen ? 2 : 0) + rnd() * 3, x]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]); return shuffle([h, ...near], rnd); };
function typeOf(s, b, k, rnd) {
  if (isWord(k)) return rnd() < .5 ? 'beat' : 'pair'; if (isYoon(k) && s.k[k].streak >= 1 && rnd() < .35) return 'join';
  const r = s.k[k], lv = Math.max(1, r.lv - (r.off ? 1 : 0)), x = rnd();
  if (isKata(k)) { // 片假名多一種題型：和平假名配對。kpair 看平假名選片假名，kpair2 反過來
    const two = TWIN.includes(k) ? 'read' : rnd() < .5 ? 'kpair' : 'kpair2';
    if (b.run.mode === 'story') return r.streak < 1 ? x < .35 ? two : 'read' : x < .35 ? 'listen' : x < .75 ? two : 'read';
    return lv >= 3 ? x < .6 ? 'spell' : x < .85 ? 'listen' : two : lv === 2 ? x < .4 ? 'listen' : x < .7 ? two : 'read' : x < .4 ? two : 'read';
  }
  if (b.run.mode === 'story') return r.streak >= 1 && x < (enemy(b).boss ? .5 : .4) ? 'listen' : 'read';
  return lv >= 3 ? x < .7 ? 'spell' : 'listen' : lv === 2 ? x < .5 ? 'listen' : 'read' : 'read';
}
export function nextQuestion(s, b, rnd) {
  const { title, hp } = enemy(b); if (title && hp <= 1) { const k = b.last = title[0]; return b.q = { k, type: 'title', seq: title, at: 0, cut: [], fog: false, rush: false, plus: 0, options: makeOptions(s, k, rnd, { type: 'listen' }) }; } // 歌名首領剩一口氣時，要唱出整個歌名
  const redo = b.redo, easy = b.retry.filter(r => r.easy).map(r => r.k), peeked = !redo && b.next.length > 0, k = pickKey(s, b, rnd), q = makeQuestion(s, b, k, rnd); if (peeked) { q.plus = b.peek; } if (redo) { q.plus = redo.d; b.redo = null; } if (!b.next.length) b.reroll = 0;
  if (b.chain && !isWord(k) && seenKana(s).length > b.chain) { // 連唸：一次好幾個，中途錯就停
    q.type = 'read'; q.at = 0; q.seq = [k, ...draw(s, seenKana(s).filter(x => x !== k), b.chain - 1, rnd)]; q.heads = undefined; q.song = b.song; q.lull = b.song ? b.lull : 0; b.chain = 0; b.song = undefined;
  }
  q.rush = b.rush && rl(b.run, 'chochin') < 2; b.rush = false; if (b.shoes) { b.shoes--; q.free = true; q.plus += 5; } if (b.free) { b.free--; q.free = true; }
  if (b.fog && !q.word && q.type !== 'join') { b.fog--; if (!rl(b.run, 'chochin')) { q.fog = true; if (q.type === 'listen') q.type = 'read'; } }
  if ((peeked || b.hint) && spoiled(b, q)) { q.type = 'read'; q.heads = undefined; q.quiet = false; } // 看過答案的字就不考聽音
  setOptions(s, b, q, rnd); if (easy.includes(k) && !b.retry.some(r => r.k === k && r.easy)) ease(q, rnd); smoke(b, q, rnd); return q;
}
const spoiled = (b, q) => ['listen', 'join', 'find', 'kpair', ...(b.hint ? ['kpair2'] : [])].includes(q.type);
function setOptions(s, b, q, rnd) { if (!q.word) q.options = q.type === 'spell' || q.type === 'join' ? null : makeOptions(s, q.k, rnd, { type: q.type, known: b.run.mode === 'adv' }); }
function makeQuestion(s, b, k, rnd) {
  let type = typeOf(s, b, k, rnd); if (type === 'listen' && !s.voice) type = 'find'; b.last = k; const q = b.q = { k, type, cut: [], fog: false, rush: false, plus: 0 };
  if (isWord(k)) { Object.assign(q, wordQuestion(s, k, type, rnd, b.word)); b.word = q.word.w; } else if (type === 'join') q.heads = headsFor(s, k, rnd);
  if ((q.word || q.heads) && !s.voice) q.quiet = true; return q; // 沒有聲音時改看字
}
// 刪掉一個錯的選項，要拼的題目給第一個字母
function ease(q, rnd) {
  const from = q.options || q.heads, keep = q.options ? q.right || q.k : YOKAI[q.k].head;
  if (from) { const c = from.filter(x => x !== keep && !q.cut.includes(x)); if (c.length < 2) return false; q.cut = [...q.cut, pick(c, rnd)]; } else if (rom(q.k).length > 1 && !q.lead) q.lead = rom(q.k)[0]; else return false;
  return true;
}
function smoke(b, q, rnd) { if (!b.smoke || q.cut.length || q.lead || !ease(q, rnd)) return; q.plus += b.haze || 0; b.smoke--; }

// 拼字：平文式和訓令式都算對，を 打 o 也算
const ALT = { shi: ['si'], chi: ['ti'], tsu: ['tu'], fu: ['hu'], wo: ['o'], n: ['nn'], ji: ['zi'], di: ['ji', 'zi'], du: ['zu'] };
for (const [c, ...alt] of [['sh', 'sy'], ['j', 'jy', 'zy'], ['ch', 'ty', 'cy']]) for (const v of 'auo') ALT[c + v] = alt.map(a => a + v);
export const spellOk = (k, t) => (k = hira(k), t === k || !!ALT[k]?.includes(t));

export const heal = (run, n) => { if (rl(run, 'mekura') === 1) n = Math.ceil(n / 2); const h = Math.min(run.max, run.hp + n) - run.hp; run.hp += h; return h; };
function strike(b, dmg, ev, kind) { const e = enemy(b); e.hp = Math.max(e.title && !e.sung ? 1 : 0, e.hp - dmg); ev.push({ t: 'hit', dmg, kind }); }
function hurt(b, ev, why) {
  const run = b.run; if (b.shield) { b.shield--; ev.push({ t: 'block' }); if (b.thorn) strike(b, b.thorn, ev, 'burn'); return; }
  const web = enemy(b).web; if (why === 'miss' && web?.silk) { web.silk = false; return ev.push({ t: 'say', text: '絲線擋住了' }); }
  if (why === 'miss' && b.mercy) { b.mercy--; return ev.push({ t: 'say', text: '送行犬護住了你' }); }
  let n = why === 'cd' && run.d > 6 ? 2 : 1; // 七重以上，襲擊扣 2 點
  if (why === 'miss' && b.greed) { b.greed = false; n++; }
  run.hp = Math.max(0, run.hp - n); ev.push({ t: 'hurt', why, n });
  if (!run.hp && b.nine) { run.hp = b.nine; b.nine = 0; ev.push({ t: 'say', text: '還有一條命' }); if (b.revive) for (const k of b.team) if (k !== 'ne') charge(run, k, 99); }
  if (!run.hp && run.gourd) { run.hp = 1; run.gourd = false; ev.push({ t: 'say', text: '葫蘆裡的酒救了你' }); }
  if (rl(run, 'kagami')) strike(b, 3 * rl(run, 'kagami'), ev, 'mirror'); if (b.hate) { strike(b, b.hate, ev, 'burn'); b.hate = 0; if (b.ember) enemy(b).ember = { n: 3, d: b.ember }; }
}
function move(s, b, ev) {
  const e = enemy(b), m = nextMove(e); e.mi++; e.cd = e.cdMax; ev.push({ t: 'move', m });
  if (b.mute) { b.mute = 0; return ev.push({ t: 'say', text: '沒聽見' }); }
  if (e.wall) return ev.push({ t: 'say', text: '撞牆了' });
  if (e.sand) { strike(b, e.sand, ev, 'skill'); e.sand = 0; if (e.daze) e.cd += 2; return ev.push({ t: 'say', text: '打中自己' }); }
  if (b.umbrella && ['fog', 'rush', 'drain'].includes(m)) { strike(b, b.umbrella, ev, 'skill'); return ev.push({ t: 'say', text: '傘擋下了' }); }
  if (m === 'claw' && b.parasol) { b.parasol = 0; return ev.push({ t: 'say', text: '傘擋下了' }); }
  if (m === 'claw') hurt(b, ev, 'cd'); else if (m === 'fog') b.fog = 2; else if (m === 'chain') { const n = (b.run.d > 3 || e.last ? 3 : 2) - (e.short ? 1 : 0); if (n > 1) b.chain ||= n; else ev.push({ t: 'say', text: '拉住了' }); } else if (m === 'rush') { if (b.run.mode === 'adv') b.rush = true; } else for (const k of s.team) charge(b.run, k, -2);
}
// 每題結束後結算持續傷害
function linger(b, ev, dealt, ok) {
  const e = enemy(b), burn = n => { if (e.hp > 0 && n > 0) strike(b, n, ev, 'burn'); };
  const more = rl(b.run, 'onmyo'); if (e.fox) burn(e.fox.reduce((a, n) => a + n, 0) + more);
  if (e.fumes) { burn(Math.max(1, Math.round(e.max * e.fumes.p / 100)) + more); if (!--e.fumes.n) { if (e.fumes.end && e.hp > 0 && e.hp < e.max * .1) { strike(b, e.hp, ev, 'burn'); ev.push({ t: 'say', text: '被山氣吞沒' }); } e.fumes = null; } }
  if (e.ember) { burn(e.ember.d + more); if (!--e.ember.n) e.ember = null; }
  if (e.feet) { burn(++e.feet.i + more); if (!--e.feet.n) e.feet = null; }
  if (e.ice) { if (!ok) { e.ice = null; ev.push({ t: 'say', text: '冰融化了' }); } else if (!--e.ice.n) { burn(e.ice.d); e.ice = null; } }
  if (e.web) { e.web.sum += dealt; if (!--e.web.n) { burn(Math.round(e.web.sum * e.web.p / 100)); e.web = null; } }
}

// 記錄一個假名的對錯與熟練度；冒險才會升級，一局最多升一級
function grade(s, b, k, val, used, ev) {
  const r = s.k[k], run = b.run, lim = limitOf(s, b); note(s, k, val, lim > 0 && used > lim * SLOW);
  if (val !== k) { run.miss++; r.xp = Math.max(0, r.xp - 1); b.retry.push({ k, wait: 2 }); return; }
  run.ok++; if (b.hint?.wise) r.weak = Math.max(0, r.weak - 1);
  if (r.off) { if (--r.off) return; run.tuned.push(k); ev.push({ t: 'tuned', k }); }
  r.day = clock.today(); if (run.mode !== 'adv' || r.lv > 3) return;
  if (r.lv < 3 || (b.q.type === 'spell' || b.q.word) && used <= FAST) r.xp = Math.min(NEED[r.lv], r.xp + 1);
  if (r.xp >= NEED[r.lv] && !run.up.includes(k)) { r.lv++; r.xp = 0; run.up.push(k); ev.push({ t: 'up', k, lv: r.lv }); }
}

// 回答一題，val 是 null 代表時間到。回傳要播放的事件；連唸還沒唸完時 partial 為真，可以再答一次時 again 為真
export function answer(s, b, val, rnd, used = 0) {
  const run = b.run, q = b.q, { k } = q, ev = []; if (q.right && val === q.right) val = k; const ok = val === k, special = isWeak(s.k[k]) || s.k[k].off;
  if (!q.graded) grade(s, b, k, val, used, ev); // 再答一次的題目只記第一次的對錯
  if (!ok && val !== null && b.again && !q.graded) { q.graded = true; if (q.options) q.cut = [...q.cut, val]; else if (q.heads && YOKAI[val] && YOKAI[val].head !== YOKAI[k].head) q.cut = [...q.cut, YOKAI[val].head]; if (b.palm) ease(q, rnd); ev.push({ t: 'say', text: '再答一次' }); return { ok, ev, again: true }; }
  const fresh = ok && !b.sung.includes(k); if (fresh) b.sung.push(k);
  if (ok && run.ema?.k === k) { if (run.ema.got < 10) { run.ema.got++; run.coins++; } }
  if (ok && q.seq && q.at < q.seq.length - 1) { q.at++; q.graded = false; q.k = b.last = q.seq[q.at]; q.cut = []; q.options = makeOptions(s, q.k, rnd, { type: q.type === 'title' ? 'listen' : 'read', known: run.mode === 'adv' }); return { ok, ev, partial: true }; }
  if (q.type === 'title') { const e = enemy(b); if (ok) e.sung = true; else { e.hp = Math.min(e.max, e.hp + 10); ev.push({ t: 'say', text: '歌名斷掉了' }); } }
  let dealt = 0; b.asked++; if (!ok || q.graded) b.missed++;
  if (ok) {
    b.combo++; b.best = Math.max(b.best, b.combo); const lim = limitOf(s, b), quick = lim > 0 && used <= lim / 2;
    if (quick) b.quick++;
    let x = b.mult * (b.fast && used <= 4 ? 2 : 1) * (q.song || 1), dmg = 2 + run.atk + b.dmg + bonus(s.team).atk + rl(run, 'hannya') + [0, 4, 6][rl(run, 'yoto')] + Math.min([5, 8, 12][rl(run, 'tengu')], Math.floor(b.combo / (rl(run, 'tengu') ? 2 : 3))) + (quick ? 1 : 0) + (special ? [0, 4, 7][rl(run, 'fude')] : 0) + (fresh ? [0, 3, 5][rl(run, 'kyokan')] : 0) + (run.ema?.k === k ? 3 : 0) + b.clap; b.clap = 0;
    if (rl(run, 'haisui') && run.hp <= rl(run, 'haisui') + 1) x *= 2;
    if (b.crit && rnd() * 100 < b.crit) { x *= 2; if (b.insight) for (const t of s.team) if (power(s.k[t])) charge(run, t, 1); ev.push({ t: 'say', text: '要害！' }); }
    dmg = (dmg + (q.seq ? 3 * (q.seq.length - 1) : 0)) * Math.min(6, x) + q.plus + (b.hint ? b.hint.d : 0) + (b.bite ? b.bite.d : 0) + (enemy(b).wrap ? enemy(b).wrap.d : 0); const big = b.mult > 1; b.mult = 1;
    if (rl(run, 'taiko') && b.combo % 3 === 0) dmg += [0, 3, 5][rl(run, 'taiko')];
    if (rl(run, 'idaten') && used <= rl(run, 'idaten') + 2) dmg += Math.floor(dmg / 2);
    if (q.seq && rl(run, 'kagura')) for (const t of s.team) if (power(s.k[t])) charge(run, t, 1 + rl(run, 'kagura'));
    for (const t of s.team) if (power(s.k[t])) { let n = b.feast ? 2 : 1; const room = fullOf(t) - (run.charge[t] || 0); charge(run, t, n); n -= Math.max(0, room); if (b.feast && b.share && n > 0) { const poor = s.team.filter(u => u !== t && power(s.k[u]) && (run.charge[u] || 0) < fullOf(u))[0]; if (poor) charge(run, poor, n); } }
    const over = dmg - enemy(b).hp, after = b.waves[b.i + 1]; if (big && b.spill && over > 0 && after) after.hp = Math.max(1, after.hp - over);
    if (b.bolt && (quick || !lim && used <= FAST)) dmg += b.bolt; if (enemy(b).wall && enemy(b).rock) enemy(b).rock.n++;
    b.bank = b.fast && b.save && lim ? Math.min(3, Math.max(0, lim - used)) : 0;
    ev.push({ t: 'ok', k, quick }); strike(b, dmg, ev, 'attack'); dealt = dmg;
  } else {
    ev.push({ t: 'miss', k }); b.bank = 0; if (q.seq && q.lull && q.at) strike(b, q.at * q.lull, ev, 'skill'); if (b.safe && b.reask) b.redo = { k, d: b.reask }; if (b.bite) b.bite.all = false; if (run.child && !--run.child) ev.push({ t: 'say', text: '座敷童子走了' });
    if (b.keep) { strike(b, b.keep.d, ev, 'skill'); if (!--b.keep.n) b.keep = null; ev.push({ t: 'say', text: '連擊還在' }); } else if (b.bell) { b.bell--; ev.push({ t: 'bell' }); } else { b.combo = b.soft ? Math.floor(b.combo / 2) : 0; b.soft = 0; }
    if (b.safe || b.sleep && b.dream) ev.push({ t: 'say', text: '沒有受傷' }); else hurt(b, ev, 'miss');
  }
  const e = enemy(b), frozen = e.ice?.hold && ok; b.bolt = 0; linger(b, ev, dealt, ok);
  if (e.cdMax && !frozen && e.hp > 0 && run.hp > 0 && !b.sleep && --e.cd <= 0) move(s, b, ev);
  for (const t of ['fast', 'again', 'safe', 'feast', 'sleep']) if (b[t]) b[t]--; if (b.bite?.n === 1 && b.bite.all && e.hp > 0) { strike(b, 8 * b.bite.d, ev, 'skill'); ev.push({ t: 'say', text: '八頭齊咬！' }); }
  for (const t of ['hint', 'bite']) if (b[t] && !--b[t].n) b[t] = null; if (e.wrap && !--e.wrap.n) e.wrap = null; if (e.wall && !--e.wall && e.rock?.n) { if (e.hp > 0) strike(b, e.rock.n * e.rock.d, ev, 'skill'); e.rock = null; }
  return { ok, ev, ...outcome(b) };
}
export function outcome(b) {
  const e = enemy(b); if (e.hp <= 0 && e.tofu) { const half = rl(b.run, 'mekura') === 1 ? Math.ceil(e.tofu / 2) : e.tofu, got = heal(b.run, e.tofu), more = b.run.hp === b.run.max ? half - got : 0; if (e.change && more > 0 && b.run.mode === 'adv') gain(b.run, 3 * more); e.tofu = 0; }
  if (e.hp <= 0) { if (b.run.hp < 1) b.run.hp = 1; } // 同歸於盡時，留你一口氣
  if (e.hp <= 0) return { down: true, won: b.i === b.waves.length - 1, lost: false };
  return { down: false, won: false, lost: b.run.hp <= 0 };
}
export function nextWave(b) { const { feet } = enemy(b); b.i++; if (feet?.on) enemy(b).feet = feet; b.fog = 0; b.rush = false; if (!b.song) b.chain = 0; }

export const fullOf = k => SKILLS[k].cost || SKILL_COST; // 要答對幾題才能用
export const costOf = (b, k) => Math.max(1, fullOf(k) - (b.bell3 && baseOf(k) !== 'ri' ? 1 : 0) - (rl(b.run, 'kehai') ? 1 : 0));
export const canSkill = (s, b, k) => power(s.k[k]) > 0 && (b.run.charge[k] || 0) >= costOf(b, k) && enemy(b).hp > 0 && !!b.q && !SKILLS[k].idle?.(b, enemy(b));
export function useSkill(s, b, k, rnd, as) { // as：狸進化後，由你挑要變成誰
  if (!canSkill(s, b, k)) return null;
  const ev = [], echo = baseOf(k) !== 'ko' && b.echo; b.run.charge[k] = 0; cast(s, b, k, power(s.k[k]), rnd, ev, as);
  if (b.chime && baseOf(k) !== 'ri' && enemy(b).hp > 0) strike(b, b.chime, ev, 'skill');
  if (echo) { b.echo = 0; if (enemy(b).hp > 0) cast(s, b, k, echo, rnd, ev, as); if (b.reply && b.replied !== b.asked) { b.replied = b.asked; charge(b.run, k, 2); } }
  if (b.hint && b.q && spoiled(b, b.q)) { Object.assign(b.q, { type: 'read', heads: undefined, quiet: false, cut: [] }); setOptions(s, b, b.q, rnd); } // 口訣會說出是哪個字，改考唸法
  return { ev, ...outcome(b) };
}
// 狸可以變成誰
export const disguises = (s, b) => caughtKeys(s).filter(t => !YOKAI[t].base && !['ta', 'ko'].includes(t) && !SKILLS[t].idle?.(b, enemy(b)));
function cast(s, b, k, tier, rnd, ev, as) {
  const run = b.run, up = evo(s, k), x = { b, run, ev, tier, evo: up, ev2: EVOLVE[k]?.v?.[up - 2] || 0, e: enemy(b), uses: b.uses[k] || 0,
    hit: n => { n *= rl(run, 'mekura') ? 2 : 1; x.dealt += n; strike(b, n, ev, 'skill'); }, dealt: 0, heal: n => heal(run, n), charge: (t, n) => charge(run, t, n), mates: () => s.team.filter(t => t !== k && power(s.k[t])),
    smoke: () => { smoke(b, b.q, rnd); ev.push({ t: 'ask' }); }, clear: () => { b.fog = 0; b.rush = b.q.fog = false; ev.push({ t: 'ask' }); },
    // 換成最熟的字；被抹掉的字排進重考
    swap: (n, easy) => { const old = b.q.k, c = shuffle(seenKana(s).filter(t => t !== old), rnd).sort((p, q) => s.k[q].lv * 9 + Math.min(8, s.k[q].streak) - s.k[p].lv * 9 - Math.min(8, s.k[p].streak)).slice(0, 4); if (!c.length) return strike(b, n, ev, 'skill');
      b.retry.push({ k: old, wait: 2, easy }); const free = b.q.free, q = makeQuestion(s, b, pick(c, rnd), rnd); q.plus = n; q.free = free; setOptions(s, b, q, rnd); ev.push({ t: 'fresh' }); },
    peek: (n, d) => { b.next = draw(s, seenKana(s).filter(t => t !== b.q.k), n, rnd); b.peek = d; ev.push({ t: 'ask' }); if (!b.next.length) strike(b, 5, ev, 'skill'); },
    mimic: () => { const can = disguises(s, b), t = can.includes(as) ? as : pick(can, rnd); cast(s, b, t, tier, rnd, ev); } };
  ev.push({ t: 'skill', k }); SKILLS[k].cast(x, ...SKILLS[k].v[tier - 2]); if (k === 'ra' && up) b.bolt = Math.ceil(x.dealt / 2); b.uses[k] = (b.uses[k] || 0) + 1; b.clap = [0, 4, 7][rl(run, 'hyoshigi')];
}
// 偷看到的題目換掉一題（ろくろ首 進化後）
export function reroll(s, b, i, rnd) { if (!b.reroll || !b.next[i]) return false; const k = draw(s, seenKana(s).filter(t => !b.next.includes(t) && t !== b.q.k), 1, rnd)[0]; if (!k) return false; b.next[i] = k; b.reroll = 0; return true; }
// 戰鬥畫面左下角的狀態
export function status(b) {
  const e = enemy(b), sum = e.fox?.reduce((a, n) => a + n, 0);
  return [b.combo > 1 && `${b.combo} 連擊`, b.mult > 1 && `下一擊 ×${b.mult}`, b.shield && `護身 ${b.shield}`, b.fast && `捷徑 ${b.fast}`, b.crit && `要害 ${b.crit}%`, b.bite && `齊咬 ${b.bite.n}`, b.song && `夜啼`, sum && `狐火 ${sum}`, b.hate && '記恨', e.fumes && `山氣 ${e.fumes.n}`, e.feet && `百足 ${e.feet.n}`, e.web && `蛛網 ${e.web.n}`, e.ice && `冰封 ${e.ice.n}`,
    e.wrap && `纏住 ${e.wrap.n}`, e.ember && `餘燼 ${e.ember.n}`, b.redo && '再考一次', b.bolt && '再劈一次', e.sand && '撒沙', e.wall && `石牆 ${e.wall}`, b.umbrella && '撐傘', b.sleep && `停住 ${b.sleep}`, b.smoke && `迷煙 ${b.smoke}`, b.again && `可重答 ${b.again}`, b.safe && `不受傷 ${b.safe}`, e.tofu && '豆腐', b.nine && '九條命', b.keep && `看家 ${b.keep.n}`, b.feast && `充能加倍 ${b.feast}`, b.bell3 && '鈴聲', b.echo && '回音', b.clap && `拍子木 +${b.clap}`, b.free && `不計時 ${b.free}`, b.mute && '摀耳', b.dmg && `傷害 +${b.dmg}`, b.hurry && `修行 −${b.hurry} 秒`, b.dog && !b.missed && '送行犬'].filter(Boolean);
}

// 戰鬥勝利：累積答對夠多的妖怪會被收服；打贏章末首領，整行都會跟你走
export function winBattle(s, b) {
  const run = b.run, got = [], all = run.mode === 'story' && enemy(b).boss && !run.song ? ALL_ROWS[run.ch].keys : [];
  if (run.song) s.ch[run.song] = 1;
  for (const k of all) if (isKata(k) && !s.k[k].caught) { s.k[k].caught = 1; got.push(k); } // 片假名的首領：整行進化
  for (const k of KEYS) { const r = s.k[k]; if (r.seen && !r.caught && (r.ok >= CATCH_AT || all.includes(k))) { r.caught = 1; got.push(k); run.caught.push(k); if (s.team.length < TEAM_MAX && !s.team.some(t => baseOf(t) === baseOf(k))) s.team.push(k); } }
  const healed = rl(run, 'sake') ? heal(run, rl(run, 'sake')) : 0;
  const notes = [], coins = gain(run, earn(b)); run.bean = 0; run.keep = b.keep?.on ? b.keep : null;
  if (b.hurry && run.trial && !--run.trial) { run.atk += 2; notes.push('修行完成，攻擊 +2'); }
  if (b.dog && !b.missed) { run.max++; notes.push('送行犬滿意地離開，魂的上限 +1'); } else if (b.dog) { if (run.hp > 1) run.hp--; notes.push('你跌倒了，送行犬咬走 1 點魂'); }
  return { got, healed, coins, notes, relic: b.type === 'elite' };
}
// 銅錢只在這一趟有效：鬼火 10 文，全對多 3 文、一半以上答得快多 2 文；鳥居另給御守，所以只有 5 文
// 招財貓和貪欲袋會讓拿到的銅錢變多
export const gain = (run, n) => { n = Math.round(n * (1 + .3 * rl(run, 'neko')) * (1 + rl(run, 'donyoku'))); const pay = Math.min(run.debt, n); run.debt -= pay; n -= pay; run.coins += n; return n; };
const abacus = b => b.run.relics && rl(b.run, 'soroban') ? rl(b.run, 'soroban') > 1 ? Math.min(8, Math.floor(b.best / 2)) : Math.min(5, Math.floor(b.best / 3)) : 0;
export const earn = b => b.run.mode !== 'adv' || b.solo ? 0 : abacus(b) + (b.run.child ? 4 : 0) + (b.run.bean || 0) + (b.luck || 0) + (b.type === 'elite' ? 5 : b.type === 'battle' ? 10 + (b.missed ? 0 : 3) + (b.quick * 2 >= b.asked ? 2 : 0) : 0);
// 怪談裡考的字也算進弱點和走音，但不會升級
export function mark(s, k, val) { const r = s.k[k]; note(s, k, val); if (val === k && !(r.off && --r.off)) r.day = clock.today(); }

// ── 存檔碼：短字串＋檢查碼，手機電腦之間複製貼上 ──
const sum = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36).slice(-4).padStart(4, '0'); };
const V1_KEYS = ['a', 'i', 'u', 'e', 'o', 'ka', 'ki', 'ku', 'ke', 'ko'], num = x => parseInt(x, 36) || 0;
export function encode(s) {
  const ks = seenKeys(s).map(k => { const r = s.k[k]; return [k, ...[r.seen + r.caught * 2, Math.min(r.ok, 9999), Math.min(r.miss, 9999), Math.min(r.streak, 999), r.lv, r.xp, r.weak, r.off, r.day].map(n => n.toString(36)), ...r.mix].join('.'); });
  const body = [s.nights, s.wins, s.intro, s.tier, s.team.join('.') || '-', Object.entries(s.ch).map(([id, n]) => id + n).join('.') || '-', ...ks].join('_');
  return `YORU2-${body}-${sum(body)}`;
}
export function decode(text) {
  const m = /YORU([12])-([0-9a-z._-]+)-([0-9a-z]{4})/.exec(String(text).replace(/\s+/g, ''));
  if (!m || sum(m[2]) !== m[3]) return null;
  const f = m[2].split('_'), s = newSave(); s.nights = +f[0] || 0; s.wins = +f[1] || 0; s.intro = +f[2] || 0;
  if (m[1] === '1') {
    f.slice(4).forEach((t, i) => { if (!V1_KEYS[i]) return; const [g, ok, miss, streak] = t.split('.').map(num); s.k[V1_KEYS[i]] = { ...blank(), seen: g & 1, caught: g >> 1, ok, miss, streak }; });
    s.team = f[3] === '-' ? [] : [...f[3]].map(i => V1_KEYS[+i]); s.team = s.team.filter(k => k && s.k[k].caught).slice(0, TEAM_MAX); return migrate(s);
  }
  s.tier = Math.max(1, Math.min(TIER_MAX, +f[3] || 1));
  for (const t of f.slice(6)) { const [k, ...v] = t.split('.'); if (!s.k[k]) continue; const [g, ok, miss, streak, lv, xp, weak, off, day] = v.slice(0, 9).map(num); s.k[k] = { seen: g & 1, caught: g >> 1, ok, miss, streak, lv: Math.min(4, lv), xp, weak, off, day, mix: v.slice(9).filter(x => ALL.includes(x)) }; }
  if (f[5] && f[5] !== '-') for (const t of f[5].split('.')) { const c = /^([a-z]+)(\d+)$/.exec(t); if (c) s.ch[c[1]] = +c[2]; }
  s.team = (f[4] || '-').split('.').filter(k => s.k[k]?.caught).slice(0, TEAM_MAX);
  return s;
}
