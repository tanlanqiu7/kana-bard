import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../js/logic.js'; import { KEYS as ALL, YOKAI } from '../js/data.js'; import { SKILLS, skillText } from '../js/skills.js'; import { rng } from './rng.mjs';
const KEYS = ALL.filter(k => !YOKAI[k].base), save = lv => { const s = L.newSave(); for (const k of KEYS) s.k[k] = { ...s.k[k], seen: 1, caught: 1, lv, ok: 9, streak: 2, day: L.clock.today() }; return s; };
function setup(lv, team, { type = 'battle', hp = 6, combo = 0, sung = 0, uses = 0, foe = 1, cd, story = false } = {}) {
  const s = save(lv), r = rng(3); s.team = team; const run = story ? L.startStage(s, 2, 2) : L.startRun(s, 3, r), b = L.startBattle(s, run, type, r); run.max = 6; run.hp = hp; b.combo = combo; b.sung = KEYS.slice(0, sung); for (const k of team) { b.uses[k] = uses; run.charge[k] = 9; }
  const e = L.enemy(b); e.hp = Math.ceil(e.max * foe); if (cd) e.cd = cd; L.nextQuestion(s, b, r); return { s, b, r, e, run };
}
test('46 招說明都不同，去掉數字也不同', () => { for (const lv of [2, 3, 4]) assert.equal(new Set(KEYS.map(k => skillText(k, lv).replace(/\d+/g, '#'))).size, 46); assert.equal(new Set(KEYS.map(k => SKILLS[k].name)).size, 46); assert.equal(Object.keys(SKILLS).length, ALL.length); for (const k of ALL) assert.ok(SKILLS[k].v.length === 3 && skillText(k, 3)); });
test('升級一定變強：每招每級至少一個數字變大，沒有變小', () => { for (const k of KEYS) { const v = SKILLS[k].v; for (const i of [1, 2]) assert.ok(v[i].every((n, j) => n >= v[i - 1][j]), k); assert.ok(v[2].some((n, j) => n > v[0][j]), k); } });
// 每種情況都試兩種：後面還有一隻、只有一隻強敵
test('直接傷害的招式：每一招都有自己最強的時候，沒有純弱化版', () => {
  const ks = KEYS.filter(k => SKILLS[k].kind === '傷害'), base = [{}, { foe: .4 }, { hp: 2 }, { combo: 9 }, { sung: 6 }, { sung: 6, uses: 1 }, { combo: 9, uses: 1 }, { uses: 4 }, { uses: 1 }, { cd: 1 }, { hp: 2, cd: 1, uses: 1 }], cases = [...base, ...base.map(c => ({ ...c, type: 'elite' }))];
  for (const lv of [2, 3, 4]) {
    const m = Object.fromEntries(ks.map(k => [k, cases.map(c => { const { s, b, r } = setup(lv, [k], c), sum = () => b.waves.reduce((a, w) => a + w.hp, 0); b.waves.forEach(w => { w.hp += 200; w.max += w === L.enemy(b) && c.foe ? 900 : 200; }); const a = sum(); L.useSkill(s, b, k, r); return a - sum(); })]));
    for (const a of ks) for (const c of ks) if (a !== c) assert.ok(m[a].some((n, i) => n > m[c][i]), `${lv} 級：${a} 不如 ${c}`);
  }
});
test('每一招在冒險和主線都能發動，用過後能繼續打完', () => {
  for (const story of [false, true]) for (const lv of [2, 4]) for (const k of KEYS) { const { s, b, r, run } = setup(lv, [k, k === 'ra' ? 'a' : 'ra', 'ka'].filter((x, i, a) => a.indexOf(x) === i), { story, hp: 5, combo: 5 }); const o = L.useSkill(s, b, k, r); assert.ok(o, k); run.max = run.hp = 99; for (const e of b.waves) if (e.sand || e.tofu) assert.ok(1);
    for (let i = 0; i < 400; i++) { if (L.enemy(b).hp <= 0) { if (b.i === b.waves.length - 1) break; L.nextWave(b); } L.nextQuestion(s, b, r); let x; do x = L.answer(s, b, r() < .7 ? b.q.k : 'x', r, 2); while (x.partial || x.again); assert.ok(L.status(b)); assert.ok(i < 399, k); } }
});
test('幾個特別的招式', () => {
  let { s, b, r, run } = setup(2, ['ne'], { hp: 1 }); L.useSkill(s, b, 'ne', r); L.answer(s, b, null, r); assert.equal(run.hp, 2); assert.ok(!L.canSkill(s, b, 'ne'));
  ({ s, b, r, run } = setup(2, ['te'])); L.useSkill(s, b, 'te', r); const miss = s.k[b.q.k].miss, k = b.q.k; assert.ok(L.answer(s, b, 'x', r).again); assert.equal(run.hp, 6); L.answer(s, b, k, r); assert.equal(s.k[k].miss, miss + 1); assert.equal(s.k[k].ok, 9);
  ({ s, b, r } = setup(2, ['no'])); const old = b.q.k; L.useSkill(s, b, 'no', r); assert.notEqual(b.q.k, old); assert.ok(b.retry.some(x => x.k === old));
  ({ s, b, r } = setup(2, ['ma'])); assert.ok(L.limitOf(s, b) > 0); L.useSkill(s, b, 'ma', r); assert.equal(L.limitOf(s, b), 0);
  ({ s, b, r } = setup(2, ['ro'])); L.useSkill(s, b, 'ro', r); const [n] = b.next; assert.equal(L.nextQuestion(s, b, r).k, n); assert.notEqual(b.q.type, 'listen');
});
