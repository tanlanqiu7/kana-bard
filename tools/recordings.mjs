// 把 Fukujinzuke 的真人錄音（Lingua Libre／Wikimedia Commons，CC BY 4.0）剪好、調整音量，放進 assets/voice
// 用法：node tools/recordings.mjs <暫存資料夾> [檔名…]（需要 ffmpeg；原始檔沒下載過才會去抓，來源網站限速很嚴）
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';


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

// 找出人聲的範圍（回傳取樣點起訖）與音量倍率。前後多留一點，避免切掉 k 的爆破音
export function voiceRange(d, sr) {
  const n = Math.round(sr * .01), db = []; let peak = 0;
  for (let i = 0; i + n <= d.length; i += n) { let s = 0; for (let j = i; j < i + n; j++) { s += d[j] * d[j]; peak = Math.max(peak, Math.abs(d[j])); } db.push(10 * Math.log10(s / n + 1e-12)); }
  if (!db.length || peak < 1e-4) return null;
  const top = Math.max(...db), floor = [...db].sort((a, b) => a - b)[Math.floor(db.length * .1)], th = Math.max(top - 38, Math.min(floor + 10, top - 20));
  // 從最大聲的地方往兩邊延伸，只跨過短暫的空隙，錄音前後的滑鼠聲就不會被算進來
  const loud = i => i >= 0 && i < db.length && db[i] > th, reach = (i, step, gap) => { for (let g = 1; g <= gap; g++) if (loud(i + step * g)) return reach(i + step * g, step, gap); return i; };
  const mid = db.indexOf(top), a = reach(mid, -1, 10), b = reach(mid, 1, 12);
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
    const { from, to, gain } = voiceRange(d, sr), out = d.slice(from, to), fade = sr * .008; out.forEach((x, i) => { out[i] = x * gain * Math.min(1, i / fade, (out.length - 1 - i) / fade); });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', sr, '-ac', '1', '-i', '-', '-b:a', '96k', fileURLToPath(new URL(`../assets/voice/${id}.mp3`, import.meta.url))], { input: Buffer.from(out.buffer) });
    console.log(id, r[1], (out.length / sr).toFixed(2) + ' 秒', '×' + gain.toFixed(1));
  }
}
