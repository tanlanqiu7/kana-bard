import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../js/logic.js'; import * as N from '../js/night.js'; import { KEYS, RELICS, EVENTS } from '../js/data.js'; import { rng } from './rng.mjs';
const make = (d = 1) => { const s = L.newSave(); for (const k of KEYS) Object.assign(s.k[k], { seen: 1, ok: 5, streak: 1, caught: 1, lv: 2, day: L.clock.today() }); s.team = ['ra']; return [s, L.startRun(s, d, rng(1))]; };
const ask = (b, k, more) => { b.q = { k, type: 'read', options: [], cut: [], plus: 0, ...more }; };
// 答一題，回傳對手扣了多少血
const hit = (s, b, k, used = 6, more) => { ask(b, k, more); const e = L.enemy(b), hp = e.hp; L.answer(s, b, k, rng(1), used); return hp - e.hp; };
const fight = (ids = [], plus = [], d = 1) => { const [s, run] = make(d); run.relics = [...ids]; run.plus = [...plus]; const b = L.startBattle(s, run, 'boss', rng(2)); b.waves[0].cd = 99; return [s, run, b]; };

test('御守 24 種：12 普通、8 稀有、4 詛咒，供奉前後說明不同', () => {
  const n = [0, 0, 0]; for (const r of Object.values(RELICS)) { n[r.rare]++; assert.equal(r.text.length, 2); assert.notEqual(...r.text); } assert.deepEqual(n, [12, 8, 4]); assert.equal(Object.keys(EVENTS).length, 26);
});
test('加傷害的御守：供奉後更強', () => {
  const base = (() => { const [s, , b] = fight(); return hit(s, b, 'ka'); })();
  for (const [id, a, c] of [['hannya', 1, 2], ['kyokan', 3, 5], ['yoto', 4, 6]]) { let [s, , b] = fight([id]); assert.equal(hit(s, b, 'ka') - base, a, id); [s, , b] = fight([id], [id]); assert.equal(hit(s, b, 'ka') - base, c, id); }
  let [s, run, b] = fight(['haisui']); run.hp = 2; assert.equal(hit(s, b, 'ka'), base * 2); [s, run, b] = fight(['haisui']); run.hp = 3; assert.equal(hit(s, b, 'ka'), base);
  [s, run, b] = fight(['tengu']); b.combo = 39; const t = hit(s, b, 'ka'); [s, run, b] = fight(); b.combo = 39; assert.equal(t - hit(s, b, 'ka'), 3);
  [s, , b] = fight(['idaten']); const q = hit(s, b, 'ka', 3); [s, , b] = fight(); const p = hit(s, b, 'ka', 3); assert.equal(q, p + Math.floor(p / 2));
  [s, , b] = fight(['hyoshigi']); b.clap = 4; assert.equal(hit(s, b, 'ka'), base + 4); assert.equal(b.clap, 0);
});
test('草鞋與沙漏、妖刀的時間', () => {
  let [s, , b] = fight(['waraji']); L.nextQuestion(s, b, rng(1)); assert.equal(L.limitOf(s, b), 0); assert.equal(b.q.plus, 5); L.nextQuestion(s, b, rng(1)); assert.ok(L.limitOf(s, b) > 0);
  const lim = ids => { const [s, , b] = fight(ids); ask(b, 'ka'); return L.limitOf(s, b); }; assert.equal(lim(['suna']) - lim([]), 1); assert.equal(lim([]) - lim(['yoto']), 1);
});
test('詛咒御守都有代價', () => {
  let [s, run, b] = fight(['donyoku']); ask(b, 'ka'); L.answer(s, b, null, rng(1)); assert.equal(run.hp, run.max - 2); ask(b, 'ka'); L.answer(s, b, null, rng(1)); assert.equal(run.hp, run.max - 3);
  [s, run] = make(); assert.equal(L.gain(run, 10), 10); run.relics = ['neko', 'donyoku']; assert.equal(L.gain(run, 10), 26);
  [s, run] = make(); const m = run.max; N.take(run, 'kehai'); assert.equal(run.max, m - 1); assert.ok(run.hp <= run.max); N.upgrade(run, 'kehai'); assert.equal(run.max, m); N.act(s, run, 'sell', rng(1), 'kehai'); assert.equal(run.max, m); assert.equal(run.plus.length, 0);
  [s, run] = make(); run.hp = 1; run.relics = ['mekura']; assert.equal(L.heal(run, 4), 2); run.plus = ['mekura']; assert.equal(L.heal(run, 3), 3 > run.max - 3 ? run.max - 3 : 3);
});
test('神社：價格、供奉、繪馬、抽籤', () => {
  const [s, run] = make(); run.coins = 50; assert.ok(N.buy(run, 'sake')); assert.equal(run.coins, 25); assert.ok(!N.buy(run, 'sake')); assert.ok(N.offer(run, 'sake')); assert.ok(!N.offer(run, 'sake')); assert.equal(run.coins, 13); assert.ok(N.wish(run, 'ke')); run.coins = 50; assert.ok(!N.wish(run, 'ka'));
  const b = L.startBattle(s, run, 'boss', rng(3)), r = rng(5); b.waves[0].cd = 99; let n = 0; for (let i = 0; i < 400; i++) n += L.nextQuestion(s, b, r).k === 'ke'; assert.ok(n > 45, `繪馬的字出現 ${n} 次`);
  run.coins = 0; for (let i = 0; i < 15; i++) { b.waves[0].hp = 99; hit(s, b, 'ke'); } assert.equal(run.coins, 10, '繪馬最多 10 文');
  const got = {}; for (let i = 0; i < 2000; i++) { const [, q] = make(); q.coins = 6; const [name] = N.lot(q, r); got[name] = (got[name] || 0) + 1; assert.ok(q.hp > 0); } assert.deepEqual(Object.keys(got).sort(), ['大凶', '大吉', '小吉', '凶', '吉'].sort()); assert.ok(Math.abs(got['大吉'] - 200) < 60);
});
test('買東西：不會重複、鳥居不出詛咒，全部拿完也不會壞', () => {
  for (let i = 0; i < 300; i++) { const [, run] = make(), r = rng(i); for (const shop of [true, false]) { const c = N.choices(run, r, shop); assert.equal(new Set(c).size, 3); if (!shop) assert.ok(c.every(x => RELICS[x].rare < 2)); } }
  const [, run] = make(); run.relics = Object.keys(RELICS); assert.deepEqual(N.choices(run, rng(1), true), []); run.coins = 9; assert.ok(N.lot(run, () => .01));
});
test('怪談：同一夜不重複，說好的效果會帶到下一場', () => {
  const [s, run] = make(), r = rng(7); for (let i = 0; i < 200; i++) assert.notEqual(N.eventId(run, rng(i)), 'harp', '沒有御守就不會遇到舊琴'); run.told = []; run.relics = ['suna']; const ids = Object.keys(EVENTS).map(() => N.eventId(run, r)); assert.equal(new Set(ids).size, 26);
  run.next = { freeze: 4, free: 5, shield: 1, deaf: 1 }; const b = L.startBattle(s, run, 'elite', r); assert.equal(b.waves[0].cd, b.waves[0].cdMax + 4); assert.deepEqual([b.free, b.shield, b.mute], [5, 1, 1]); assert.deepEqual(run.next, {}); assert.equal(b.before.next.freeze, 4);
  run.relics = []; for (const w of ['betcoin', 'offer', 'betall', 'sell', 'bless', 'swap']) assert.ok(N.blocked(run, w), w);
});
test('考字：全對才有獎，唸錯會停', () => {
  const [s, run] = make(), r = rng(8), x = N.makeExam(s, 'chain', r); assert.equal(x.items.length, 4); N.reply(s, x, 'x'); assert.ok(x.over); const hp = run.hp; N.reward(run, x, r); assert.equal(run.hp, hp - 1);
  const y = N.makeExam(s, 'listen', r); while (!y.over) N.reply(s, y, y.items[y.i].k); N.reward(run, y, r); assert.equal(RELICS[run.relics[0]].rare, 1);
  const z = N.makeExam(s, 'mirror', r); for (const i of z.items) assert.equal(new Set(i.opts).size, 4);
});
test('弱點：快用完時間才答對不減，主線照減', () => {
  let [s, , b] = fight(); s.k.ka.weak = 4; ask(b, 'ka'); const lim = L.limitOf(s, b); L.answer(s, b, 'ka', rng(1), lim * .9); assert.equal(s.k.ka.weak, 4); assert.equal(s.k.ka.ok, 6); ask(b, 'ka'); L.answer(s, b, 'ka', rng(1), lim * .5); assert.equal(s.k.ka.weak, 3);
  const run = L.startStage(s, 0, 0); b = L.startBattle(s, run, 'learn', rng(1)); ask(b, 'a'); s.k.a.weak = 4; L.answer(s, b, 'a', rng(1), 99); assert.equal(s.k.a.weak, 3);
});
test('弱點：看錯的字也 +1，兩個字更常一起當選項，存檔碼會記住', () => {
  const [s, , b] = fight(), rate = () => { let n = 0; for (let i = 0; i < 300; i++) n += L.makeOptions(s, 'ho', rng(i), { known: true }).includes('mo'); return n; }, before = rate();
  ask(b, 'ho'); L.answer(s, b, 'mo', rng(1), 2); assert.equal(s.k.ho.weak, 2); assert.equal(s.k.mo.weak, 1); assert.deepEqual([s.k.ho.mix, s.k.mo.mix], [['mo'], ['ho']]); assert.ok(rate() > Math.max(before, 250), `${before} → ${rate()}`);
  s.run = null; assert.deepEqual(L.decode(L.encode(s)).k, s.k); s.k.ka.seen = 0; ask(b, 'ho'); L.answer(s, b, 'ka', rng(1), 2); assert.equal(s.k.ka.weak, 0, '沒學過的不算');
  for (let i = 0; i < 5; i++) { b.waves[0].hp = 99; hit(s, b, 'ho'); } assert.deepEqual(s.k.ho.mix, []);
});
test('每一夜至少一站怪談，那一站可以選考字或奇遇', () => {
  for (let i = 0; i < 300; i++) { const m = L.makeMap(rng(i)), c = m.find(c => c.every(n => n.type === 'event')); assert.deepEqual(c.map(n => n.kind).sort(), ['exam', 'tale']); m.flat().forEach(n => assert.equal(!!n.kind, n.type === 'event')); }
  const [, run] = make(); for (let i = 0; i < 100; i++) { assert.ok(N.isExam(N.eventId(run, rng(i), 'exam'))); assert.ok(!N.isExam(N.eventId(run, rng(i), 'tale'))); }
});
test('怪談的長效果：排給接下來幾場，離開戰鬥可以還原', () => {
  const [s, run] = make(), r = rng(3), go = type => L.startBattle(s, run, type, r), clean = () => go('elite').waves[0];
  const base = clean(); N.act(s, run, 'train', r); N.act(s, run, 'duet', r); assert.equal(run.later.length, 2); let b = go('elite'); assert.deepEqual([b.hurry, b.free], [1, 1]); assert.equal(b.before.later.length, 2); assert.equal(run.later.length, 1);
  const atk = run.atk; L.winBattle(s, b); assert.equal(run.atk, atk); L.winBattle(s, go('elite')); assert.equal(run.atk, atk + 2); assert.equal(go('elite').hurry, 0);
  run.hp = 5; N.act(s, run, 'row', r); assert.equal(run.hp, 4); assert.equal(go('elite').waves[0].max, Math.ceil(base.max * .75)); N.act(s, run, 'lecture', r); assert.equal(go('elite').waves[0].cdMax, base.cdMax + 1); N.act(s, run, 'bowl', r); assert.equal(go('elite').waves[0].cdMax, Math.max(2, base.cdMax - 1)); go('elite'); assert.equal(clean().cdMax, base.cdMax);
  N.act(s, run, 'hide', r); assert.equal(go('elite').waves.length, 1); assert.ok(run.solo, '鳥居不算'); b = go('battle'); assert.equal(b.waves.length, 1); assert.equal(L.earn(b), 0); assert.ok(b.before.solo && !run.solo); assert.equal(go('battle').waves.length, 2);
  run.coins = 6; N.act(s, run, 'cucumber', r); assert.equal(run.coins, 0); assert.equal(go('elite').dmg, 3); assert.equal(N.act(s, run, 'cucumber', r), '銅錢不夠。');
});
test('座敷童子、送行犬、賒帳、葫蘆、半價', () => {
  const [s, run] = make(), r = rng(4), miss = b => { ask(b, 'ka'); return L.answer(s, b, null, r); }, go = () => { const b = L.startBattle(s, run, 'boss', r); b.waves[0].cd = 99; return b; };
  N.act(s, run, 'invite', r); let b = go(); b.type = 'battle'; b.missed = 1; b.asked = 9; assert.equal(L.earn(b), 14); run.max = run.hp = 9; for (let i = 0; i < 3; i++) miss(b); assert.equal(run.child, 0); assert.equal(L.earn(b), 10);
  N.act(s, run, 'follow', r); b = go(); L.winBattle(s, b); assert.equal(run.max, 10); N.act(s, run, 'follow', r); b = go(); miss(b); const hp = run.hp; L.winBattle(s, b); assert.equal(run.hp, hp - 1); assert.equal(run.max, 10);
  run.coins = 8; N.act(s, run, 'feed', r); b = go(); const h = run.hp; miss(b); assert.equal(run.hp, h); miss(b); assert.equal(run.hp, h - 1);
  run.coins = 0; N.act(s, run, 'debt', r); assert.equal(L.gain(run, 10), 0); assert.equal(L.gain(run, 10), 8); assert.equal(run.coins, 8);
  run.hp = 5; N.act(s, run, 'gourd', r); run.hp = 1; b = go(); assert.ok(!miss(b).lost); assert.equal(run.hp, 1); assert.ok(miss(b).lost);
  run.coins = 20; run.pending = { half: true }; assert.ok(N.buy(run, 'suna')); assert.equal(run.coins, 12);
});
test('新的考字玩法', () => {
  const [s, run] = make(), r = rng(6); s.k.ke.mix = ['ho']; s.k.ho.mix = ['ke']; s.k.ke.weak = 4; N.act(s, run, 'untangle', r); assert.deepEqual([s.k.ke.mix, s.k.ho.mix, s.k.ke.weak], [[], [], 2]);
  let x = N.makeExam(s, 'memory', r); assert.equal(x.cards.length, 8); const at = (k, kana) => x.cards.findIndex(c => c.k === k && !!c.kana === kana); for (const { k } of x.items) { assert.equal(N.flip(x, at(k, true)), 'one'); assert.equal(N.flip(x, at(k, true)), null); assert.equal(N.flip(x, at(k, false)), 'match'); x.up = []; } assert.ok(x.over); assert.equal(x.right, 4); run.coins = 0; N.reward(run, x, r); assert.equal(run.coins, 20);
  x = N.makeExam(s, 'memory', r); for (let i = 0; i < 4; i++) { assert.ok(!x.over); N.flip(x, at(x.items[0].k, true)); assert.equal(N.flip(x, at(x.items[1].k, true)), 'miss'); x.up = []; } assert.ok(x.over);
  for (let i = 0; i < 100; i++) for (const kind of ['gap', 'pair', 'order', 'rush', 'huge']) { const e = N.makeExam(s, kind, rng(i)); for (const t of e.items) if (t.opts) { assert.equal(new Set(t.opts).size, t.opts.length); assert.ok(t.opts.includes(t.k)); if (kind === 'pair') { assert.equal(t.opts.length, 2); assert.ok(!(t.opts.includes('o') && t.opts.includes('wo')), 'お 和 を 同音'); } if (kind === 'gap') assert.ok(t.opts.every(o => o === t.k || !t.row.includes(o))); } }
  const few = L.newSave(); for (const k of KEYS.slice(0, 5)) few.k[k].seen = 1; for (let i = 0; i < 50; i++) for (const kind of ['gap', 'pair', 'order', 'rush', 'huge', 'memory', 'mirror', 'listen']) assert.ok(N.makeExam(few, kind, rng(i)).items.every(t => !t.opts || t.opts.length > 1 && t.opts.every(Boolean)), kind);
});
