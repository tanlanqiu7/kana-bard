// 小小的「水墨＋礦物顏料」畫筆：把 SVG 路徑畫成有粗細、有暈染的筆觸。
const NS = 'http://www.w3.org/2000/svg';
function rng(seed) { let s = seed >>> 0; return () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0, ((s ^ (s >>> 14)) >>> 0) / 4294967296)); }
const C = { sumi: '#241c19', gofun: '#efe5cf', shu: '#b5402a', tan: '#cd6b38', gunjo: '#2c4a77', kon: '#22304f', rokusho: '#648f76', matsu: '#38584a', odo: '#c1913f', kin: '#cfa750', skin: '#e2b98f', fuji: '#7b6a8f', nezu: '#8c8478', cha: '#76492f', ai: '#4d7690' };

class Brush {
  constructor(w, h, seed = 7) {
    this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h;
    this.x = this.cv.getContext('2d'); this.w = w; this.h = h; this.r = rng(seed);
    // 顏料的斑駁感
    const n = this.noise = document.createElement('canvas'); n.width = w; n.height = h;
    const nx = n.getContext('2d');
    for (const [cell, a] of [[90, .5], [34, .35], [5, .3], [1.6, .28]]) {
      const t = document.createElement('canvas'); t.width = Math.ceil(w / cell) + 2; t.height = Math.ceil(h / cell) + 2;
      const tx = t.getContext('2d'), d = tx.createImageData(t.width, t.height);
      for (let i = 0; i < d.data.length; i += 4) { const v = this.r() < .5 ? 20 : 250; d.data[i] = v; d.data[i + 1] = v; d.data[i + 2] = v; d.data[i + 3] = this.r() * 150; }
      tx.putImageData(d, 0, 0); nx.globalAlpha = a; nx.imageSmoothingQuality = 'high'; nx.drawImage(t, 0, 0, t.width * cell, t.height * cell);
    }
  }
  // 上色：平塗、斑駁、邊緣沉澱
  fill(d, color, o = {}) {
    const x = this.x, p = new Path2D(d); x.save(); if (o.t) x.transform(...o.t);
    x.globalAlpha = o.a ?? 1; x.fillStyle = color; x.fill(p); x.clip(p);
    if (o.shade) { const [x0, y0, x1, y1, c, a = .5] = o.shade, g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c + '00'); g.addColorStop(1, c); x.globalAlpha = a * (o.a ?? 1); x.fillStyle = g; x.fill(p); }
    x.globalAlpha = (o.mottle ?? .34) * (o.a ?? 1); x.globalCompositeOperation = 'soft-light'; x.drawImage(this.noise, 0, 0);
    x.globalCompositeOperation = 'multiply'; x.globalAlpha = (o.edge ?? .3) * (o.a ?? 1); x.strokeStyle = color; x.filter = 'blur(4px)'; x.lineWidth = 16; x.stroke(p);
    x.restore(); return this;
  }
  // 墨線：起筆重、收筆細
  ink(d, w = 5, o = {}) {
    const el = document.createElementNS(NS, 'path'); el.setAttribute('d', d);
    const L = el.getTotalLength(), x = this.x, n = Math.max(2, Math.ceil(L / .8)); x.save(); if (o.t) x.transform(...o.t);
    x.fillStyle = o.c || C.sumi; x.globalAlpha = o.a ?? 1;
    const [s, e] = o.taper || [.45, .12], ph = this.r() * 9, ph2 = this.r() * 9; x.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = i / n, q = el.getPointAtLength(t * L), l = t * L;
      let k = Math.min(1, s + (1 - s) * Math.min(1, t / .18)) * Math.min(1, e + (1 - e) * Math.min(1, (1 - t) / .38));
      k *= .86 + .2 * Math.sin(l / 23 + ph) + .08 * Math.sin(l / 7 + ph2);
      const r = Math.max(.35, w * k / 2), wx = Math.sin(l / 31 + ph2) * .8, wy = Math.cos(l / 27 + ph) * .8;
      x.moveTo(q.x + wx + r, q.y + wy); x.arc(q.x + wx, q.y + wy, r, 0, 7);
    }
    x.fill(); x.restore(); return this;
  }
  both(d, color, w = 4.5, o = {}) { return this.fill(d, color, o).ink(d, w, { taper: [.7, .6], ...o, c: o.ic, a: 1 }); }
  dot(cx, cy, r, c = C.sumi, ry = r) { return this.fill(`M${cx - r},${cy} a${r},${ry} 0 1,0 ${2 * r},0 a${r},${ry} 0 1,0 ${-2 * r},0`, c, { mottle: .1, edge: 0 }); }
  ring(cx, cy, r, c, w = 4, ry = r) { return this.both(`M${cx - r},${cy} a${r},${ry} 0 1,0 ${2 * r},0 a${r},${ry} 0 1,0 ${-2 * r},0Z`, c, w); }
}
