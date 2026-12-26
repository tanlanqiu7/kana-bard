import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs';
import { MORE_ROWS, MORE_YOKAI } from '../js/yokai-more.js'; import { YOKAI } from '../js/data.js'; import { STROKES } from '../js/strokes.js';
const keys = MORE_ROWS.flatMap(r => r.keys), has = f => existsSync(new URL('../assets/' + f, import.meta.url));
test('36 個新假名都有妖怪，而且沒有重複', () => {
  assert.equal(keys.length, 36); assert.deepEqual(Object.keys(MORE_YOKAI), keys);
  assert.equal(new Set([...'あいうえおかきくけこ', ...keys.map(k => MORE_YOKAI[k].kana)]).size, 46);
  for (const r of MORE_ROWS) for (const k of r.keys) assert.equal(MORE_YOKAI[k].row, r.id);
});
test('資料齊全，名字以那個假名開頭、沒有拗音', () => {
  for (const k of keys) { const y = MORE_YOKAI[k]; for (const f of Object.keys(YOKAI.a).filter(f => f !== 'skill')) assert.ok(y[f], `${k}.${f}`); assert.ok(y.yomi.startsWith(y.kana), k); assert.doesNotMatch(y.yomi, /[ゃゅょ]/); }
});
test('筆順、圖和聲音檔都在', () => {
  for (const k of keys) { assert.ok(STROKES[k]?.length, k); for (const f of [`art/${k}.webp`, `voice/${k}.mp3`, `voice/n_${k}.mp3`]) assert.ok(has(f), f); } assert.ok(has('art/boss_n.webp'));
});
test('46 隻妖怪都有圖鑑介紹，長度適合手機，原創的有註明', async () => {
  const { LORE } = await import('../js/lore.js'); assert.deepEqual(Object.keys(LORE), ['a', 'i', 'u', 'e', 'o', 'ka', 'ki', 'ku', 'ke', 'ko', ...keys]);
  for (const [k, t] of Object.entries(LORE)) { assert.ok(t.length >= 70 && t.length <= 170, `${k} ${t.length}`); assert.ok(t.includes('\n') && !/[<>]/.test(t), k); } for (const k of ['ri', 'n']) assert.match(LORE[k], /本作原創/);
});
