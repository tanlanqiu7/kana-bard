// 發音都是內建音檔（Fukujinzuke 的真人錄音，見 README）；三味線聲用程式合成。音檔用到才載。
import { YOKAI, baseOf, sound, isWord, romaji } from './data.js';
let ctx, bus, voiceNode; const buf = {}, raw = {};
export const audio = { voice: true, sfx: true };

const fetchVoice = n => raw[n] ||= fetch(`assets/voice/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => { delete raw[n]; return null; });
export const preload = keys => keys.forEach(k => fetchVoice(sound(k)));
export const wordFile = w => 'w_' + romaji(w);
const voice = n => ctx && (buf[n] ||= fetchVoice(n).then(a => a && new Promise((ok, no) => { const p = ctx.decodeAudioData(a.slice(0), ok, no); p?.catch?.(() => {}); })).catch(() => null).then(b => { if (!b) delete buf[n]; return b; }));

// iPhone 等瀏覽器要先有觸碰才准出聲：每次觸碰都確認聲音是醒著的
export function unlock() {
  try {
    if (!ctx) {
      if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhone 靜音鍵開著也能聽發音
      ctx = new (window.AudioContext || window.webkitAudioContext)(); bus = ctx.createDynamicsCompressor(); bus.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume();
  } catch { /* 沒有聲音也能玩 */ }
}

function speak(text) { return new Promise(r => { try { const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = .8; u.onend = u.onerror = r; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { r(); } }); }

let turn = 0;
// k 是假名的鍵；name 為真唸妖怪名字（合體的先唸本尊再唸騎的那隻）。sayWord 唸整個詞
export async function say(k, name = false) {
  if (name && YOKAI[k].ride) { const p = say(baseOf(k), true), t = turn; await p; return t === turn ? say(YOKAI[k].ride, true) : undefined; }
  if (!name && isWord(k)) return sayWord(YOKAI[k].ex); return play(name ? 'n_' + baseOf(k) : sound(k), name ? YOKAI[k].yomi : YOKAI[k].kana);
}
export const sayWord = w => play(wordFile(w), w);
async function play(id, text) {
  if (!audio.voice) return;
  const me = ++turn, b = await voice(id);
  if (me !== turn) return;
  if (!b) return speak(text);
  try { voiceNode?.stop(); } catch { /* 已停止 */ }
  const s = voiceNode = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 1.25; s.buffer = b; s.connect(g).connect(bus); s.start();
  return new Promise(r => { s.onended = r; setTimeout(r, b.duration * 1000 + 200); });
}

// 撥弦（Karplus–Strong）
const strings = {};
function pluck(freq, at = 0, vol = .3, dur = 1.1) {
  if (!audio.sfx || !ctx) return;
  const sr = ctx.sampleRate, id = freq + '_' + dur;
  if (!strings[id]) {
    const n = Math.floor(sr * dur), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), p = Math.round(sr / freq), z = new Float32Array(p);
    for (let i = 0; i < p; i++) z[i] = Math.random() * 2 - 1;
    for (let i = 0, j = 0; i < n; i++, j = (j + 1) % p) { const v = z[j]; z[j] = (v + z[(j + 1) % p]) * .4965; d[i] = v * Math.min(1, (n - i) / 2000); }
    for (let i = 0; i < 500; i++) d[i] += (Math.random() * 2 - 1) * .5 * (1 - i / 500); // 撥子打在皮上的聲音
    strings[id] = b;
  }
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = strings[id]; g.gain.value = vol; s.connect(g).connect(bus); s.start(ctx.currentTime + at);
}
function drum(at = 0, f = 90, vol = .5) {
  if (!audio.sfx || !ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f * .6, t + .18); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g).connect(bus); o.start(t); o.stop(t + .4);
}
const MIYAKO = [293.66, 311.13, 392, 440, 466.16, 587.33, 622.25, 783.99]; // 都節音階
export const sfx = {
  tap: () => pluck(MIYAKO[2], 0, .12, .5),
  hit: combo => { pluck(MIYAKO[Math.min(7, combo)], 0, .34); drum(0, 120, .25); },
  miss: () => { pluck(155.56, 0, .3, .7); pluck(146.83, .03, .3, .7); },
  hurt: () => drum(0, 70, .7),
  skill: () => [0, 2, 3, 5].forEach((n, i) => pluck(MIYAKO[n], i * .06, .28)),
  seal: () => { drum(0, 80, .7); [5, 4, 3, 5].forEach((n, i) => pluck(MIYAKO[n], .15 + i * .13, .3)); },
  win: () => [0, 1, 3, 4, 5, 4, 5, 7].forEach((n, i) => pluck(MIYAKO[n], i * .17, .34, 1.6)),
  lose: () => [4, 3, 1, 0].forEach((n, i) => pluck(MIYAKO[n] / 2, i * .32, .36, 1.6)),
};
