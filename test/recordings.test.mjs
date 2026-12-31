import test from 'node:test'; import assert from 'node:assert/strict';
import { existsSync } from 'node:fs'; import { voiceRange } from '../tools/recordings.mjs'; import { ALL, YOKAI, WORDS, baseOf, sound, romaji } from '../js/data.js';
test('每個假名和妖怪名字都有音檔', () => [...ALL.flatMap(k => [sound(k), 'n_' + baseOf(k), ...(YOKAI[k].eg ? ['w_' + romaji(YOKAI[k].eg)] : [])]), ...WORDS.map(x => 'w_' + romaji(x.w))].forEach(n => assert.ok(existsSync(new URL(`../assets/voice/${n}.mp3`, import.meta.url)), n)));
test('剪空白時保留開頭的小聲子音', () => {
  const sr = 48000, d = new Float32Array(sr).map(() => (Math.random() - .5) * .0004);
  for (let i = 0; i < sr * .02; i++) d[sr * .3 + i] = (Math.random() - .5) * .04; // k 的爆破
  for (let i = 0; i < sr * .25; i++) d[sr * .36 + i] = .3 * Math.sin(i * .03);
  for (let i = 0; i < 400; i++) { d[sr * .02 + i] = .05; d[sr * .95 + i] = .05; } // 滑鼠聲
  const r = voiceRange(d, sr); assert.ok(r.from <= sr * .3 && r.from > sr * .2); assert.ok(r.to >= sr * .61 && r.to < sr * .8); assert.ok(r.gain > 2 && r.gain < 3);
  assert.equal(voiceRange(new Float32Array(sr), sr), null);
});
test('整個詞的錄音：促音的停頓不會把詞剪成一半', () => {
  const sr = 44100, d = new Float32Array(sr * 2).map(() => (Math.random() - .5) * .0004); for (const t of [.5, 1]) for (let i = 0; i < sr * .2; i++) d[Math.round(sr * t) + i] = .3 * Math.sin(i * .03);
  const r = voiceRange(d, sr, true); assert.ok(r.from <= sr * .5 && r.to >= sr * 1.2); assert.ok(voiceRange(d, sr).to - voiceRange(d, sr).from < sr * .5);
});
