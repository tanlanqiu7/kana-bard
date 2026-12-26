// 日文真人錄音：Fukujinzuke（Lingua Libre／Wikimedia Commons，CC BY 4.0）
// [Commons 的檔案目錄, 錄音的詞]。n_ 開頭是妖怪名字；沒列出的名字用 assets/voice 的合成語音
export const RECORDINGS = {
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
const BASE = 'https://upload.wikimedia.org/wikipedia/commons/';
export const recordingUrl = id => RECORDINGS[id] && `${BASE}${RECORDINGS[id][0]}/LL-Q5287_%28jpn%29-Fukujinzuke-${encodeURIComponent(RECORDINGS[id][1])}.wav`;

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
