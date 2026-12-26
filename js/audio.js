// 假名發音是內建的真人錄音；少數妖怪名字先從 Wikimedia Commons 載入，載不到時用內建合成語音。三味線聲用程式合成。
import { KEYS, YOKAI } from './data.js';
import { RECORDINGS, recordingUrl, voiceRange } from './recordings.js';
let ctx, bus, voiceNode, said = 0; const buf = {}, raw = {};
export const audio = { voice: true, sfx: true };

for (const k of KEYS) for (const n of [k, 'n_' + k]) raw[n] = fetch(`assets/voice/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => null);

// 真人錄音：一次抓 3 個，抓過的留在瀏覽器快取
const rec = {}, recBuf = {}, wake = {};
async function grab(url) {
  let store; try { store = await caches.open('kana-voice-1'); const hit = await store.match(url); if (hit) return hit.arrayBuffer(); } catch { /* 沒有快取功能就直接抓 */ }
  const r = await fetch(url); if (!r.ok) throw new Error(r.status);
  try { await store?.put(url, r.clone()); } catch { /* 空間不足也沒關係 */ }
  return r.arrayBuffer();
}
for (const id in RECORDINGS) rec[id] = new Promise(r => { wake[id] = r; });
const queue = Object.keys(RECORDINGS);
const lane = async () => { for (let id; (id = queue.shift());) wake[id](await grab(recordingUrl(id)).catch(() => null)); };
lane(); lane(); lane();

const decode = a => new Promise((ok, no) => { const p = ctx.decodeAudioData(a, ok, no); p?.catch?.(() => {}); });
function tidy(b) {
  const d = b.getChannelData(0), r = voiceRange(d, b.sampleRate); if (!r) return null;
  const out = ctx.createBuffer(1, r.to - r.from, b.sampleRate), o = out.getChannelData(0), f = Math.round(b.sampleRate * .008);
  for (let i = 0; i < o.length; i++) o[i] = d[r.from + i] * r.gain * Math.min(1, i / f, (o.length - 1 - i) / f);
  return out;
}

// iPhone 等瀏覽器要先有觸碰才准出聲：每次觸碰都確認聲音是醒著的
export function unlock() {
  try {
    if (!ctx) {
      if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhone 靜音鍵開著也能聽發音
      ctx = new (window.AudioContext || window.webkitAudioContext)(); bus = ctx.createDynamicsCompressor(); bus.connect(ctx.destination);
      for (const n in raw) buf[n] = raw[n].then(a => a && decode(a)).catch(() => null);
      for (const n in rec) recBuf[n] = rec[n].then(a => a && decode(a)).then(b => b && tidy(b)).catch(() => null);
    }
    if (ctx.state !== 'running') ctx.resume();
  } catch { /* 沒有聲音也能玩 */ }
}

function speak(text) { try { const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = .8; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* 略 */ } }

export async function say(k, name = false) {
  if (!audio.voice) return;
  const id = name ? 'n_' + k : k, turn = ++said;
  const b = await Promise.race([recBuf[id], new Promise(r => setTimeout(r, 1500))]) || await buf[id];
  if (turn !== said) return; // 等待時又點了別的聲音
  if (!b) return speak(name ? YOKAI[k].yomi : YOKAI[k].kana);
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
