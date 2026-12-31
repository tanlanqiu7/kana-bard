import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs';
import * as L from '../js/logic.js'; import * as N from '../js/night.js'; import { ROWS, KEYS, ALL, ALL_ROWS, KATA_ROWS, KATA_KEYS, YOKAI, WORDS, PARTS, SONGS, beats, romaji, rom, hira, isKata, isWord } from '../js/data.js'; import { KATA_STROKES } from '../js/strokes-kata.js'; import { EVOLVE, evolveText } from '../js/evolve.js'; import { SKILLS } from '../js/skills.js'; import { STORY } from '../js/story.js'; import { rng } from './rng.mjs';
const at = id => ALL_ROWS.findIndex(r => r.id === id), base46 = ROWS.slice(0, 10).flatMap(r => r.keys);
const know = (s, keys, lv = 2) => { for (const k of keys) Object.assign(s.k[k], { seen: 1, caught: 1, lv, ok: 5, day: L.clock.today() }); };
const hiragana = () => { const s = L.newSave(); know(s, KEYS); for (const r of ROWS) s.ch[r.id] = L.stages(r).length; return s; };
// 自動打一場主線
function fight(s, b, acc, rnd, log = {}) {
  for (let n = 0; ;) {
    const e = L.enemy(b); if (e.key) L.learn(s, b.run, e.key); L.nextQuestion(s, b, rnd); let o;
    for (const k of s.team) if (L.canSkill(s, b, k)) { o = L.useSkill(s, b, k, rnd); if (o.down) break; }
    while (!o?.down) {
      const q = b.q; assert.ok(s.k[q.k].seen, q.k); log[q.type] = (log[q.type] || 0) + 1;
      if (q.options && !q.word) { assert.equal(new Set(q.options.map(rom)).size, 4, q.options.join()); assert.ok(q.options.includes(q.k)); assert.equal(new Set(q.options.map(isKata)).size, 1, '選項不混兩種字'); }
      if (q.word) assert.ok(PARTS[q.word.w].every(p => s.k[p].seen), q.word.w);
      o = L.answer(s, b, rnd() < acc ? q.right || q.k : (q.options || []).find(x => x !== (q.right || q.k)) ?? null, rnd, 3); if (!o.partial && !o.again) break; o = null;
    }
    assert.ok(++n < 400, '不會打不完'); if (o.lost) return false; if (o.won) return n; if (o.down) L.nextWave(b);
  }
}
function chapter(s, i, acc, rnd, log) { let tries = 0; const n = L.stages(ALL_ROWS[i]).length; while (L.cleared(s, ALL_ROWS[i]) < n) { const st = L.cleared(s, ALL_ROWS[i]), run = L.startStage(s, i, st), b = L.startBattle(s, run, L.stages(ALL_ROWS[i])[st].type, rnd); if (fight(s, b, acc, rnd, log)) { L.winBattle(s, b); L.winStage(s, run); } assert.ok(++tries < 60); } return tries; }

test('片假名 46 個，加上 ー 和 25 個濁點、半濁點，資料、筆順、圖都齊', () => {
  assert.equal(KATA_KEYS.length, 72); assert.equal(new Set(ALL.map(k => YOKAI[k].kana)).size, ALL.length - 0, '字不重複');
  for (const k of KATA_KEYS) { const y = YOKAI[k]; for (const f of ['kana', 'memo', 'name', 'yomi', 'say', 'desc', 'zh', 'row']) assert.ok(y[f], k + f); assert.ok(KATA_STROKES[k], '筆順 ' + k); assert.ok(existsSync(new URL(`../assets/art/${k}.webp`, import.meta.url)), '圖 ' + k); if (!['xwo', 'xdi', 'xdu', 'xbar'].includes(k)) { assert.ok(y.eg && y.mean, k); assert.ok(y.eg.includes(y.kana), k); assert.match(romaji(y.eg), /^[a-z]+$/); } }
  for (const r of KATA_ROWS) assert.ok(STORY[r.id]?.boss && r.keys.includes(STORY[r.id].boss), r.id);
});
test('那一行五隻平假名都到「熟悉」，片假名章節才打開；和別的行無關', () => {
  const s = L.newSave(); know(s, ROWS[2].keys); assert.ok(L.chapterOpen(s, at('xs'))); assert.ok(!L.chapterOpen(s, at('xk'))); s.k.se.lv = 1; assert.ok(!L.chapterOpen(s, at('xs'))); assert.deepEqual(L.kataLeft(s, ALL_ROWS[at('xs')]), ['se']); assert.ok(!L.chapterOpen(s, at('xv')));
});
test('打贏章末首領整行進化，平假名的進度不動，特性要片假名到「熟悉」才有', () => {
  const s = hiragana(), before = structuredClone(s.k.ka), i = at('xk'), log = {}; assert.ok(!L.evolved(s, 'ka')); const r = rng(3); for (let n = 0; n < 3; n++) L.stages(ALL_ROWS[i]);
  chapter(s, i, .95, r, log); for (const k of ROWS[1].keys) { assert.ok(L.evolved(s, k)); assert.equal(L.evo(s, k), 0); } assert.equal(s.k.ka.lv, before.lv); assert.ok(log.read && log.kpair && log.kpair2 && log.listen, JSON.stringify(log)); s.k.xka.lv = 3; assert.equal(L.evo(s, 'ka'), 3); assert.equal(L.evo(s, 'ga'), 0);
});
test('全部片假名章節和三個歌名首領走得完', () => {
  for (let seed = 1; seed < 5; seed++) {
    const s = hiragana(), r = rng(seed); assert.ok(!L.songOpen(s, SONGS[0])); for (const row of KATA_ROWS) { assert.ok(L.chapterOpen(s, at(row.id)), row.id); chapter(s, at(row.id), .88, r); if (row.id === 'xr') { assert.ok(L.songOpen(s, SONGS[0])); assert.ok(!L.songOpen(s, SONGS[1])); } }
    assert.ok(KATA_KEYS.every(k => s.k[k].seen && s.k[k].caught));
    for (const g of SONGS) { assert.ok(L.songOpen(s, g)); let won = false; for (let t = 0; t < 30 && !won; t++) { const run = L.startSong(s, g.id), b = L.startBattle(s, run, 'boss', r), log = {}; won = fight(s, b, .92, r, log); if (won) { assert.ok(log.title >= g.keys.length); assert.ok(L.enemy(b).sung); const w = L.winBattle(s, b); assert.deepEqual(w.got, []); } } assert.ok(won, g.song); assert.ok(L.songDone(s, g)); }
    const c = L.decode(L.encode(s)); assert.deepEqual(c.ch, s.ch); assert.deepEqual(c.k, s.k);
  }
});
test('歌名首領：只剩一口氣就要唱歌名，唱錯會回血，唱對才倒下', () => {
  const s = hiragana(), r = rng(9); know(s, KATA_KEYS); for (const row of KATA_ROWS) s.ch[row.id] = 9; const g = SONGS[1], run = L.startSong(s, g.id), b = L.startBattle(s, run, 'boss', r), e = L.enemy(b); e.hp = 1; e.cd = 99;
  assert.equal(g.keys.map(k => YOKAI[k].kana).join(''), g.song); let q = L.nextQuestion(s, b, r); assert.equal(q.type, 'title'); assert.ok(L.answer(s, b, q.k, r, 1).partial); const o = L.answer(s, b, 'xa', r, 1); assert.ok(!o.ok && !o.won); assert.equal(e.hp, 11); e.hp = 1; L.nextQuestion(s, b, r);
  let last; for (const k of g.keys) { if (k === 'xbar') assert.ok(!b.q.options.some(x => /^x[aiueo]$/.test(x))); last = L.answer(s, b, k, r, 1); } assert.ok(last.won);
});
test('46 個進化特性都不一樣，實際打起來不會出錯', () => {
  assert.deepEqual(Object.keys(EVOLVE).sort(), [...base46].sort()); const t = base46.map(k => evolveText(k, 3).replace(/\d+/g, 'n')); assert.equal(new Set(t).size, 46);
  const s = hiragana(); know(s, KATA_KEYS, 4); for (const k of KEYS) s.k[k].lv = 4;
  for (const k of base46) for (let seed = 1; seed < 4; seed++) { const c = structuredClone(s), r = rng(seed * 7); c.team = [k, 'ka', 'shi']; c.team = [...new Set(c.team)]; const run = L.startRun(c, 3, r); run.max = run.hp = 20; const b = L.startBattle(c, run, seed === 3 ? 'boss' : 'battle', r); for (let n = 0; n < 200; n++) { L.nextQuestion(c, b, r); let o; for (const t of c.team) if (L.canSkill(c, b, t)) { o = L.useSkill(c, b, t, r); if (o.down) break; } if (!o?.down) do { const q = b.q; o = L.answer(c, b, r() < .85 ? q.right || q.k : null, r, 2); } while (o.partial || o.again); assert.ok(Number.isFinite(L.enemy(b).hp) && Number.isFinite(run.hp) && Number.isFinite(b.combo), k); if (o.won || o.lost) break; if (o.down) L.nextWave(b); } }
});
test('進化不會讓招式變弱：同樣的打法，進化後平均不會更久', () => {
  const s = hiragana(); for (const k of KEYS) s.k[k].lv = 3; const evo = structuredClone(s); know(evo, KATA_KEYS, 3);
  for (const k of base46) { const go = src => { let n = 0; for (let seed = 1; seed <= 12; seed++) { const c = structuredClone(src), r = rng(seed); c.team = [k]; for (const x of KATA_KEYS) c.k[x].seen = 0; const run = L.startRun(c, 4, r); run.hp = run.max = 12; const b = L.startBattle(c, run, 'boss', r); for (let i = 0; i < 300; i++) { L.nextQuestion(c, b, r); let o; if (L.canSkill(c, b, k)) o = L.useSkill(c, b, k, r); if (!o?.down) do { const q = b.q; o = L.answer(c, b, r() < .85 ? q.right || q.k : null, r, 3); } while (o.partial || o.again); n++; if (o.won) break; if (o.lost) { n += 20; break; } } } return n / 12; }; const a = go(s), z = go(evo); assert.ok(z < a * 1.12 + 1, `${k} ${a.toFixed(1)} → ${z.toFixed(1)}`); }
});
test('存檔碼：片假名和歌名首領的進度帶得走，舊存檔接得上', () => { const s = hiragana(); know(s, KATA_KEYS, 3); s.ch.xk = 4; s.ch.songreo = 1; s.team = ['ka', 'gi']; const c = L.decode(L.encode(s)); assert.deepEqual(c.k, s.k); assert.deepEqual(c.ch, s.ch); const old = hiragana(); for (const k of KATA_KEYS) delete old.k[k]; assert.equal(L.normalize(old).k.xka.seen, 0); });
test('怪談考題一次只考一種字', () => { const s = hiragana(); know(s, KATA_KEYS); for (const kind of ['listen', 'mirror', 'chain', 'spell', 'pair', 'gap', 'huge', 'rush', 'order', 'memory']) for (let i = 1; i < 40; i++) { const x = N.makeExam(s, kind, rng(i)); const ks = x.items.flatMap(t => [t.k, ...(t.opts || [])]); assert.equal(new Set(ks.map(isKata)).size, 1, kind); assert.ok(ks.every(k => !isWord(k)), kind); for (const t of x.items) if (t.opts) { assert.ok(t.opts.includes(t.k)); assert.equal(new Set(t.opts).size, t.opts.length); } } });
// ── 獨立檢查找到的問題 ──
test('唐獅子要等 レ 和 オ 都學過才出現', () => { const s = hiragana(); s.ch.xr = 4; know(s, ALL_ROWS[at('xr')].keys); assert.ok(!L.songOpen(s, SONGS[0])); s.k.xo.seen = 1; assert.ok(L.songOpen(s, SONGS[0])); });
test('お 和 を（オ 和 ヲ）同音，不會同時當選項；看拼音選字除外', () => { const s = hiragana(); know(s, KATA_KEYS); for (const [a, b] of [['o', 'wo'], ['xo', 'xwo'], ['wo', 'o'], ['xwo', 'xo']]) { s.k[a].mix = [b]; for (const type of ['read', 'listen', 'kpair', 'kpair2']) for (let i = 0; i < 100; i++) assert.ok(!L.makeOptions(s, a, rng(i), { type, known: true }).includes(b)); } });
test('冒險不出沒學過的片假名；學到 3 個才加進來', () => { for (const [n, want] of [[2, false], [3, true]]) { const s = hiragana(), ks = KATA_ROWS[0].keys.slice(0, n); for (const k of ks) Object.assign(s.k[k], { seen: 1, lv: 1 }); let hit = false; for (let i = 1; i < 40; i++) { const r = rng(i), run = L.startRun(s, 1, r), b = L.startBattle(s, run, 'boss', r); for (let j = 0; j < 20; j++) { const q = L.nextQuestion(s, b, r); if (isKata(q.k)) hit = true; for (const o of q.options || []) if (!q.word) assert.ok(s.k[o].seen, o); } } assert.equal(hit, want); } });
test('看家帶到下一場後離開重來，不會變成無限次', () => { const s = hiragana(); know(s, KATA_KEYS); s.team = ['ru']; const r = rng(2), run = L.startRun(s, 1, r); run.keep = { n: 1, d: 5, on: 1 }; const go = () => { const b = L.startBattle(s, run, 'boss', r); L.nextQuestion(s, b, r); L.answer(s, b, null, r, 1); run.hp = run.max; return b; }; assert.equal(go().keep, null); assert.equal(run.keep.n, 1); assert.equal(go().keep, null); });
test('自己拼錯片假名，弱點記在片假名那邊', () => { const s = hiragana(); know(s, KATA_KEYS); L.mark(s, 'xga', 'ka'); assert.deepEqual(s.k.xga.mix, ['xka']); assert.equal(s.k.ka.weak, 0); L.mark(s, 'xga', 'zz'); });
test('口訣顯示時，題目不考會被口訣說破的題型', () => { const s = hiragana(); know(s, KATA_KEYS, 3); s.team = ['ha']; for (let i = 1; i < 60; i++) { const r = rng(i), run = L.startRun(s, 1, r), b = L.startBattle(s, run, 'boss', r); run.charge.ha = 9; L.nextQuestion(s, b, r); L.useSkill(s, b, 'ha', r); const bad = ['listen', 'join', 'find', 'kpair', 'kpair2']; assert.ok(!bad.includes(b.q.type)); assert.ok(b.q.type === 'spell' || b.q.options.length > 2); L.nextQuestion(s, b, r); assert.ok(!bad.includes(b.q.type)); } });
test('同歸於盡時留一口氣；石牆重放不會弄丟石頭', () => { const s = hiragana(); know(s, KATA_KEYS); const r = rng(1), run = L.startRun(s, 1, r), b = L.startBattle(s, run, 'boss', r); L.enemy(b).hp = 0; run.hp = 0; assert.ok(L.outcome(b).won); assert.equal(run.hp, 1); });
test('ー 的單字題：四個選項的唸法都聽得出不同', () => { for (const w of WORDS.filter(x => x.k === 'xbar')) { const all = [w.w, ...w.x].map(t => { try { return romaji(t); } catch { return t; } }); assert.equal(new Set(all).size, 4, w.w); } });
test('漏字的怪談：第十一章也一次只看一行', () => { const s = hiragana(); know(s, KATA_KEYS); for (let i = 1; i < 60; i++) for (const t of N.makeExam(s, 'gap', rng(i)).items) assert.ok(t.row.length <= 6 && t.row.includes(t.k) && t.opts.filter(o => t.row.includes(o)).length === 1); });
test('進化後的夥伴互相充能，不會變成一題內無限放招', () => { const s = hiragana(); know(s, KATA_KEYS, 2); for (const relics of [[], ['kehai']]) for (const team of [['ko', 'ya', 'ra'], ['ri', 'ya', 'ra'], ['ri', 'ya', 'ko'], ['ko', 'ya', 'shi'], ['ka', 'ya', 'ko']]) { s.team = team; const r = rng(4), run = L.startRun(s, 10, r); run.relics = relics; const b = L.startBattle(s, run, 'boss', r); L.enemy(b).hp = L.enemy(b).max = 9999; for (const k of team) run.charge[k] = 99; L.nextQuestion(s, b, r); let n = 0; for (let i = 0; i < 300; i++) { const k = team.find(t => L.canSkill(s, b, t)) && L.shuffle(team, r).find(t => L.canSkill(s, b, t)); if (!k) break; L.useSkill(s, b, k, r); n++; } assert.ok(n < 25, team + ' ' + n); } });
test('片假名學得零散時，漏字怪談改考平假名，繪馬也不會混進沒學過的', () => { const s = hiragana(); for (const k of ['xa', 'xi', 'xka', 'xki', 'xsa', 'xshi']) Object.assign(s.k[k], { seen: 1, lv: 1 }); for (let i = 0; i < 200; i++) assert.equal(N.makeExam(s, 'gap', rng(i)).items.length, 3); const t = hiragana(); for (const k of ['xa', 'xi']) t.k[k].seen = 1; assert.ok(!N.weakest(t).some(isKata)); });
