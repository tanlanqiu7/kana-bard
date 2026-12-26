// 把 Fukujinzuke 的真人錄音（Lingua Libre／Wikimedia Commons，CC BY 4.0）剪好、調整音量，放進 assets/voice
// 用法：node tools/recordings.mjs <暫存資料夾> [檔名…]（需要 ffmpeg；原始檔沒下載過才會去抓，來源網站限速很嚴）
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { voiceRange } from '../js/recordings.js';

// 檔名: [Commons 的檔案目錄, 錄音的詞]。n_ 開頭是妖怪名字
const RECORDINGS = {
  a: ['a/a4', 'あ'],
  i: ['2/2e', 'い'],
  u: ['4/49', 'う'],
  e: ['4/40', 'え'],
  o: ['5/5b', 'お'],
  ka: ['f/f8', 'か'],
  ki: ['8/8c', 'き'],
  ku: ['d/d0', 'く'],
  ke: ['a/ae', 'け'],
  ko: ['8/84', 'こ'],
  n_o: ['2/2d', 'おに'],
  n_ki: ['a/a5', '狐'],
};
const url = ([dir, word]) => `https://upload.wikimedia.org/wikipedia/commons/${dir}/LL-Q5287_%28jpn%29-Fukujinzuke-${encodeURIComponent(word)}.wav`;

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
    const { from, to, gain } = voiceRange(d, sr), out = d.slice(from, to), fade = sr * .008; out.forEach((x, i) => { out[i] = x * gain * Math.min(1, i / fade, (out.length - 1 - i) / fade); });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', sr, '-ac', '1', '-i', '-', '-b:a', '96k', fileURLToPath(new URL(`../assets/voice/${id}.mp3`, import.meta.url))], { input: Buffer.from(out.buffer) });
    console.log(id, r[1], (out.length / sr).toFixed(2) + ' 秒', '×' + gain.toFixed(1));
  }
}
