// 把 Fukujinzuke 的真人錄音（Lingua Libre／Wikimedia Commons，CC BY 4.0）剪好、調整音量，放進 assets/voice
// 用法：node tools/recordings.mjs <暫存資料夾> [檔名…]（需要 ffmpeg；原始檔沒下載過才會去抓，來源網站限速很嚴）
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { createHash } from 'node:crypto';
import { KEYS, KATA_KEYS, YOKAI, WORDS, isYoon, romaji } from '../js/data.js';

// 檔名: 錄音的詞。n_ 開頭是妖怪名字（整個詞有錄音的才列；其他由 names.py 用單音拼）
const RECORDINGS = {
  a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
  sa: 'さ', shi: 'し', su: 'す', se: 'せ', so: 'そ',
  ta: 'た', chi: 'ち', tsu: 'つ', te: 'て', to: 'と',
  na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', fu: 'ふ', he: 'へ', ho: 'ほ',
  ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
  ya: 'や', yu: 'ゆ', yo: 'よ', ra: 'ら', ri: 'り',
  ru: 'る', re: 'れ', ro: 'ろ', wa: 'わ', wo: 'を',
  n: 'ん',
  ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご', za: 'ざ', ji: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ', da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど',
  ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ', pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  ...Object.fromEntries(KEYS.filter(isYoon).map(k => [k, YOKAI[k].kana])),
  ...Object.fromEntries(WORDS.map(x => ['w_' + romaji(x.w), x.w])),
  ...Object.fromEntries(KATA_KEYS.filter(k => YOKAI[k].eg).map(k => ['w_' + romaji(YOKAI[k].eg), YOKAI[k].eg])),
  n_o: 'おに', n_ki: '狐', n_n: 'ん',
};
// Commons 的目錄是檔名的 md5
const url = word => { const f = `LL-Q5287_(jpn)-Fukujinzuke-${word}.wav`, h = createHash('md5').update(f).digest('hex'); return `https://upload.wikimedia.org/wikipedia/commons/${h[0]}/${h.slice(0, 2)}/${encodeURIComponent(f)}`; };

// 找出人聲的範圍（回傳取樣點起訖）與音量倍率。前後多留一點，避免切掉 k 的爆破音
// 整個詞的錄音中間有促音的停頓，word 為真時可以跨過 0.4 秒
export function voiceRange(d, sr, word = false) {
  const n = Math.round(sr * .01), db = []; let peak = 0;
  for (let i = 0; i + n <= d.length; i += n) { let s = 0; for (let j = i; j < i + n; j++) { s += d[j] * d[j]; peak = Math.max(peak, Math.abs(d[j])); } db.push(10 * Math.log10(s / n + 1e-12)); }
  if (!db.length || peak < 1e-4) return null;
  const top = Math.max(...db), floor = [...db].sort((a, b) => a - b)[Math.floor(db.length * .1)], th = Math.max(top - 38, Math.min(floor + 10, top - 20));
  // 從最大聲的地方往兩邊延伸，只跨過短暫的空隙，錄音前後的滑鼠聲就不會被算進來
  const loud = i => i >= 0 && i < db.length && db[i] > th, reach = (i, step, gap) => { for (let g = 1; g <= gap; g++) if (loud(i + step * g)) return reach(i + step * g, step, gap); return i; };
  const mid = db.indexOf(top), a = reach(mid, -1, word ? 40 : 10), b = reach(mid, 1, word ? 40 : 12);
  return { from: Math.max(0, (a - 6) * n), to: Math.min(d.length, (b + 11) * n), gain: Math.min(12, .85 / peak) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2], sr = 44100; mkdirSync(dir, { recursive: true });
  const only = process.argv.slice(3);
  for (const [id, r] of Object.entries(RECORDINGS)) {
    if (only.length && !only.includes(id)) continue;
    const f = `${dir}/${id}.wav`;
    if (!existsSync(f)) {
      const res = await fetch(url(r), { headers: { 'User-Agent': 'kana-study-game/0.1' } }); if (!res.ok) throw new Error(`${id}：${res.status}，請等 ${res.headers.get('retry-after')} 秒再試`);
      writeFileSync(f, Buffer.from(await res.arrayBuffer())); await new Promise(r => setTimeout(r, 20000));
    }
    const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', sr, '-f', 'f32le', '-']), d = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
    const { from, to, gain } = voiceRange(d, sr, id.startsWith('w_')), out = d.slice(from, to), fade = sr * .008; out.forEach((x, i) => { out[i] = x * gain * Math.min(1, i / fade, (out.length - 1 - i) / fade); });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', sr, '-ac', '1', '-i', '-', '-b:a', '96k', fileURLToPath(new URL(`../assets/voice/${id}.mp3`, import.meta.url))], { input: Buffer.from(out.buffer) });
    console.log(id, r, (out.length / sr).toFixed(2) + ' 秒', '×' + gain.toFixed(1));
  }
}
