import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../js/logic.js'; import { KEYS } from '../js/data.js';
export function rng(seed) { let a = seed; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// 自動玩一夜；acc 是答對率
export function playNight(s, acc, rnd) {
  const run = L.startRun(s, rnd); let turns = 0;
  while (true) {
    const opts = L.reachable(run); run.row = L.pick(opts, rnd); run.col++;
    const { type } = run.map[run.col][run.row];
    if (type === 'rest') { L.rest(run, run.hp < run.max - 1 ? 'tea' : 'tune'); continue; }
    if (type === 'shrine') { L.takeRelic(run, L.relicChoices(run, rnd)[0]); continue; }
    const b = L.startBattle(s, type, rnd);
    for (;;) {
      const e = L.enemy(b); if (e.key) L.learn(s, e.key);
      const q = L.nextQuestion(s, b, rnd); turns++;
      if (q.options) { assert.equal(new Set(q.options).size, 4); assert.ok(q.options.includes(q.k)); }
      assert.ok(s.k[q.k].seen, '只考學過的假名');
      let o; for (const k of s.team) if (L.canSkill(s, b, k)) { o = L.useSkill(s, b, k, rnd); if (o.down) break; }
      if (!o?.down) o = L.answer(s, b, rnd() < acc ? q.k : KEYS.find(k => k !== q.k));
      if (o.lost) return { win: false, turns };
      if (o.won) break; if (o.down) b.i++;
      assert.ok(turns < 400);
    }
    const w = L.winBattle(s, b); if (type === 'boss') { s.wins++; return { win: true, turns }; }
    if (w.relic) L.takeRelic(run, L.relicChoices(run, rnd)[0]);
  }
}
test('第一夜只教あ行，且打到首領時五個都學過', () => {
  for (let i = 0; i < 300; i++) { const s = L.newSave(), r = playNight(s, 1, rng(i)); assert.ok(r.win); assert.deepEqual(L.seenKeys(s), KEYS.slice(0, 5)); assert.deepEqual(L.newTonight(s), KEYS.slice(5)); }
});
test('難度：越熟越容易過關', () => {
  const rate = acc => { let w = 0, t = 0; for (let i = 0; i < 600; i++) { const r = playNight(L.newSave(), acc, rng(i * 7 + 1)); w += r.win; t += r.turns; } return [w / 600, t / 600]; };
  const [a, b, c] = [.6, .8, .92].map(rate); console.log('答對率 60/80/92% → 過關率、題數', a, b, c);
  assert.ok(a[0] < b[0] && b[0] < c[0]); assert.ok(b[0] > .5 && c[0] > .85);
});
test('兩夜之內能遇到全部十隻，之後可以全部收服', () => {
  const s = L.newSave(), r = rng(5); let n = 0; while (KEYS.some(k => !s.k[k].caught) && n < 20) { playNight(s, .9, r); n++; } console.log('全收服夜數', n); assert.ok(n <= 6);
});
test('答錯的假名很快會再出現', () => {
  const s = L.newSave(), r = rng(3); for (const k of KEYS) s.k[k].seen = 1; L.startRun(s, r); const b = L.startBattle(s, 'boss', r);
  const k = L.nextQuestion(s, b, r).k; L.answer(s, b, 'x'); const seen = [1, 2, 3].map(() => L.nextQuestion(s, b, r).k); assert.ok(seen.includes(k));
});
test('地圖每個點都走得到、走得出去', () => {
  for (let i = 0; i < 300; i++) { const m = L.makeMap(rng(i)); m.forEach((c, x) => { if (x === m.length - 1) return; const hit = new Set(c.flatMap(n => { assert.ok(n.to.length); return n.to; })); m[x + 1].forEach((_, y) => assert.ok(hit.has(y))); }); }
});
test('存檔碼來回一致，改壞會被擋下', () => {
  const s = L.newSave(), r = rng(9); playNight(s, .9, r); playNight(s, .9, r); s.run = null; const c = L.encode(s), d = L.decode('  ' + c + '\n');
  assert.deepEqual(d, s); assert.equal(L.decode(c.slice(0, -1) + (c.endsWith('0') ? '1' : '0')), null); assert.equal(L.decode('亂貼'), null); assert.deepEqual(L.decode(L.encode(L.newSave())), L.newSave());
});
