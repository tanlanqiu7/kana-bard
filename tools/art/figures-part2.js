// 第二部的圖：用本尊的圖加工出怒相、笑相、合體、縮小、長鳴；只有首領「鵺」是新畫的。
const drawn = {};
const base2 = n => drawn[n] ||= (() => { const [w, h, f] = FIG[n], k = new Brush(w, h, 11 + n.length * 7 + n.charCodeAt(0)); f(k); return k.cv; })();
const tint = (src, c, a) => { const t = document.createElement('canvas'); t.width = src.width; t.height = src.height; const x = t.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, 0, 0, t.height); g.addColorStop(0, c + '00'); g.addColorStop(1, c); x.globalAlpha = a; x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, t.width, t.height); return t; };
// 沿著輪廓外擴一圈顏色
const halo = (b, src, box, c, r, blur = 0) => { const t = document.createElement('canvas'); t.width = src.width; t.height = src.height; const x = t.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = c; x.fillRect(0, 0, t.width, t.height); b.x.save(); if (blur) b.x.filter = `blur(${blur}px)`; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; b.x.drawImage(t, box[0] + Math.cos(a) * r, box[1] + Math.sin(a) * r, box[2], box[3]); } b.x.restore(); };
const place = (b, src, box) => b.x.drawImage(src, ...box);
const mark = (b, d, c, w) => b.ink(d, w + 13, { c: '#f3ead2', taper: [1, .9] }).ink(d, w + 7, { taper: [1, .8] }).ink(d, w, { c, taper: [1, .7] });
const angry = (b, src, box) => {
  for (const [x, y, k] of [[56, 330, 1.25], [456, 350, 1.3], [90, 470, 1.1], [430, 480, 1.15], [30, 220, .8], [484, 236, .85]]) b.flame(x, y, k);
  halo(b, src, box, '#b5402a', 9, 5); place(b, tint(src, '#b5301c', .55), box);
  mark(b, 'M408,36 C422,54 432,74 436,96', '#d8492f', 19); mark(b, 'M456,20 C470,38 480,58 484,80', '#d8492f', 19); // 兩點
};
const petal = (b, x, y, r, a) => { for (let i = 0; i < 5; i++) { const t = a + i * Math.PI * .4; b.dot(x + Math.cos(t) * r * .62, y + Math.sin(t) * r * .62, r * .5, '#e9a9a0'); } b.dot(x, y, r * .26, C.kin); };
const happy = (b, src, box) => {
  b.dot(256, 270, 226, '#ecc76a'); b.dot(256, 270, 196, '#f4dfa0');
  halo(b, src, box, '#f3ead2', 5); place(b, tint(src, '#e9a13c', .3), box);
  for (const [x, y, r, a] of [[46, 300, 22, 0], [472, 330, 26, 1], [70, 460, 26, .5], [450, 470, 20, .2], [60, 130, 18, .9]]) petal(b, x, y, r, a);
  mark(b, 'M476,66 A30,30 0 1 1 475,60', '#cf7a2a', 13); // 小圈
};
const MOOD = {}; for (const [m, s] of [[angry, 'ga:ka gi:ki gu:ku ge:ke go:ko za:sa ji:shi zu:su ze:se zo:so da:ta di:chi du:tsu de:te do:to ba:ha bi:hi bu:fu be:he bo:ho'], [happy, 'pa:ha pi:hi pu:fu pe:he po:ho']]) for (const t of s.split(' ')) { const [k, n] = t.split(':'); MOOD[k] = 1; FIG[k] = [512, 512, b => m(b, base2(n), [34, 66, 444, 444]), .82]; }
// 合體：小妖怪騎在左上方
for (const [c, h] of Object.entries({ ky: 'ki', gy: 'gi', sh: 'shi', j: 'ji', ch: 'chi', ny: 'ni', hy: 'hi', by: 'bi', py: 'pi', my: 'mi', ry: 'ri' })) for (const [v, r] of [['a', 'ya'], ['u', 'yu'], ['o', 'yo']]) FIG[c + v] = [512, 512, b => {
  const s = base2(h), t = base2(r), box = [14, 52, 206, 206], body = MOOD[h] ? [0, 0, 512, 512] : [44, 76, 436, 436]; place(b, s, body); halo(b, t, box, '#f3ead2', 6); place(b, t, box);
}, .82];
// 促音：縮小的土蜘蛛，被自己的絲吊著，掛在兩個音中間
FIG.lq = [512, 512, b => {
  b.ink('M20,120 C150,176 360,176 492,120', 7, { c: '#8c8478', taper: [1, 1] }).ink('M256,160 L256,236', 6, { c: '#8c8478', taper: [1, 1] });
  for (const X of [84, 428]) { b.ring(X, 148, 40, X < 200 ? C.shu : C.ai, 7); b.dot(X - 12, 136, 7, '#f3ead2'); }
  place(b, base2('tsu'), [116, 214, 280, 280]);
}];
// 長音：身體拖出殘影
for (const [k, n] of Object.entries({ la: 'a', li: 'i', lu: 'u', le: 'e', lo: 'o' })) FIG[k] = [512, 512, b => {
  const s = base2(n); [[-6, .2], [36, .36], [78, .55]].forEach(([x, a]) => { b.x.globalAlpha = a; place(b, s, [x, 100, 360, 360]); }); b.x.globalAlpha = 1; halo(b, s, [140, 86, 372, 372], '#f3ead2', 4); place(b, s, [140, 86, 372, 372]);
  b.ink('M30,488 C140,470 360,470 482,488', 15, { c: C.shu, taper: [.3, .9] });
}, .82];
// 鵺：猴子的臉、狸的身體、老虎的腳、蛇的尾巴
FIG.boss_nue = [860, 700, b => {
  b.x.setTransform(.96, 0, 0, .96, 4, 28);
  const fur = '#6a4a38', dk = '#2f1f1b', tiger = '#cf8a35', face = '#b5583a', sn = '#5d8a70';
  // 夜空的黑雲與月亮
  b.dot(560, 230, 214, '#d9b964'); b.dot(560, 230, 190, '#ecd592');
  // 蛇尾
  const tail = '690,560,44 790,500,40 800,390,36 716,340,32 700,250,29 770,190,26'; b.limb(tail, sn, 8, { shade: [800, 200, 700, 560, '#223f38', .7] });
  b.lines(['772,480 806,470', '776,430 812,420', '752,364 772,336', '706,318 730,296', '700,270 730,268'], 6, { c: '#223f38' });
  b.shape('740,196 744,150 786,120 834,130 850,166 826,204 780,216', sn, 8, { shade: [790, 120, 790, 216, '#223f38', .5] }); b.dot(800, 152, 11, '#f0d070').dot(803, 153, 5); b.line('846,176 822,186 792,184', 5); b.lines(['848,180 862,196 856,214', '862,196 874,200'], 5, { c: C.shu });
  // 身體
  const body = '250,420 330,330 480,300 620,330 716,430 730,560 640,630 420,640 280,600'; b.fur(body, 30, dk, { w: 9 }); b.shape(body, fur, 9, { shade: [480, 320, 500, 640, dk, .8] });
  for (const [x, y] of [[470, 350], [560, 372], [640, 430], [520, 440], [610, 500], [440, 430]]) b.lines([`${x},${y} ${x + 12},${y + 14} ${x + 26},${y + 2}`], 5, { c: '#a57a58' });
  // 老虎的腳
  for (const [x, y, w] of [[660, 560, 1], [540, 590, 1], [330, 580, 1.12], [200, 560, 1.12]]) {
    b.limb(`${x},${y - 70},${54 * w} ${x + 4},${y},${46 * w} ${x - 8},${y + 66},${40 * w}`, tiger, 8, { shade: [x, y - 60, x, y + 90, '#7a3f16', .6] }); b.lines([`${x - 44},${y - 40} ${x - 12},${y - 30} ${x + 6},${y - 44}`, `${x - 42},${y - 4} ${x - 10},${y + 8} ${x + 10},${y - 6}`, `${x + 44},${y - 20} ${x + 20},${y - 12}`, `${x + 42},${y + 18} ${x + 16},${y + 26}`], 9);
    b.shape(`${x - 62},${y + 74} ${x - 40},${y + 48} ${x + 14},${y + 44} ${x + 44},${y + 66} ${x + 42},${y + 100} ${x - 54},${y + 102}`, tiger, 8); for (const d of [-46, -18, 12]) b.both(`M${x + d - 8},${y + 90} L${x + d + 8},${y + 90} L${x + d - 4},${y + 118}Z`, '#efe5cf', 4);
  }
  // 頭：鬃毛、臉、眼、張開的嘴
  const head = '110,250 150,150 250,96 360,120 430,210 424,330 350,420 230,440 130,370'; b.fur(head, 56, dk, { w: 12 }); b.shape(head, fur, 9, { shade: [270, 100, 270, 440, dk, .7] }); b.fur(head, 26, '#8d6549', { w: 5, gap: 20 });
  b.shape('126,226 104,190 70,206 66,250 90,286 128,280', face, 7).shape('410,226 436,190 468,206 472,250 446,286 408,280', face, 7);
  b.shape('160,222 200,168 262,184 330,166 376,220 384,300 340,376 268,404 196,378 152,304', face, 8, { shade: [268, 180, 268, 404, '#6d2417', .55] });
  b.shape('160,214 206,180 256,214 210,212', dk, 5).shape('376,214 330,180 280,214 326,212', dk, 5);
  for (const X of [212, 324]) { const g = b.x.createRadialGradient(X, 244, 4, X, 244, 54); g.addColorStop(0, '#ffd45ecc'); g.addColorStop(1, '#ffd45e00'); b.x.fillStyle = g; b.x.fillRect(X - 60, 180, 120, 120); b.ring(X, 244, 25, '#f7e39a', 7, 21); b.dot(X, 246, 8, C.sumi, 13); }
  b.lines(['240,276 252,290 268,294 284,290 296,276'], 7).dot(256, 288, 5).dot(280, 288, 5);
  b.shape('200,318 268,306 338,318 330,372 268,392 208,372', '#3a0f12', 7); b.shape('226,366 268,350 310,366 296,384 268,388 240,384', '#c25a4c', 3);
  for (const [x, m] of [[216, 1], [320, 1]]) b.both(`M${x - 9},318 L${x + 11},315 L${x + 2},352Z`, '#f3ead2', 4); for (const x of [238, 300]) b.both(`M${x - 8},378 L${x + 8},378 L${x},352Z`, '#f3ead2', 4);
  b.lines(['168,300 184,318 186,342', '370,300 352,318 350,342', '244,204 268,196 292,204'], 5, { c: '#6d2417' });
  // 叫聲的波紋：不同顏色混在一起
  [['#b5402a', 0], ['#cfa750', 30], ['#4d7690', 60]].forEach(([c, d]) => b.ink(`M${92 - d},${330 - d * .7} C${60 - d},${370} ${60 - d},${410} ${96 - d},${450 + d * .7}`, 12, { c, taper: [.4, .4] }));
  // 腳下的黑雲
  const fog = 'M10,700 C0,656 70,632 116,656 C150,622 220,626 240,660 C290,630 350,636 366,668 C410,640 480,640 500,668 C540,634 612,634 634,662 C670,626 746,628 762,662 C812,646 860,664 850,700Z'; b.both(fog, '#3c4058', 7, { shade: [430, 640, 430, 700, '#191b2b', .7] });
}];
