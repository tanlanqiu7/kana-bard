import { YOKAI } from './data.js';
// 妖怪技能與同行加成
// 46 招，每招一種玩法。v 是熟練度 2、3、4 級的數值；text 是說明；cast 是發動時做的事；
// idle 為真時不能用（效果還在，再用也沒意義）。持續效果記在 b（這一場）或 e（這隻對手），由 logic.js 結算。
const still = (x, f) => x.e.cdMax ? f() : x.hit([5, 7, 10][x.tier - 2]); // 拖延類碰上沒有招式的對手，改成傷害
export const SKILLS = {
  // ── 直接打 ──
  ra: { name: '落雷', kind: '傷害', v: [[8], [11], [15]], text: n => `造成 ${n} 點傷害`, cast: (x, n) => x.hit(n) },
  a: { name: '撒豆', kind: '傷害', v: [[5, 3], [7, 4], [9, 6]], text: (n, m) => `造成 ${n} 點傷害，同一場每再用一次就多 ${m} 點`, cast: (x, n, m) => { const d = n + m * x.uses, f = x.b.waves[x.b.i + 1]; x.hit(d); if (x.evo && f) f.hp = Math.max(1, f.hp - Math.ceil(d / 2)); } },
  wa: { name: '利爪', kind: '傷害', v: [[13, 4], [18, 6], [25, 8]], text: (n, m) => `每場第一次造成 ${n} 點傷害，之後 ${m} 點`, cast: (x, n, m) => { const old = x.evo ? x.e.clawed : x.uses; x.e.clawed = 1; x.hit(old ? m : n); } },
  he: { name: '蟹鉗', kind: '傷害', v: [[12, 5], [16, 7], [22, 10]], text: (n, m) => `對手血量不到一半時造成 ${n} 點傷害，否則 ${m} 點`, cast: (x, n, m) => { x.hit(x.e.hp < x.e.max / 2 ? n : m); if (x.evo && x.e.hp <= 0) x.charge('he', 2); } },
  na: { name: '地震', kind: '傷害', v: [[6], [9], [12]], text: n => `眼前和下一隻對手各受 ${n} 點傷害`, cast: (x, n) => { x.hit(n); const f = x.b.waves[x.b.i + 1]; if (f) f.hp = Math.max(1, f.hp - n); if (x.evo) for (const t of [x.e, f]) if (t?.cdMax) t.cd++; } },
  shi: { name: '盤繞', kind: '傷害', v: [[3], [4], [7]], text: n => `對手離出招還有幾題，就咬幾口，每口 ${n} 點`, cast: (x, n) => { x.hit(n * (x.e.cdMax ? Math.min(6, x.e.cd) : 2)); if (x.evo && x.e.hp <= 0) { x.b.luck = (x.b.luck || 0) + x.ev2; } } },
  u: { name: '大浪', kind: '傷害', v: [[4], [5], [7]], text: n => `你每少 1 點魂，造成 ${n} 點傷害`, cast: (x, n) => x.hit(n * Math.max(x.evo ? 2 : 1, x.run.max - x.run.hp)) },
  hi: { name: '大笑', kind: '傷害', cost: 3, v: [[3], [4], [6]], text: n => `用掉所有連擊，每 1 連擊造成 ${n} 點傷害（最多算 10）`, cast: (x, n) => { x.hit(Math.max(2, n * Math.min(10, x.b.combo))); x.b.combo = x.evo ? Math.floor(x.b.combo / 2) : 0; } },
  n: { name: '終音', kind: '傷害', v: [[2], [3], [4]], text: n => `這一場每答對過一種假名，造成 ${n} 點傷害（最多算 6 種）`, cast: (x, n) => x.hit(n * Math.max(1, x.evo ? Math.min(10, x.b.sung.length) : Math.min(6, new Set(x.b.sung.map(k => YOKAI[k].kata || k)).size))) },
  // ── 答對時更痛 ──
  o: { name: '金棒', kind: '強化答題', v: [[3], [4], [5]], text: n => `下一次答對，傷害變 ${n} 倍`, cast: (x, n) => { x.b.mult = n; x.b.spill = x.evo; }, idle: b => b.mult > 1 },
  ku: { name: '神風', kind: '強化答題', cost: 2, v: [[5], [8], [12]], text: n => `連擊數立刻 +${n}`, cast: (x, n) => { x.b.combo += n; if (x.evo) x.b.soft = 1; } },
  se: { name: '山中捷徑', kind: '強化答題', v: [[3], [4], [5]], text: n => `接下來 ${n} 題，4 秒內答對，傷害加倍`, cast: (x, n) => { x.b.fast = n; x.b.save = x.evo; } },
  mo: { name: '百目', kind: '強化答題', v: [[30], [45], [60]], text: n => `這一場每次答對，有 ${n}% 機率看穿要害，傷害加倍`, cast: (x, n) => { x.b.crit = n; x.b.insight = x.evo; }, idle: b => b.crit },
  wo: { name: '八頭齊咬', kind: '強化答題', v: [[2], [3], [4]], text: n => `接下來 8 題，每次答對追加 ${n} 點傷害`, cast: (x, n) => { x.b.bite = { n: 8, d: n, all: x.evo > 0 }; } },
  yo: { name: '夜啼', kind: '強化答題', v: [[2, 3], [3, 3], [3, 4]], text: (n, m) => `下一題變成連唸 ${n} 個假名，全對傷害變 ${m} 倍`, cast: (x, n, m) => { x.b.chain = n; x.b.song = m; x.b.lull = x.evo && x.ev2; }, idle: b => b.song },
  // ── 慢慢燒 ──
  ki: { name: '狐火', kind: '持續傷害', v: [[1], [2], [3]], text: n => `眼前的對手每題受 ${n} 點傷害，直到倒下，可疊 3 層`, cast: (x, n) => { x.e.fox = [...(x.e.fox || []), n].slice(-3); if (x.evo && x.e.fox.length === 3 && !x.e.blaze) { x.e.blaze = 1; x.hit(x.ev2); } } },
  ni: { name: '怪火', kind: '持續傷害', v: [[13], [18], [24]], text: n => `記恨：你下次受傷時，對手受 ${n} 點傷害`, cast: (x, n) => { x.b.hate = n; x.b.ember = x.evo && x.ev2; }, idle: b => b.hate },
  chi: { name: '山氣', kind: '持續傷害', v: [[6], [7], [8]], text: n => `接下來 3 題，每題扣掉對手最大血量的 ${n}%`, cast: (x, n) => { x.e.fumes = { n: 3, p: n, end: x.evo > 0 }; } },
  mu: { name: '百足', kind: '持續傷害', v: [[4], [5], [6]], text: n => `接下來 ${n} 題，每題踩牠一次，傷害 1、2、3 一直加`, cast: (x, n) => { x.e.feet = { n, i: 0, on: x.evo > 0 }; } },
  tsu: { name: '蛛網', kind: '持續傷害', v: [[50], [75], [100]], text: n => `接下來 3 題你打出的傷害，最後再補上 ${n}%`, cast: (x, n) => { x.e.web = { n: 3, p: n, sum: 0, silk: x.evo > 0 }; } },
  yu: { name: '冰封', kind: '持續傷害', v: [[14], [19], [26]], text: n => `對手結冰，連續答對 3 題就碎開，造成 ${n} 點傷害；答錯就融化`, cast: (x, n) => { x.e.ice = { n: 3, d: n, hold: x.evo > 0 }; } },
  // ── 對付招式 ──
  i: { name: '纏繞', kind: '對付招式', cost: 5, v: [[2], [3], [4]], text: n => `對手的招式延後 ${n} 題`, cast: (x, n) => { if (x.evo) x.e.wrap = { n, d: x.ev2 }; still(x, () => { x.e.cd += n; }); } },
  so: { name: '拉袖子', kind: '對付招式', cost: 5, v: [[1], [2], [3]], text: n => `眼前的對手從此每次出招都多等 ${n} 題`, cast: (x, n) => still(x, () => { x.e.cdMax += n; x.e.cd += n; x.e.held = 1; x.e.short = x.evo; }), idle: (b, e) => e.held },
  su: { name: '撒沙', kind: '對付招式', v: [[5], [8], [11]], text: n => `對手下一招會打中自己，受 ${n} 點傷害`, cast: (x, n) => still(x, () => { x.e.sand = n; x.e.daze = x.evo; }), idle: (b, e) => e.sand },
  nu: { name: '石牆', kind: '對付招式', cost: 6, v: [[3], [4], [5]], text: n => `立起一道牆，接下來 ${n} 題內對手出招都無效`, cast: (x, n) => still(x, () => { x.e.wall = n; x.e.rock = x.evo ? { n: x.e.rock?.n || 0, d: x.ev2 } : null; }) },
  ho: { name: '撐傘', kind: '對付招式', v: [[9], [12], [16]], text: n => `這一場濃霧、催促、吸魂都無效，還會反彈 ${n} 點傷害`, cast: (x, n) => { x.b.umbrella = n; x.b.parasol = x.evo ? 1 : 0; x.clear(); if (!x.e.cdMax) x.hit(n); }, idle: b => b.umbrella },
  ma: { name: '翻枕頭', kind: '對付招式', cost: 6, v: [[1], [2], [3]], text: n => `這題起 ${n} 題，倒數計時和對手都停住`, cast: (x, n) => { x.b.sleep = n; x.b.dream = x.evo; x.ev.push({ t: 'sleep' }); if (!x.e.cdMax) x.hit([5, 7, 10][x.tier - 2]); } },
  // ── 答題幫手 ──
  e: { name: '迷煙', kind: '答題幫手', cost: 3, v: [[3], [4], [6]], text: n => `接下來 ${n} 題，刪掉 1 個錯的選項；要自己拼的題目先給第一個字母`, cast: (x, n) => { x.b.smoke = n; x.b.haze = x.evo && x.ev2; x.smoke(); } },
  te: { name: '掌中眼', kind: '答題幫手', v: [[2], [3], [4]], text: n => `接下來 ${n} 題，第一次答錯可以再答一次`, cast: (x, n) => { x.b.again = n; x.b.palm = x.evo; } },
  sa: { name: '讀心', kind: '答題幫手', v: [[2], [3], [4]], text: n => `接下來 ${n} 題，答錯或超時都不會受傷`, cast: (x, n) => { x.b.safe = n; x.b.reask = x.evo && x.ev2; } },
  ha: { name: '神獸智慧', kind: '答題幫手', v: [[2, 2], [3, 2], [4, 3]], text: (n, m) => `接下來 ${n} 題顯示記憶口訣，答對傷害 +${m}`, cast: (x, n, m) => { x.b.hint = { n, d: m, wise: x.evo > 0 }; x.ev.push({ t: 'ask' }); } },
  no: { name: '沒有臉', kind: '答題幫手', v: [[5], [8], [12]], text: n => `抹掉這題，換成你最熟的字，答對傷害 +${n}；抹掉的字等等再考`, cast: (x, n) => x.swap(n, x.evo > 0) },
  ro: { name: '伸脖子', kind: '答題幫手', v: [[2, 3], [3, 3], [4, 3]], text: (n, m) => `先偷看接下來 ${n} 題考什麼，答對傷害 +${m}`, cast: (x, n, m) => { x.peek(n, m); x.b.reroll = x.evo ? 1 : 0; }, idle: b => b.next.length },
  // ── 保命 ──
  ka: { name: '河童靈藥', kind: '保命', cost: 9, v: [[2], [3], [4]], text: n => `立刻回復 ${n} 點魂`, cast: (x, n) => { const got = x.heal(n); if (x.evo && got) x.mates().forEach(k => x.charge(k, got)); } },
  mi: { name: '水流', kind: '保命', cost: 7, v: [[1, 10], [1, 14], [1, 19]], text: (n, m) => `回復 ${n} 點魂；魂是滿的就改成 ${m} 點傷害`, cast: (x, n, m) => { const full = x.run.hp >= x.run.max; if (!full) x.heal(n); if (full || x.evo) x.hit(m); } },
  re: { name: '長壽', kind: '保命', cost: 8, v: [[1], [2], [3]], text: n => `魂的上限 +1 並回復 1 點，一趟最多加 ${n} 次上限`, cast: (x, n) => { if ((x.run.grown || 0) < n) { x.run.grown = (x.run.grown || 0) + 1; x.run.max++; } else if (x.evo) x.b.shield++; x.heal(1); } },
  to: { name: '請吃豆腐', kind: '保命', cost: 7, v: [[2], [3], [4]], text: n => `眼前的對手倒下時，回復 ${n} 點魂`, cast: (x, n) => { x.e.tofu = n; x.e.change = x.evo; }, idle: (b, e) => e.tofu },
  ke: { name: '毛盾', kind: '保命', cost: 8, v: [[1], [2], [3]], text: n => `擋下接下來 ${n} 次傷害`, cast: (x, n) => { x.b.shield += n; if (x.evo) x.b.thorn = x.ev2; } },
  ne: { name: '九條命', kind: '保命', cost: 3, v: [[2], [3], [4]], text: n => `魂歸零時不會倒下，留下 ${n} 點（每場一次）`, cast: (x, n) => { x.b.nine = n; x.b.revive = x.evo; }, idle: b => b.nine !== undefined },
  ru: { name: '看家', kind: '保命', v: [[1, 8], [2, 9], [2, 14]], text: (n, m) => `看住連擊：接下來 ${n} 次答錯不會中斷，並反擊 ${m} 點傷害`, cast: (x, n, m) => { x.b.keep = { n, d: m, on: x.evo > 0 }; }, idle: b => b.keep },
  // ── 夥伴配合 ──
  ya: { name: '引路', kind: '夥伴配合', v: [[4], [5], [6]], text: n => `其他夥伴立刻各充 ${n} 格`, cast: (x, n) => { const m = x.mates(); m.length ? m.forEach(k => x.charge(k, n)) : x.hit(5); if (x.evo && x.b.led !== x.b.asked) { x.b.led = x.b.asked; x.charge('ya', 2); } } },
  fu: { name: '兩張嘴', kind: '夥伴配合', v: [[3], [4], [5]], text: n => `接下來 ${n} 題答對時，全隊充能加倍`, cast: (x, n) => { x.b.feast = n; x.b.share = x.evo; } },
  ri: { name: '鈴聲', kind: '夥伴配合', v: [[3], [6], [10]], text: n => `這一場其他夥伴少充 1 格就能用技能，並造成 ${n} 點傷害`, cast: (x, n) => { x.b.bell3 = 1; x.b.chime = x.evo && x.ev2; x.hit(n); } },
  ko: { name: '回音', kind: '夥伴配合', v: [[2], [3], [4]], text: n => `下一位夥伴的技能會再響一次（以${['', '', '熟悉', '熟練', '精通'][n]}的威力）`, cast: (x, n) => { x.b.echo = n; x.b.reply = x.evo; if (!x.mates().length) { x.b.echo = 0; x.hit(5); } }, idle: b => b.echo },
  ta: { name: '變身', kind: '夥伴配合', v: [[2], [3], [4]], text: n => `隨機變成一隻收服過的妖怪，用牠的招式（${['', '', '熟悉', '熟練', '精通'][n]}的威力）`, cast: x => x.mimic() },
  me: { name: '換面', kind: '夥伴配合', cost: 6, v: [[8, 1, 1], [12, 1, 1], [16, 1, 1]], text: (n, m, l) => `每用一次換一張臉：怒 ${n} 點傷害、喜 回 ${m} 點魂、哀 擋 ${l} 次傷害`, cast: (x, n, m, l) => { const f = (x.run.face || 0) % (x.evo ? 4 : 3); x.run.face = f + 1; if (f === 0 || f === 3) x.hit(n); if (f === 1 || f === 3) x.heal(m); if (f >= 2) x.b.shield += l; } },
};
export const skillText = (k, tier) => SKILLS[k].text(...SKILLS[k].v[Math.max(2, Math.min(4, tier)) - 2]);

// 同一行的夥伴湊 2 隻得 1 份、3 隻得 2 份
export const BONUS = {
  a: ['hp', '魂上限 +'], k: ['atk', '攻擊 +'], s: ['time', '冒險每題秒數 +'], t: ['charge', '開戰時技能充能 +'], n: ['hp', '魂上限 +'],
  h: ['atk', '攻擊 +'], m: ['shield', '開戰時擋下傷害次數 +'], y: ['time', '冒險每題秒數 +'], r: ['charge', '開戰時技能充能 +'], w: ['shield', '開戰時擋下傷害次數 +'],
};

// 長得像的字，出選項時優先放在一起
export const LOOKALIKE = {};
const KATA_LIKE = ['a ma ya', 'u wa fu ra wo', 'ku ke ta wa', 'ku fu', 'shi tsu', 'so n', 'shi n', 'tsu so', 'no me nu', 'no so', 'chi te', 'chi ke', 'ko yu ro', 'yu e', 'ko yo', 'su nu', 'su fu', 'ma mu', 'na me', 'na chi', 'ra fu wo', 'ru re', 're n', 'se hi', 'sa ka', 'ka ki', 'ho o', 'ho ne', 'i to', 'mi shi', 'ha ho', 'ni e', 'ni ko', 'ri i', 'ri so', 'ri ha', 'ya se', 'mo te', 'mo ki', 'he ku', 'ro ka', 'nu me'].map(g => g.split(' ').map(k => 'x' + k).join(' '));
for (const g of [...KATA_LIKE, 'a o', 'a nu me', 'a no', 'i ri', 'i ko', 'u e', 'u ra', 'u tsu', 'ka ke', 'ka ya', 'ki sa', 'ki ke', 'ku he', 'ku shi', 'ku ko', 'ke ha ho ni', 'ko ni ta', 'sa chi', 'shi mo', 'shi tsu', 'su mu', 'se ya', 'so te', 'so ro', 'ta na', 'chi ra', 'tsu te', 'to wo', 'nu ne', 'ne re wa', 'no me', 'ha ma', 'hi fu', 'ho ma mo', 'mi su', 'yu ko', 'yo ma', 'yo ho', 'ra ro', 'ri ke', 'ru ro', 'wo chi', 'n re', 'n e', 'he shi']) {
  const m = g.split(' '); for (const k of m) (LOOKALIKE[k] ||= new Set()), m.forEach(x => x !== k && LOOKALIKE[k].add(x));
}

LOOKALIKE.xbar = new Set(['xni', 'xno', 'xso', 'xe', 'xko']);
// 片假名的兩點、小圈：同一個底、同一個音的互相容易搞混
for (const [k, y] of Object.entries(YOKAI)) if (y.kin) { const set = new Set([...y.kin, 'x' + y.base, ...Object.keys(YOKAI).filter(t => YOKAI[t].kin && YOKAI[t].base === y.base)]); set.delete(k); LOOKALIKE[k] = set; }

// ── 第二部：技能沿用本尊，每種相多一點小效果 ──
const PLUS = {
  怒: { v: [2, 3, 5], text: n => `再追加 ${n} 點傷害`, cast: (x, n) => x.hit(n) },
  笑: { v: [1, 1, 2], text: n => `每場第一次用時，回復 ${n} 點魂`, cast: (x, n) => { if (!x.uses) x.heal(n); } },
  合: { v: [1, 1, 2], text: n => `每場第一次用時，其他夥伴充能 ${n} 格`, cast: (x, n) => { if (!x.uses) x.mates().forEach(t => x.charge(t, n)); } },
  縮: { v: [1, 1, 2], text: n => `對手晚 ${n} 題出招`, cast: (x, n) => { if (x.e.cdMax) x.e.cd += n; else x.hit(3); } },
  長: { v: [1, 2, 3], text: n => `接下來 ${n} 題不計時`, cast: (x, n) => { x.b.free = Math.max(x.b.free || 0, n); } },
};
for (const [k, y] of Object.entries(YOKAI)) {
  if (!y.base || y.kata) continue; const s = SKILLS[y.base], p = PLUS[y.mood], n = s.v[0].length;
  SKILLS[k] = { ...s, form: true, name: `${s.name}・${y.mood}`, v: s.v.map((v, i) => [...v, p.v[i]]), text: (...v) => `${s.text(...v.slice(0, n))}，${p.text(v[n])}`, cast: (x, ...v) => { s.cast(x, ...v.slice(0, n)); p.cast(x, v[n]); } };
}
Object.assign(BONUS, { g: BONUS.k, z: BONUS.s, d: BONUS.t, b: BONUS.h, p: BONUS.a, q: BONUS.t, v: BONUS.y, kg: BONUS.k, sj: BONUS.s, cn: BONUS.t, hbp: BONUS.h, mr: BONUS.m });
// 和本尊、同本尊的其他相、同一組的拗音長得像
for (const [k, y] of Object.entries(YOKAI)) {
  if (!y.base || y.word || y.kata) continue;
  for (const [t, z] of Object.entries(YOKAI)) if (t !== k && !z.word && !z.kata && (y.ride ? z.ride && (z.head === y.head || z.base === y.base && z.ride === y.ride) : !z.ride && (t === y.base || z.base === y.base))) { (LOOKALIKE[k] ||= new Set()).add(t); (LOOKALIKE[t] ||= new Set()).add(k); }
}
