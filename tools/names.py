# 用 Fukujinzuke 的單音錄音拼出妖怪名字（CC BY 4.0，有修改：剪接、調整音高與長度）
# 用法：python3 tools/names.py <放單音 wav 的資料夾> [輸出資料夾]（pip install pyworld scipy numpy soundfile，另需 ffmpeg）
import subprocess, sys
import numpy as np, pyworld as pw, soundfile as sf
from scipy.signal import resample_poly

SR, HOP = 44100, 5.0  # HOP：每格毫秒
LOW, HIGH = 192., 246.  # 日語重音的低、高音（Hz），接近錄音者本來的音高
# 每一拍：[單音, 高低]。Q 是促音（停頓），- 是把前一個母音拉長
NAMES = {
    'n_a': 'a:L zu:H ki:H a:H ra:L i:L', 'n_i': 'i:L Q:H ta:H n:H mo:H me:L n:L', 'n_u': 'u:L mi:H bo:H -:L zu:L',
    'n_e': 'e:L n:H e:H n:L ra:L', 'n_ka': 'ka:L Q:H pa:H', 'n_ku': 'ku:L ra:H ma:H te:H n:L gu:L',
    'n_ke': 'ke:L u:H ke:H ge:L n:L', 'n_ko': 'ko:L da:H ma:H',
    'n_sa': 'sa:L to:H ri:H', 'n_shi': 'shi:L ro:H he:H bi:H', 'n_su': 'su:L na:H ka:H ke:H ba:H ba:L', 'n_se': 'se:H ko:L', 'n_so': 'so:L de:H hi:H ki:H ko:H zo:L -:L',
    'n_ta': 'ta:H nu:L ki:L', 'n_chi': 'chi:H mi:L', 'n_tsu': 'tsu:L chi:H gu:L mo:L', 'n_te': 'te:H no:L me:L', 'n_to': 'to:L -:H fu:H ko:H zo:L -:L',
    'n_na': 'na:L ma:H zu:H', 'n_ni': 'ni:L ko:H n:H bo:H -:H no:H hi:H', 'n_nu': 'nu:L ri:H ka:H be:H', 'n_ne': 'ne:L ko:H ma:H ta:H', 'n_no': 'no:L Q:H pe:H ra:H bo:L -:L',
    'n_ha': 'ha:L ku:H ta:H ku:H', 'n_hi': 'hi:H hi:L', 'n_fu': 'fu:L ta:H ku:H chi:H o:H n:L na:L', 'n_he': 'he:L -:H ke:H ga:L ni:L', 'n_ho': 'ho:L ne:H ka:H ra:L ka:L sa:L',
    'n_ma': 'ma:L ku:H ra:H ga:H e:L shi:L', 'n_mi': 'mi:L zu:H chi:H', 'n_mu': 'mu:L ka:H de:H', 'n_me': 'me:L n:H re:H -:L ki:L', 'n_mo': 'mo:L ku:H mo:H ku:H re:L n:L',
    'n_ya': 'ya:L ta:H ga:H ra:L su:L', 'n_yu': 'yu:L ki:H o:H n:L na:L', 'n_yo': 'yo:L su:H zu:L me:L',
    'n_ra': 'ra:L i:H ji:H n:H', 'n_ri': 'ri:H n:L', 'n_ru': 'ru:L su:H ga:L mi:L', 'n_re': 're:H -:L ki:L', 'n_ro': 'ro:L ku:H ro:H ku:L bi:L',
    'n_wa': 'wa:L i:H ra:H', 'n_wo': 'wo:H ro:L chi:L',
}

def load(path):
    x, sr = sf.read(path); x = x if x.ndim == 1 else x.mean(1)
    if sr != SR: x = resample_poly(x, SR, sr)
    n = SR // 100; db = np.array([10 * np.log10((x[i:i + n] ** 2).mean() + 1e-12) for i in range(0, len(x) - n, n)])
    th = max(db.max() - 38, min(np.percentile(db, 10) + 10, db.max() - 20)); a = b = int(db.argmax())
    while (c := [i for i in range(max(0, a - 10), a) if db[i] > th]): a = c[0]
    while (c := [i for i in range(b + 1, min(len(db), b + 13)) if db[i] > th]): b = c[-1]
    x = x[max(0, a - 2) * n:(b + 3) * n]; return x / np.sqrt((x ** 2).mean()) * .1

STOPS = ('k', 't', 'p')
def hiss(k): return .12 if k[0] == 's' else .1 if k in ('chi', 'tsu') else .09 if k[0] in 'hf' else 0  # s、h、ch、ts 的氣音最長幾秒
def voiceless(k): return k[0] in STOPS or hiss(k) > 0
class Mora:
    def __init__(self, path):
        x = np.ascontiguousarray(load(path)); self.x = x; f0, t = pw.harvest(x, SR, f0_floor=120, f0_ceil=420, frame_period=HOP)
        self.sp = pw.cheaptrick(x, f0, t, SR); self.ap = pw.d4c(x, f0, t, SR); self.v = f0 > 0
        e = 10 * np.log10(self.sp.sum(1) + 1e-12); voiced = np.where(self.v & (e > e.max() - 14))[0]
        self.on = int(voiced[0]) if len(voiced) else 0       # 母音開始
        self.end = int(voiced[-1]) if len(voiced) else len(f0) - 1
    def burst(self, most=.042):  # k、t、p 的爆破音和 s、h 的氣音直接用原始錄音，太長就取頭尾接起來
        x = self.x[:int((self.on + 1) * HOP * SR / 1000)].copy(); n = int(most * SR); e = np.abs(x); a = int(np.argmax(e > max(e.max() * .12, 1e-4))); x = x[max(0, a - 80):]
        if len(x) > 2 * n:
            f = int(.008 * SR); r = np.linspace(0, 1, f); h, t = x[:n].copy(), x[-n:].copy(); t[:f] = h[-f:] * (1 - r) + t[:f] * r; x = np.r_[h[:-f], t]
        f = int(.006 * SR); x[-f:] *= np.linspace(1, 0, f); return x
    def take(self, ms, lead):  # 子音照原速，母音從開頭取需要的長度
        n = int(ms / HOP); s = max(0, self.on - int(lead / HOP)); head = np.arange(s, self.on); body = max(4, n - len(head))
        src = np.linspace(self.on, min(self.end - 2, self.on + max(body, 14)), body).round().astype(int)
        return np.r_[head, src]

def build(spec, bank):
    sp, ap, v, f, raw = [], [], [], [], []; items = [m.split(':') for m in spec.split()]; prev = None
    for i, (k, pitch) in enumerate(items):
        last = i == len(items) - 1; ms = 230 if last else 170; tgt = (HIGH if pitch == 'H' else LOW) * (1 - .018 * i)
        if k == 'Q':
            n = int(170 / HOP); S = np.full((n, sp[-1].shape[1]), 1e-12); A = np.ones_like(S); V = np.zeros(n, bool)
        elif k == '-':
            n = int(ms / HOP); S = np.repeat(sp[-1][-1:], n, 0); A = np.repeat(ap[-1][-1:], n, 0); V = np.ones(n, bool)
        elif voiceless(k):
            h = hiss(k); m = bank[k]; j = m.take(ms - (70 if h else 45), 0); c = m.burst(h / 2 or .042); hush = 0 if not i or prev == 'Q' or k[0] in 'shf' else 40  # 爆破前先閉口
            lead = int(round((hush + len(c) / SR * 1000) / HOP)); pre = np.full((lead, m.sp.shape[1]), 1e-12)
            raw.append(((sum(map(len, sp)) + lead) * HOP / 1000, c)); S = np.vstack([pre, m.sp[j]]); A = np.vstack([np.ones_like(pre), m.ap[j]]); V = np.r_[np.zeros(lead, bool), np.ones(len(j), bool)]
        else:
            m = bank[k]; z = k[0] in 'zj'; j = m.take(ms + 40 * (k[0] in 'zjmbdgrwy' or k[0] == 'n' and k != 'n'), 0 if k in 'aiueo' and i else 110 if z else 70); S, A, V = m.sp[j], m.ap[j], m.v[j].copy()
            if k in ('a', 'i', 'u', 'e', 'o', 'n') and i: V[:] = True
        if prev and k not in ('Q', '-') and prev != 'Q' and not voiceless(k):  # 接點 30ms 漸變，避免一格一格的感覺
            w = min(6, len(S) // 3)
            if V[:w].all():
                r = np.linspace(0, 1, w + 2)[1:-1, None]; S = S.copy(); A = A.copy()
                S[:w] = np.exp((1 - r) * np.log(sp[-1][-1:] + 1e-16) + r * np.log(S[:w] + 1e-16)); A[:w] = (1 - r) * ap[-1][-1:] + r * A[:w]
        sp.append(S); ap.append(A); v.append(V); f.append(np.full(len(S), tgt)); prev = k
    S, A, V, F = np.vstack(sp), np.vstack(ap), np.concatenate(v), np.concatenate(f)
    g = np.hanning(21); F = np.convolve(np.pad(F, 10, 'edge'), g / g.sum(), 'valid')  # 音高平滑移動
    tail = min(len(F), 24); F[-tail:] *= np.linspace(1, .93, tail); S[-tail:] *= np.linspace(1, .05, tail)[:, None] ** 2
    y = pw.synthesize(np.where(V, F, 0.), np.ascontiguousarray(S), np.ascontiguousarray(A), SR, HOP)
    for t, c in raw: e = int(t * SR) + int(.005 * SR); a = max(0, e - len(c)); y[a:e] += c[-(e - a):]
    return y / abs(y).max() * .85

if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'assets/voice'
    names = {n: NAMES[n] for n in sys.argv[3:]} or NAMES  # 後面可指定只做哪幾個
    bank = {k: Mora(f'{src}/{k}.wav') for k in {m.split(':')[0] for s in names.values() for m in s.split()} - {'Q', '-'}}
    for n, s in names.items():
        y = build(s, bank); sf.write(f'/tmp/{n}.wav', y, SR)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'/tmp/{n}.wav', '-b:a', '96k', f'{out}/{n}.mp3'], check=True); print(n, s, round(len(y) / SR, 2))
