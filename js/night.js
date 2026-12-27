// 冒險路上的神社、茶屋與怪談。rnd 一律由外面傳入。
import { YOKAI, RELICS, EVENTS } from './data.js';
import { shuffle, pick, rl, heal, gain, mark, draw, makeOptions, seenKeys, spellOk, power, fullOf } from './logic.js';

// ── 神社 ──
export const COST = { relic: [15, 25, 10], lot: 6, ema: 8, offer: 12, feast: 10 };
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
export const buy = (run, id) => !run.relics.includes(id) && pay(run, priceOf(id)) && (take(run, id), true);
export const offer = (run, id) => rl(run, id) === 1 && pay(run, COST.offer) && upgrade(run, id);
export const wish = (run, k) => !run.ema && pay(run, COST.ema) && !!(run.ema = { k, got: 0 });
export function lot(run, rnd) {
  if (!pay(run, COST.lot)) return null; const x = rnd();
  if (x < .1) { const id = pick(free(run, 1), rnd); if (id) { take(run, id); return ['大吉', `得到${RELICS[id].name}：${RELICS[id].text[0]}`]; } }
  if (x < .35) return ['吉', `得到 ${gain(run, 12)} 文`];
  if (x < .65) return ['小吉', heal(run, 1) ? '回復 1 點魂' : '魂已經是滿的'];
  if (x < .9) return ['凶', '什麼都沒發生'];
  if (run.hp > 1) run.hp--; return ['大凶', '少 1 點魂'];
}
export function rest(run, how) { if (how === 'tea') heal(run, 3); else if (how === 'feast') { if (pay(run, COST.feast)) { run.hp = run.max; } } else run.atk++; }

// ── 怪談 ──
// 兩個選擇都不能選的不會遇到；同一夜盡量不重複
export function eventId(run, rnd) { const can = Object.keys(EVENTS).filter(e => !blocked(run, EVENTS[e].a[2]) || !blocked(run, EVENTS[e].b[2])), left = can.filter(e => !run.told.includes(e)), id = pick(left.length ? left : can, rnd); run.told.push(id); return id; }
// 不能選的原因；可以選就回傳空字串
export function blocked(run, act) {
  if (['betcoin', 'offer'].includes(act)) return run.coins < 10 ? '銅錢不夠' : ''; if (act === 'betall') return run.coins ? '' : '身上沒有銅錢';
  if (['betsoul', 'buysoul', 'freeze'].includes(act)) return run.hp < 2 ? '魂不夠' : ''; if (act === 'sell') return run.relics.length ? '' : '沒有御守';
  if (act === 'bless') return canUp(run).length ? '' : '沒有可以供奉的御守'; if (act === 'swap') return run.relics.some(r => !RELICS[r].rare) && free(run, 1).length ? '' : '沒有普通御守'; return '';
}
// 要先挑御守的選擇
export const pickFrom = (run, act) => act === 'sell' ? run.relics : act === 'bless' ? canUp(run) : act === 'swap' ? run.relics.filter(r => !RELICS[r].rare) : null;
const drop = (run, id) => { run.relics = run.relics.filter(r => r !== id); if (id === 'omamori') { run.max -= run.plus.includes(id) ? 2 : 1; run.hp = Math.min(run.hp, run.max); } if (id === 'kehai') run.max += run.plus.includes(id) ? 0 : 1; run.plus = run.plus.filter(r => r !== id); };
export const weakest = s => [...seenKeys(s)].sort((a, b) => (s.k[b].weak + s.k[b].off * 2 - s.k[b].lv) - (s.k[a].weak + s.k[a].off * 2 - s.k[a].lv));
export function act(s, run, what, rnd, id) {
  const got = r => { take(run, r); return `得到${RELICS[r].name}：${RELICS[r].text[0]}。`; };
  if (blocked(run, what)) return blocked(run, what) + '。';
  switch (what) {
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
const PLAIN = ['he', 'ko', 'i', 'ri', 'ni', 'u', 'n']; // 左右翻過來差別太小，不拿來考
export function makeExam(s, kind, rnd) {
  const seen = seenKeys(s), hard = weakest(s).slice(0, 8), n = kind === 'chain' ? 4 : 3, keys = kind === 'spell' ? shuffle(hard, rnd).slice(0, n) : draw(s, seen, n, rnd);
  const items = keys.map(k => {
    if (kind === 'mirror') { const opts = shuffle(seen.filter(x => !PLAIN.includes(x)), rnd).slice(0, 4); return { k: pick(opts, rnd), opts }; }
    return { k, opts: kind === 'spell' ? null : makeOptions(s, k, rnd, { type: kind === 'listen' ? 'listen' : 'read', known: true }) };
  });
  return { kind, items, i: 0, right: 0, over: false };
}
export function reply(s, x, val) {
  const { k } = x.items[x.i], ok = x.kind === 'spell' ? spellOk(k, val) : val === k; if (x.kind !== 'mirror') mark(s, k, ok ? k : val);
  if (ok) x.right++; x.i++; x.over = x.i >= x.items.length || (!ok && x.kind === 'chain'); return ok;
}
export function reward(run, x, rnd) {
  const all = x.right === x.items.length;
  if (x.kind === 'listen') { const r = all && pick(free(run, 1), rnd); if (r) { take(run, r); return `全對！得到${RELICS[r].name}：${RELICS[r].text[0]}。`; } return all ? `全對！得到 ${gain(run, 15)} 文。` : '說書人搖搖頭，下次再來吧。'; }
  if (x.kind === 'mirror') return x.right ? `找到 ${x.right} 個，得到 ${gain(run, 6 * x.right)} 文。` : '書生還是一頭霧水。';
  if (x.kind === 'chain') { if (all) { run.atk++; return '回音整齊地傳回來，攻擊 +1。'; } if (run.hp > 1) run.hp--; return '回音亂成一團，少 1 點魂。'; }
  const n = heal(run, x.right); return x.right ? `補上 ${x.right} 個字，回復 ${n} 點魂。` : '青苔又長回去了。';
}
