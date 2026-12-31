// 冒險路上的神社、茶屋與怪談。rnd 一律由外面傳入。
import { ALL_ROWS, ALL, YOKAI, RELICS, EVENTS, isKata, isWord, isYoon, hira, baseOf, same } from './data.js';
import { LOOKALIKE } from './skills.js';
import { shuffle, pick, rl, heal, gain, mark, draw, makeOptions, seenKeys, usable, seenKana, offKeys, reachable, soon, clock, spellOk, power, fullOf } from './logic.js';

// ── 神社 ──
export const COST = { relic: [15, 25, 10], lot: 6, ema: 8, offer: 12, feast: 10 };
export const price = (run, n) => run.pending?.half ? Math.ceil(n / 2) : n; // 迷途之家的半價
export const priceOf = id => COST.relic[RELICS[id].rare];
const free = (run, rare) => Object.keys(RELICS).filter(r => RELICS[r].rare === rare && !run.relics.includes(r));
// 擺出 n 件：神社會有詛咒御守，鳥居沒有詛咒、稀有的機會比較高
export function choices(run, rnd, shop) {
  const out = []; while (out.length < 3) {
    const x = rnd(), want = shop ? x < .6 ? 0 : x < .85 ? 1 : 2 : x < .55 ? 0 : 1;
    const left = [want, 0, 1, ...(shop ? [2] : [])].map(r => free(run, r).filter(id => !out.includes(id))).find(a => a.length); if (!left) break; out.push(pick(left, rnd));
  } return out;
}
export function take(run, id) {
  run.relics.push(id); if (id === 'omamori') { run.max++; heal(run, 2); }
  if (id === 'kehai') { run.max = Math.max(1, run.max - 1); run.hp = Math.min(run.hp, run.max); }
}
export const canUp = run => run.relics.filter(r => !run.plus.includes(r));
export function upgrade(run, id) { if (rl(run, id) !== 1) return false; run.plus.push(id); if (id === 'omamori') { run.max++; heal(run, 2); } if (id === 'kehai') run.max++; return true; }
const pay = (run, n) => run.coins >= n && ((run.coins -= n), true);
export const buy = (run, id) => !run.relics.includes(id) && pay(run, price(run, priceOf(id))) && (take(run, id), true);
export const offer = (run, id) => rl(run, id) === 1 && pay(run, price(run, COST.offer)) && upgrade(run, id);
export const wish = (run, k) => !run.ema && pay(run, price(run, COST.ema)) && !!(run.ema = { k, got: 0 });
export function lot(run, rnd) {
  if (!pay(run, price(run, COST.lot))) return null; const x = rnd();
  if (x < .1) { const id = pick(free(run, 1), rnd); if (id) { take(run, id); return ['大吉', `得到${RELICS[id].name}：${RELICS[id].text[0]}`]; } }
  if (x < .35) return ['吉', `得到 ${gain(run, 12)} 文`];
  if (x < .65) return ['小吉', heal(run, 1) ? '回復 1 點魂' : '魂已經是滿的'];
  if (x < .9) return ['凶', '什麼都沒發生'];
  if (run.hp > 1) run.hp--; return ['大凶', '少 1 點魂'];
}
export function rest(run, how) { if (how === 'tea') heal(run, 3); else if (how === 'feast') { if (pay(run, COST.feast)) { run.hp = run.max; } } else run.atk++; }

// ── 怪談 ──
// 兩個選擇都不能選的不會遇到；同一夜盡量不重複
export const isExam = e => EVENTS[e].a[2].startsWith('exam-');
export function eventId(run, rnd, kind) { const can = Object.keys(EVENTS).filter(e => (!kind || isExam(e) === (kind === 'exam')) && (!blocked(run, EVENTS[e].a[2]) || !blocked(run, EVENTS[e].b[2]))), left = can.filter(e => !run.told.includes(e)), id = pick(left.length ? left : can, rnd); run.told.push(id); return id; }
// 不能選的原因；可以選就回傳空字串
const FEE = { cucumber: 6, feed: 8, skip: 8, eat: 7 }, SOUL = { row: 2, gourd: 3 };
export function blocked(run, act, s) {
  if (run.coins < FEE[act]) return '銅錢不夠'; if (run.hp < SOUL[act]) return '魂不夠'; if (act === 'drink') return run.max > 3 ? '' : '魂的上限太低';
  if (act === 'skip') return run.col + 1 < run.map.length - 2 ? '' : '前面就是首領了'; if (act === 'bowl') return free(run, 1).length ? '' : '稀有御守都拿過了'; if (act === 'curse') return free(run, 2).length ? '' : '詛咒御守都拿過了';
  if (act === 'burn') return run.relics.length ? '' : '沒有御守'; if (act === 'invite') return run.child ? '她已經跟著你了' : ''; if (act === 'debt') return run.debt ? '上次的還沒還清' : ''; if (act === 'gourd') return run.gourd ? '葫蘆是滿的' : '';
  if (act === 'retune') return !s || offKeys(s).length ? '' : '沒有走音的字'; if (act === 'untangle') return !s || tangled(s) ? '' : '沒有搞混的字'; if (act === 'hide') return run.solo ? '已經躲起來了' : ''; if (act === 'train') return run.trial ? '修行還沒結束' : '';
  if (['betcoin', 'offer'].includes(act)) return run.coins < 10 ? '銅錢不夠' : ''; if (act === 'betall') return run.coins ? '' : '身上沒有銅錢';
  if (['betsoul', 'buysoul', 'freeze'].includes(act)) return run.hp < 2 ? '魂不夠' : ''; if (act === 'sell') return run.relics.length ? '' : '沒有御守';
  if (act === 'bless') return canUp(run).length ? '' : '沒有可以供奉的御守'; if (act === 'swap') return run.relics.some(r => !RELICS[r].rare) && free(run, 1).length ? '' : '沒有普通御守'; return '';
}
// 要先挑御守的選擇
const tangled = s => { const k = weakest(s).find(k => s.k[k].mix.length); return k && [k, s.k[k].mix[0]]; };
export const pickFrom = (run, act) => act === 'sell' || act === 'burn' ? run.relics : act === 'bless' ? canUp(run) : act === 'swap' ? run.relics.filter(r => !RELICS[r].rare) : null;
const drop = (run, id) => { run.relics = run.relics.filter(r => r !== id); if (id === 'omamori') { run.max -= run.plus.includes(id) ? 2 : 1; run.hp = Math.min(run.hp, run.max); } if (id === 'kehai') run.max += run.plus.includes(id) ? 0 : 1; run.plus = run.plus.filter(r => r !== id); };
export const weakest = s => [...usable(s)].sort((a, b) => (s.k[b].weak + s.k[b].off * 2 - s.k[b].lv) - (s.k[a].weak + s.k[a].off * 2 - s.k[a].lv));
export function act(s, run, what, rnd, id) {
  const got = r => { take(run, r); return `得到${RELICS[r].name}：${RELICS[r].text[0]}。`; };
  if (blocked(run, what, s)) return blocked(run, what, s) + '。'; run.coins -= FEE[what] || 0;
  switch (what) {
    case 'untangle': { const [a, b] = tangled(s); for (const [x, y] of [[a, b], [b, a]]) { s.k[x].mix = s.k[x].mix.filter(t => t !== y); s.k[x].weak = Math.max(0, s.k[x].weak - 2); } return `「${YOKAI[a].kana}」和「${YOKAI[b].kana}」分清楚了，弱點減輕。`; }
    case 'wash': run.bean = 5; return '下一場勝利多得 5 文。';
    case 'duet': soon(run, { free: 1 }, { free: 1 }); return '接下來兩場，第一題不計時。';
    case 'hide': run.solo = true; return '下一次遇到的鬼火只剩 1 隻。';
    case 'cucumber': soon(run, { dmg: 3 }); return '河童很高興，下一場傷害 +3。';
    case 'retune': { const k = pick(offKeys(s), rnd), r = s.k[k]; r.off = 0; r.day = clock.today(); return `「${YOKAI[k].kana}」的音準回來了。`; }
    case 'invite': run.child = 3; return '座敷童子跟著你走了。';
    case 'play': for (const k of s.team) if (power(s.k[k])) run.charge[k] = Math.min(fullOf(k), (run.charge[k] || 0) + 2); return '每隻夥伴充能 2 格。';
    case 'follow': soon(run, { dog: 1 }); return '送行犬跟上來了，下一場不要答錯。';
    case 'feed': soon(run, { mercy: 1 }); return '下一場第一次答錯不會受傷。';
    case 'bowl': soon(run, { hasty: 1 }, { hasty: 1 }); return got(pick(free(run, 1), rnd));
    case 'leave': run.half = true; return '下一間神社半價。';
    case 'skip': run.row = pick(reachable(run), rnd); run.col++; return '船直接過了下一站。';
    case 'row': run.hp--; soon(run, { weaken: 1 }); return '下一場對手的血少四分之一。';
    case 'train': soon(run, { hurry: 1 }, { hurry: 1 }); run.trial = 2; return '修行開始，撐過接下來兩場。';
    case 'lecture': soon(run, { late: 1 }); return '下一場對手每次出招都晚 1 題。';
    case 'eat': return `熱湯下肚，回復 ${heal(run, 3)} 點魂。`;
    case 'debt': run.debt = 12; return `回復 ${heal(run, 3)} 點魂，欠老闆 12 文。`;
    case 'drink': run.atk += 2; run.max--; run.hp = Math.min(run.hp, run.max); return '好烈的酒！攻擊 +2，魂的上限 −1。';
    case 'gourd': run.hp -= 2; run.gourd = true; return '葫蘆裝滿了，魂歸零時會救你一次。';
    case 'curse': { const r = pick(free(run, 2), rnd); take(run, r); upgrade(run, r); return `得到${RELICS[r].name}：${RELICS[r].text[1]}。`; }
    case 'burn': drop(run, id); run.hp = run.max; return `${RELICS[id].name}化成了煙，魂全部回復。`;
    case 'fill': for (const k of s.team) if (power(s.k[k])) run.charge[k] = fullOf(k); return '夥伴的技能都充滿了。';
    case 'heal2': heal(run, 2); return '井水很甜，魂回復了。';
    case 'heal1': heal(run, 1); return '故事很好聽，回復 1 點魂。';
    case 'betcoin': run.coins -= 10; if (rnd() < .5) { run.coins += 25; return '贏了，拿回 25 文。'; } return '輸了，10 文沒了。';
    case 'betsoul': if (rnd() < .5) { run.atk++; return '贏了，攻擊 +1。'; } run.hp--; return '輸了，少 1 點魂。';
    case 'buysoul': { const r = pick(free(run, 0), rnd); if (!r) return '小販已經沒有普通御守了。'; run.hp--; return got(r); }
    case 'sell': drop(run, id); run.coins += 15; return `賣掉${RELICS[id].name}，得到 15 文。`;
    case 'slow': run.slow += .5; return '時間好像變慢了一點。';
    case 'combo': run.combo = 4; return '弦調好了，下一場從 4 連擊開始。';
    case 'practice': { const k = weakest(s)[0]; s.k[k].weak = Math.max(0, s.k[k].weak - 3); return `陪書生練了「${YOKAI[k].kana}」。`; }
    case 'deaf': run.next.deaf = 1; return '下一場，對手的第一招會無效。';
    case 'offer': run.coins -= 10; run.max++; return '魂的上限 +1。';
    case 'freeze': run.hp--; run.next.freeze = 4; return '下一場，對手會先凍住 4 題。';
    case 'guide': return `雪女留下 ${gain(run, 5)} 文。`;
    case 'blow': run.atk += 2; run.slow -= .5; return '四周暗了下來，傷害 +2。';
    case 'guard': run.next.free = 5; return '下一場前 5 題不計時。';
    case 'betall': if (rnd() < .5) { run.coins *= 2; return `真的加倍了，現在有 ${run.coins} 文。`; } run.coins = Math.floor(run.coins / 2); return `一半變成葉子了，剩 ${run.coins} 文。`;
    case 'shield': run.next.shield = 1; return '下一場會先擋下 1 次傷害。';
    case 'bless': upgrade(run, id); return `${RELICS[id].name}變強了：${RELICS[id].text[1]}。`;
    case 'swap': { const r = pick(free(run, 1), rnd); drop(run, id); return got(r); }
  }
}

// ── 會考假名的怪談 ──
const PLAIN = ['he', 'ko', 'i', 'ri', 'ni', 'u', 'n', 'xhe', 'xe', 'xni', 'xha', 'xro', 'xho', 'xi', 'xmi']; // 左右翻過來差別太小，不拿來考
const like = (s, k) => seenKana(s).filter(x => x !== k && isKata(x) === isKata(k) && (s.k[k].mix.includes(x) || LOOKALIKE[k]?.has(x)) && !same(k, x));
export function makeExam(s, kind, rnd) {
  // 一次只考一種字：平假名和片假名都學過 5 個以上時，隨機挑一種
  const sort = [false, true].map(t => seenKana(s).filter(k => isKata(k) === t)).filter(a => a.length >= 5), all = sort.length ? pick(sort, rnd) : seenKana(s), start = { kind, i: 0, right: 0, over: false }, names = o => shuffle(o, rnd);
  if (kind === 'memory') { const ks = draw(s, all.filter(k => !['wo', 'di', 'du'].includes(hira(k))), 4, rnd); return { ...start, items: ks.map(k => ({ k })), cards: names(ks.flatMap(k => [{ k, kana: true }, { k }])), up: [], done: [], wrong: 0 }; }
  if (kind === 'order') { const ks = draw(s, all.filter(k => !YOKAI[k].base), 5, rnd); return { ...start, items: ALL.filter(k => ks.includes(k)).map(k => ({ k })), board: names(ks) }; }
  if (kind === 'gap') { const rowsIn = from => ALL_ROWS.flatMap(r => r.sets ? r.sets.slice(1).flat().map(k => ({ keys: YOKAI[k].kin })) : [r]).map(r => r.keys.filter(k => from.includes(k) && !isYoon(k))).filter(r => r.length > 2), some = rowsIn(all), rows = some.length ? some : rowsIn(seenKana(s)), used = []; return { ...start, items: [0, 1, 2].map(() => { const row = pick(rows, rnd), k = pick(row.filter(x => !used.includes(x)).length ? row.filter(x => !used.includes(x)) : row, rnd); used.push(k); return { k, row, opts: names([k, ...names(ALL.filter(x => YOKAI[x].row !== YOKAI[k].row && isKata(x) === isKata(k) && !isWord(x) && (all.includes(x) || !YOKAI[x].base))).slice(0, 3)]) }; }) }; }
  if (kind === 'pair') { const can = all.filter(k => like(s, k).length); return { ...start, items: Array.from({ length: 5 }, () => { const k = can.length ? draw(s, can, 1, rnd)[0] : pick(all, rnd), o = like(s, k), mix = o.filter(x => s.k[k].mix.includes(x)); return { k, opts: names([k, pick(mix.length ? mix : o.length ? o : all.filter(x => x !== k && !same(x, k)), rnd)]) }; }) }; }
  if (kind === 'rush') { let last; return { ...start, left: 20, items: Array.from({ length: 40 }, () => { const k = last = draw(s, all.filter(x => x !== last), 1, rnd)[0]; return { k, opts: makeOptions(s, k, rnd, { known: true }) }; }) }; }
  if (kind === 'huge') return { ...start, items: draw(s, all.filter(k => !isYoon(k)), 3, rnd).map(k => { const opts = makeOptions(s, k, rnd, { known: true }); return { k, corner: new Set(opts.map(baseOf)).size < opts.length ? 1 : Math.floor(rnd() * 4), opts }; }) };
  const seen = all, hard = weakest(s).filter(k => all.includes(k)).slice(0, 8), n = kind === 'chain' ? 4 : 3, keys = kind === 'spell' ? shuffle(hard, rnd).slice(0, n) : draw(s, seen, n, rnd);
  const items = keys.map(k => {
    if (kind === 'mirror') { const opts = shuffle(seen.filter(x => !PLAIN.includes(x) && !isYoon(x)), rnd).slice(0, 4); return { k: pick(opts, rnd), opts }; }
    return { k, opts: kind === 'spell' ? null : makeOptions(s, k, rnd, { type: kind === 'listen' ? 'listen' : 'read', known: true }) };
  });
  return { kind, items, i: 0, right: 0, over: false };
}
export function reply(s, x, val) {
  const { k } = x.items[x.i], ok = x.kind === 'spell' ? spellOk(k, val) : val === k; if (!['mirror', 'gap', 'order'].includes(x.kind)) mark(s, k, ok ? k : val);
  if (ok) x.right++; x.i++; x.over = x.i >= x.items.length || (!ok && ['chain', 'order'].includes(x.kind)); return ok;
}
// 翻一張牌。回傳 'one' 第一張、'match' 配成、'miss' 不同；不能翻就回傳 null
export function flip(x, i) {
  if (x.over || x.up.length > 1 || x.up.includes(i) || x.done.includes(x.cards[i].k)) return null; x.up.push(i); if (x.up.length < 2) return 'one';
  const [a, b] = x.up.map(n => x.cards[n]), ok = a.k === b.k; if (ok) { x.done.push(a.k); x.right++; } else x.wrong++; x.over = x.done.length === x.items.length || x.wrong > 3; return ok ? 'match' : 'miss';
}
export function reward(run, x, rnd) {
  const all = x.right === x.items.length;
  if (x.kind === 'listen') { const r = all && pick(free(run, 1), rnd); if (r) { take(run, r); return `全對！得到${RELICS[r].name}：${RELICS[r].text[0]}。`; } return all ? `全對！得到 ${gain(run, 15)} 文。` : '說書人搖搖頭，下次再來吧。'; }
  if (x.kind === 'pair') { const r = x.right >= 4 && pick(free(run, 0), rnd); if (r) { take(run, r); return `對了 ${x.right} 題！得到${RELICS[r].name}：${RELICS[r].text[0]}。`; } return x.right >= 4 ? `對了 ${x.right} 題！得到 ${gain(run, 15)} 文。` : `對了 ${x.right} 題，鏡子裡的你笑了一下。`; }
  if (x.kind === 'memory') return all ? `全部配成，得到 ${gain(run, 20)} 文。` : '翻錯太多次，小豆洗繼續洗豆去了。';
  if (x.kind === 'gap') { if (!all) return `找到 ${x.right} 個，經文還是漏了字。`; soon(run, { shield: 1 }, { shield: 1 }); return '經文補齊了，之後兩場各先擋下 1 次傷害。'; }
  if (x.kind === 'order') { if (!all) return '順序亂了，妖怪一哄而散。'; run.atk++; return '點名完畢，攻擊 +1。'; }
  if (x.kind === 'rush') return x.right ? `撐住了！答對 ${x.right} 題，得到 ${gain(run, Math.min(24, x.right * 2))} 文。` : '河童把你推出了土俵。';
  if (x.kind === 'huge') { if (x.right) soon(run, { dmg: 2 * x.right }); return x.right ? `看穿 ${x.right} 個字，下一場傷害 +${2 * x.right}。` : '脖子好痠，什麼都沒看出來。'; }
  if (x.kind === 'mirror') return x.right ? `找到 ${x.right} 個，得到 ${gain(run, 6 * x.right)} 文。` : '書生還是一頭霧水。';
  if (x.kind === 'chain') { if (all) { run.atk++; return '回音整齊地傳回來，攻擊 +1。'; } if (run.hp > 1) run.hp--; return '回音亂成一團，少 1 點魂。'; }
  const n = heal(run, x.right); return x.right ? `補上 ${x.right} 個字，回復 ${n} 點魂。` : '青苔又長回去了。';
}
