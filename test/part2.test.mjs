import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs';
import * as L from '../js/logic.js'; import { ROWS, KEYS, ALL, YOKAI, WORDS, PARTS, beats, romaji, rom, isWord, isYoon, same, baseOf } from '../js/data.js'; import { makeExam } from '../js/night.js'; import { ROWS2 } from '../js/part2.js'; import { STROKES } from '../js/strokes.js'; import { rng } from './rng.mjs';
const keys = ROWS2.flatMap(r => r.keys), full = () => { const s = L.newSave(); for (const k of KEYS) Object.assign(s.k[k], { seen: 1, caught: 1, lv: 2, ok: 5, day: L.clock.today() }); return s; };
test('濁音 20、半濁音 5、拗音 33、促音 1、長音 5，資料和圖都齊', () => {
  const n = m => keys.filter(k => YOKAI[k].mood === m).length; assert.deepEqual(['怒', '笑', '合', '縮', '長'].map(n), [20, 5, 33, 1, 5]); assert.equal(ROWS.length, 22); assert.equal(new Set(KEYS.map(k => YOKAI[k].kana)).size, KEYS.length);
  for (const k of keys) { const y = YOKAI[k]; for (const f of ['kana', 'row', 'base', 'name', 'yomi', 'zh', 'say', 'memo', 'desc']) assert.ok(y[f], k + f); assert.ok(existsSync(new URL(`../assets/art/${k}.webp`, import.meta.url)), k); if (isYoon(k)) assert.ok(STROKES[y.head] && STROKES['s_' + y.ride]); else if (!isWord(k)) assert.ok(STROKES[k], k); }
});
test('單字：拍數、拼音、錯的選項都分得開', () => {
  for (const [w, n, r] of [['がっこう', 4, 'gakkou'], ['きょう', 2, 'kyou'], ['おばあさん', 5, 'obaasan'], ['こっち', 3, 'kotchi'], ['せんせい', 4, 'sensei'], ['だいじょうぶ', 5, 'daijoubu']]) { assert.equal(beats(w).length, n); assert.equal(romaji(w), r); }
  assert.deepEqual(PARTS['がっこう'], ['ga', 'lq', 'ko', 'u', 'lo']); for (const x of WORDS) { assert.ok(PARTS[x.w].every(p => ALL.includes(p)), x.w); if (x.k) assert.equal(new Set([x.w, ...x.x]).size, 4, x.w); }
  for (const k of KEYS.filter(isWord)) { const s = L.newSave(); for (const r of ROWS) { for (const t of r.keys) s.k[t].seen = 1; if (r.keys.includes(k)) assert.ok(L.wordsFor(s, k).length >= 2, k); } }
});
test('ぢ じ、づ ず 不會同時當選項，選項的拼音也不重複', () => { const s = full(); for (let i = 0; i < 400; i++) for (const [a, b] of [['di', 'ji'], ['zu', 'du']]) for (const type of ['read', 'listen']) { const o = L.makeOptions(s, a, rng(i), { type }); assert.ok(!o.includes(b)); assert.equal(new Set(o.map(rom)).size, 4); } assert.ok(same('di', 'ji') && L.spellOk('di', 'ji') && L.spellOk('du', 'zu') && L.spellOk('ja', 'zya') && L.spellOk('cha', 'tya') && !L.spellOk('ji', 'gi')); });
test('只學過清音時，選項不會跑出還沒教的濁音和拗音', () => { const s = L.newSave(); for (const k of ROWS[1].keys) s.k[k].seen = 1; for (let i = 0; i < 200; i++) for (const k of ROWS[1].keys) assert.ok(L.makeOptions(s, k, rng(i)).every(x => !YOKAI[x].base)); });
test('單字題和拼合體：選對的答案算對，選錯算錯', () => {
  const s = full(), r = rng(5), run = L.startRun(s, 1, r), seen = {}; for (let i = 0; i < 600; i++) { const b = L.startBattle(s, run, 'boss', r); for (const t of KEYS) s.k[t].streak = 2; const k = ['lq', 'lo', 'kya'][i % 3]; b.q = null; run.hp = run.max; b.waves[0].cd = 9; b.waves[0].key = k; if (k !== 'kya') b.next = [k]; const q = L.nextQuestion(s, b, r); if (k === 'kya' ? q.type !== 'join' : q.k !== k) continue; seen[q.type] = 1;
    const right = q.type === 'join' ? L.joined(YOKAI[q.k].head, YOKAI[q.k].ride) : q.right || k; assert.ok(L.answer(s, b, right, r, 2).ok); if (q.right) { b.q.graded = false; assert.ok(!L.answer(s, b, q.options.find(o => o !== q.right), r, 2).ok); } } for (const t of ['beat', 'pair', 'join']) assert.ok(seen[t], t);
});
test('隊伍不會自動帶同一隻妖怪的兩種相', () => { const s = L.newSave(); s.team = ['ka']; s.k.ga.seen = 1; s.k.ga.ok = 5; const run = L.startStage(s, 10, 0), b = L.startBattle(s, run, 'learn', rng(1)); L.winBattle(s, b); assert.ok(s.k.ga.caught); assert.deepEqual(s.team, ['ka']); });
test('舊玩家的存檔接得上：第 11 章打開，原本的進度不變', () => { const s = L.newSave(); for (const r of ROWS.slice(0, 10)) { s.ch[r.id] = L.stages(r).length; for (const k of r.keys) Object.assign(s.k[k], { seen: 1, caught: 1, lv: 3, ok: 9 }); } const old = structuredClone(s); for (const k of keys) delete old.k[k]; const n = L.normalize(old); assert.deepEqual(n, s); assert.equal(L.nextChapter(n), 10); assert.ok(L.chapterOpen(n, 10)); assert.deepEqual(L.decode(L.encode(n)), n); });
test('看一角猜字：看不到濁點的角落，選項不會有同一隻的別種相', () => { const s = full(); for (let i = 0; i < 400; i++) for (const x of makeExam(s, 'huge', rng(i)).items) assert.ok(x.corner === 1 || new Set(x.opts.map(baseOf)).size === x.opts.length); });
test('看過答案或口訣時不考拼合體；打到內部的鍵名不會記成搞混', () => {
  const s = full(), r = rng(8), run = L.startRun(s, 1, r); s.k.kya.streak = 3; for (let i = 0; i < 300; i++) { const b = L.startBattle(s, run, 'boss', r); b.next = ['kya']; assert.notEqual(L.nextQuestion(s, b, r).type, 'join'); }
  const b = L.startBattle(s, run, 'boss', r); b.q = { k: 'na', type: 'spell', cut: [], plus: 0 }; L.answer(s, b, 'la', r, 2); assert.deepEqual(s.k.na.mix, []); assert.equal(s.k.la.weak, 0);
});
