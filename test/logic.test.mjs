import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../js/logic.js'; import { ROWS, KEYS, YOKAI, EVENTS, PARTS, WORDS, rom, beats, romaji, isWord } from '../js/data.js'; import * as N from '../js/night.js'; import { SKILLS, BONUS, skillText } from '../js/skills.js'; import { STORY } from '../js/story.js';
import { rng } from './rng.mjs';
const adv = b => b.run.mode === 'adv';
// 自動打一場；acc 是答對率，sec 是每題花幾秒
function fight(s, b, acc, sec, rnd, log) {
  for (let n = 0; ; ) {
    const e = L.enemy(b); if (e.key) { if (adv(b)) assert.ok(s.k[e.key].seen, '冒險不出沒學過的'); L.learn(s, b.run, e.key); }
    L.nextQuestion(s, b, rnd); let o;
    for (const k of s.team) if (L.canSkill(s, b, k)) { o = L.useSkill(s, b, k, rnd); if (o.down) break; }
    while (!o?.down) {
      const q = b.q; assert.ok(s.k[q.k].seen, '只考學過的假名'); if (q.word) { assert.equal(new Set(q.options).size, 4); assert.ok(q.options.includes(q.right)); assert.ok(PARTS[q.word.w].every(p => s.k[p].seen), q.word.w); } else if (q.heads) assert.equal(new Set(q.heads).size, 4); else if (q.options) { assert.equal(new Set(q.options.map(rom)).size, 4); assert.ok(q.options.includes(q.k)); if (adv(b)) q.options.forEach(x => assert.ok(s.k[x].seen, '選項也只放學過的')); }
      log.q++; log.types[q.seq ? 'chain' : q.type] = (log.types[q.seq ? 'chain' : q.type] || 0) + 1;
      o = L.answer(s, b, rnd() < acc ? b.q.k : null, rnd, sec); if (!o.partial && !o.again) break; o = null;
    }
    assert.ok(++n < 400, '不會打不完'); if (o.lost) return false; if (o.won) return true; if (o.down) L.nextWave(b);
  }
}
const newLog = () => ({ q: 0, types: {} });
function chapter(s, i, acc, rnd, log = newLog()) {
  let tries = 0; const n = L.stages(ROWS[i]).length;
  while (L.cleared(s, ROWS[i]) < n) { const st = L.cleared(s, ROWS[i]), run = L.startStage(s, i, st), b = L.startBattle(s, run, L.stages(ROWS[i])[st].type, rnd); if (fight(s, b, acc, 3, rnd, log)) { L.winBattle(s, b); L.winStage(s, run); } assert.ok(++tries < 60); }
  return tries;
}
function night(s, d, acc, sec, rnd, log = newLog()) {
  const run = L.startRun(s, d, rnd);
  while (true) {
    const opts = L.reachable(run); run.row = L.pick(opts, rnd); run.col++; const { type } = run.map[run.col][run.row];
    if (type === 'rest') { N.rest(run, run.hp < run.max - 3 && run.coins >= N.COST.feast ? 'feast' : run.hp < run.max - 1 ? 'tea' : 'tune'); continue; }
    if (type === 'shrine') { for (const r of N.choices(run, rnd, true)) N.buy(run, r); N.wish(run, N.weakest(s)[0]); if (N.canUp(run)[0]) N.offer(run, N.canUp(run)[0]); if (rnd() < .3) N.lot(run, rnd); continue; }
    if (type === 'event') {
      const e = EVENTS[N.eventId(run, rnd, run.map[run.col][run.row].kind)], ok = [e.a, e.b].filter(o => !N.blocked(run, o[2], s)); assert.ok(ok.length, e.title); const what = L.pick(ok, rnd)[2];
      if (what.startsWith('exam-')) { const x = N.makeExam(s, what.slice(5), rnd); while (x.kind === 'memory' && !x.over) { const i = x.cards.findIndex((c, i) => !x.up.length ? !x.done.includes(c.k) : i !== x.up[0] && (c.k === x.cards[x.up[0]].k) === (rnd() < acc) && !x.done.includes(c.k)); if (i >= 0 && N.flip(x, i) !== 'one') x.up = []; } while (!x.over) { const { k, opts } = x.items[x.i]; if (opts) assert.ok(opts.includes(k)); N.reply(s, x, rnd() < acc ? k : 'x'); } assert.ok(N.reward(run, x, rnd)); }
      else { const from = N.pickFrom(run, what); assert.ok(N.act(s, run, what, rnd, from && L.pick(from, rnd))); } assert.ok(run.hp > 0 && run.hp <= run.max && run.coins >= 0 && run.atk >= 0, what); continue;
    }
    const b = L.startBattle(s, run, type, rnd, run.map[run.col][run.row].keys); assert.ok(run.coins >= 0); if (!fight(s, b, acc, sec, rnd, log)) { s.run = null; return false; }
    const w = L.winBattle(s, b); if (type === 'boss') { L.winRun(s); s.run = null; return true; } if (w.relic) N.take(run, N.choices(run, rnd)[0]);
  }
}
const done = {}, learned = (seed = 1) => { if (!done[seed]) { const s = done[seed] = L.newSave(), r = rng(seed); ROWS.forEach((_, i) => chapter(s, i, .9, r)); } return structuredClone(done[seed]); };

test('每一行都有劇情、加成和技能，首領是同一行的', () => {
  for (const r of ROWS) { assert.ok(STORY[r.id] && BONUS[r.id], r.id); assert.ok(r.keys.includes(L.bossKey(r))); }
  for (const k of KEYS) { assert.ok(YOKAI[k], k); for (const lv of [2, 3, 4]) assert.ok(skillText(k, lv)); }
});
test('主線：每章學完整行、收服整行，只升到初見', () => {
  for (let i = 0; i < 40; i++) { const s = learned(i); for (const k of KEYS) { assert.ok(s.k[k].caught); assert.equal(s.k[k].lv, 1); } assert.equal(L.nextChapter(s), -1); }
});
test('主線難度：初學者重打幾次就能過', () => {
  for (const acc of [.7, .85]) { let t = 0, log = newLog(); for (let i = 0; i < 40; i++) { const s = L.newSave(), r = rng(i); ROWS.forEach((_, c) => t += chapter(s, c, acc, r, log)); } const n = 40 * ROWS.length; console.log(`主線 答對率 ${acc}：每章 ${(t / n).toFixed(1)} 次、${(log.q / n).toFixed(0)} 題`); assert.ok(t / n < 9); }
});
test('冒險難度：每一重都更難', () => {
  const rows = [1, 2, 4, 7, 10].map(d => [d, ...[.75, .85, .95].map(acc => { let w = 0, log = newLog(); for (let i = 0; i < 200; i++) { const s = learned(i % 5); for (const k of KEYS) s.k[k].lv = Math.min(4, 1 + Math.ceil(d / 3)); w += night(s, d, acc, 2, rng(i * 7 + d), log); } return `${(w / 2).toFixed(0)}%／${(log.q / 200).toFixed(0)} 題`; })]);
  console.log('冒險過關率（答對率 75／85／95%）'); rows.forEach(r => console.log(...r)); const pc = (r, c) => parseInt(r[c]); assert.ok(pc(rows[0], 2) > pc(rows[4], 2)); assert.ok(pc(rows[0], 3) > 90);
});
test('熟練度：一局最多升一級，熟了才拼字，精通要快', () => {
  const s = learned(), r = rng(4); let prev = KEYS.map(k => s.k[k].lv); const log = newLog();
  for (let i = 0; i < 12 * ROWS.length && prev.some(l => l < 3); i++) { night(s, 1, .97, 9, r, log); KEYS.forEach((k, j) => assert.ok(s.k[k].lv - prev[j] <= 1)); prev = KEYS.map(k => s.k[k].lv); }
  assert.ok(prev.every(l => l === 3), '每題都花 9 秒，停在熟練'); assert.ok(log.types.spell && log.types.listen && log.types.chain);
  for (let i = 0; i < 12 * ROWS.length && KEYS.some(k => s.k[k].lv < 4); i++) night(s, 1, .97, 2, r); assert.ok(KEYS.every(k => s.k[k].lv === 4)); console.log('全部精通共', s.nights, '局');
});
test('計時：越高重越短，最短 3 秒；主線不計時', () => {
  assert.equal(L.baseLimit(1), 8); assert.equal(L.baseLimit(10), 3); for (let d = 2; d < 10; d++) assert.ok(L.baseLimit(d) < L.baseLimit(d - 1));
  const s = learned(), run = L.startStage(s, 0, 0), b = L.startBattle(s, run, 'learn', rng(1)); L.nextQuestion(s, b, rng(1)); assert.equal(L.limitOf(s, b), 0);
});
test('走音：太久沒練才會，答對 2 次恢復', () => {
  const s = learned(), real = L.clock.today; try {
    const t = real(); L.clock.today = () => t + 2; L.detune(s); assert.equal(L.offKeys(s).length, 0); L.clock.today = () => t + 3; L.detune(s); assert.equal(L.offKeys(s).length, KEYS.length);
    const run = L.startRun(s, 1, rng(2)), b = L.startBattle(s, run, 'boss', rng(2)), k = 'ka'; for (let i = 0; i < 2; i++) { b.q = { k, type: 'read', options: [], cut: [] }; L.answer(s, b, k, rng(1), 2); }
    assert.equal(s.k.ka.off, 0); assert.deepEqual(run.tuned, ['ka']); L.detune(s); assert.equal(s.k.ka.off, 0);
  } finally { L.clock.today = real; }
});
test('答錯會變弱點，而且很快再出現', () => {
  const s = learned(), r = rng(3), run = L.startRun(s, 1, r), b = L.startBattle(s, run, 'boss', r); b.waves[0].cd = 99;
  const { k } = L.nextQuestion(s, b, r); L.answer(s, b, null, r); assert.ok(s.k[k].weak >= 2); assert.ok([1, 2, 3].map(() => L.nextQuestion(s, b, r).k).includes(k));
});
test('地圖每個點都走得到、走得出去', () => {
  for (let i = 0; i < 500; i++) { const m = L.makeMap(rng(i)); m.forEach((c, x) => { if (x === m.length - 1) return; const hit = new Set(c.flatMap(n => { assert.ok(n.to.length); return n.to; })); assert.ok(c.length <= 3); m[x + 1].forEach((_, y) => assert.ok(hit.has(y))); }); }
});
test('聽音題不會同時出現 お 和 を', () => { if (!YOKAI.wo) return; const s = L.newSave(); for (let i = 0; i < 300; i++) { assert.ok(!L.makeOptions(s, 'o', rng(i), { type: 'listen' }).includes('wo')); assert.ok(!L.makeOptions(s, 'wo', rng(i), { type: 'listen' }).includes('o')); } });
test('拼字接受兩種拼法', () => { assert.ok(L.spellOk('shi', 'shi') && L.spellOk('shi', 'si') && L.spellOk('n', 'n') && L.spellOk('n', 'nn') && !L.spellOk('n', 'na')); });
test('存檔碼來回一致，改壞會被擋下', () => {
  const s = learned(), r = rng(9); s.intro = 1; night(s, 1, .95, 2, r); s.run = null; const c = L.encode(s), d = L.decode('  ' + c + '\n');
  assert.deepEqual(d, s); assert.equal(L.decode(c.slice(0, -1) + (c.endsWith('0') ? '1' : '0')), null); assert.equal(L.decode('亂貼'), null); assert.deepEqual(L.decode(L.encode(L.newSave())), L.newSave()); console.log('存檔碼長度', c.length);
});
// 下面這串由試玩版產生：10 隻全收服
const V1 = 'YORU1-6_4_1_358_3.k.2.6_3.9.1.3_3.c.0.c_3.8.1.2_3.b.0.b_3.7.1.4_3.9.0.9_3.6.2.1_3.5.6.0_3.8.1.5';
const sign = body => { let h = 2166136261; for (const c of body) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36).slice(-4).padStart(4, '0'); };
test('試玩版的存檔碼和存檔都能接著玩', () => {
  const s = L.decode(`${V1}-${sign(V1.slice(6))}`); assert.equal(L.caughtKeys(s).length, 10); assert.deepEqual(s.team, ['e', 'ka', 'ke']); assert.equal(s.nights, 6); assert.equal(s.k.u.lv, 3); assert.equal(s.k.ke.lv, 2); assert.ok(L.isWeak(s.k.ke));
  assert.ok(L.chapterDone(s, ROWS[0]) && L.chapterDone(s, ROWS[1])); assert.ok(L.canAdventure(s)); assert.ok(s.team.every(k => L.power(s.k[k])));
  const old = { v: 1, k: Object.fromEntries(['a', 'i', 'u', 'e', 'o', 'ka'].map(k => [k, { seen: 1, ok: 3, miss: 0, streak: 3, caught: k === 'ka' ? 0 : 1 }])), team: ['a'], nights: 1, wins: 0, intro: 1, voice: 1, sfx: 1, run: { hp: 4, max: 6, atk: 0, relics: ['suna'], map: L.makeMap(rng(1)), col: 0, row: 0, fresh: ['ki'], charge: {}, ok: 1, miss: 0, learned: [], caught: [], pending: null } };
  const m = L.migrate(old); assert.equal(m.run.hp, 4); assert.equal(m.run.mode, 'adv'); assert.equal(m.k.ka.lv, 1); assert.ok(L.chapterDone(m, ROWS[0])); assert.equal(L.cleared(m, ROWS[1]), 0);
});
test('銅錢：鬼火賺最多，全對又快有獎勵，買不起就不能買', () => {
  const b = (type, more) => ({ run: { mode: 'adv' }, type, asked: 8, quick: 8, missed: 0, ...more }); assert.equal(L.earn(b('battle')), 15); assert.equal(L.earn(b('battle', { missed: 1, quick: 1 })), 10); assert.equal(L.earn(b('elite')), 5); assert.equal(L.earn({ ...b('battle'), run: { mode: 'story' } }), 0);
  const s = learned(), run = L.startRun(s, 1, rng(1)); assert.equal(N.buy(run, 'suna'), false); run.coins = 20; assert.ok(N.buy(run, 'suna')); assert.equal(run.coins, 5);
  const n = run.map[0][0]; assert.equal(n.keys.length, 2); assert.deepEqual(L.startBattle(s, run, 'battle', rng(2), n.keys).waves.map(w => w.key), n.keys);
  const old = structuredClone(s); delete old.run.coins; assert.equal(L.normalize(old).run.coins, 0);
});
