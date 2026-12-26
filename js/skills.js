// 妖怪技能與同行加成。每個效果後面三個數字，依序是熟練度 2、3、4 級時的威力。
export const SKILLS = {
  a: ['撒豆', ['dmg', 6, 9, 13]], i: ['纏繞', ['dmg', 3, 5, 7], ['delay', 2, 2, 3]], u: ['大浪', ['dmg', 3, 6, 9], ['heal', 1, 1, 2]], e: ['迷煙', ['cut', 2, 2, 2], ['dmg', 0, 3, 6]], o: ['金棒', ['mult', 3, 4, 5]],
  ka: ['河童靈藥', ['heal', 2, 2, 3], ['dmg', 0, 3, 5]], ki: ['狐火', ['burn', 3, 4, 6]], ku: ['神風', ['combo', 3, 5, 7]], ke: ['毛盾', ['shield', 1, 1, 2], ['dmg', 0, 4, 5]], ko: ['回音', ['charge', 2, 2, 3], ['dmg', 0, 3, 5]],
  sa: ['讀心', ['cut', 2, 2, 2], ['time', 0, 2, 3]], shi: ['盤繞', ['dmg', 4, 6, 9], ['delay', 1, 2, 2]], su: ['撒沙', ['dmg', 5, 8, 11], ['delay', 1, 1, 2]], se: ['山中捷徑', ['time', 4, 5, 7], ['combo', 1, 2, 3]], so: ['拉袖子', ['delay', 3, 4, 5], ['dmg', 0, 3, 5]],
  ta: ['變身', ['mult', 2, 3, 4], ['heal', 0, 1, 1]], chi: ['山氣', ['burn', 2, 4, 5], ['delay', 1, 1, 2]], tsu: ['蛛網', ['delay', 3, 3, 4], ['dmg', 2, 5, 8]], te: ['掌中眼', ['cut', 2, 2, 2], ['combo', 0, 2, 4]], to: ['請吃豆腐', ['heal', 1, 2, 2], ['charge', 1, 1, 2]],
  na: ['地震', ['dmg', 7, 10, 14]], ni: ['怪火', ['burn', 3, 5, 6]], nu: ['石牆', ['shield', 1, 2, 2]], ne: ['貓步', ['combo', 2, 4, 5], ['time', 2, 3, 4]], no: ['沒有臉', ['calm', 1, 1, 1], ['dmg', 4, 7, 10]],
  ha: ['神獸智慧', ['cut', 2, 2, 2], ['heal', 0, 1, 1]], hi: ['大笑', ['combo', 3, 4, 6], ['delay', 1, 1, 2]], fu: ['兩張嘴', ['charge', 2, 2, 3], ['heal', 0, 1, 1]], he: ['蟹鉗', ['dmg', 6, 9, 13]], ho: ['撐傘', ['shield', 1, 1, 2], ['calm', 1, 1, 1]],
  ma: ['翻枕頭', ['time', 5, 6, 8], ['dmg', 0, 3, 5]], mi: ['水流', ['dmg', 4, 6, 8], ['heal', 1, 1, 2]], mu: ['百足', ['dmg', 3, 4, 6], ['burn', 1, 2, 3]], me: ['換面', ['mult', 2, 3, 4], ['calm', 1, 1, 1]], mo: ['百目', ['time', 3, 4, 6], ['cut', 2, 2, 2]],
  ya: ['引路', ['charge', 2, 2, 3], ['time', 2, 3, 4]], yu: ['冰封', ['time', 3, 4, 6], ['delay', 2, 2, 3]], yo: ['夜啼', ['combo', 2, 3, 5], ['dmg', 2, 4, 6]],
  ra: ['落雷', ['dmg', 8, 11, 15]], ri: ['鈴聲', ['charge', 1, 2, 3], ['combo', 2, 2, 3]], ru: ['看家', ['shield', 1, 1, 2], ['heal', 0, 1, 1]], re: ['長壽', ['heal', 2, 3, 4]], ro: ['伸脖子', ['dmg', 5, 7, 10], ['delay', 1, 2, 2]],
  wa: ['利爪', ['dmg', 7, 10, 13]], wo: ['八頭齊咬', ['dmg', 6, 9, 12], ['burn', 1, 1, 2]], n: ['終音', ['dmg', 5, 8, 12], ['heal', 1, 1, 2], ['charge', 1, 1, 2]],
};
const TEXT = {
  dmg: n => `造成 ${n} 點傷害`, heal: n => `回復 ${n} 點魂`, delay: n => `對手的招式延後 ${n} 題`, cut: () => '刪掉 2 個錯的選項', mult: n => `下一次攻擊傷害變 ${n} 倍`, burn: n => `點燃對手，接下來 ${n} 題各受 3 點傷害`,
  combo: n => `連擊數 +${n}`, shield: n => `擋下接下來的 ${n} 次傷害`, charge: n => `其他夥伴充能 ${n} 格`, time: n => `這一題多 ${n} 秒`, calm: () => '吹散濃霧和催促',
};
export const effects = (k, tier) => SKILLS[k].slice(1).map(f => [f[0], f[Math.max(2, Math.min(4, tier)) - 1]]).filter(f => f[1]);
// 主線不計時，加時間的技能改成傷害
export const skillText = (k, tier, timed = true) => effects(k, tier).map(([t, n]) => TEXT[t === 'time' && !timed ? 'dmg' : t](n)).join('，');

// 同一行的夥伴湊 2 隻得 1 份、3 隻得 2 份
export const BONUS = {
  a: ['hp', '魂上限 +'], k: ['atk', '攻擊 +'], s: ['time', '冒險每題秒數 +'], t: ['charge', '開戰時技能充能 +'], n: ['hp', '魂上限 +'],
  h: ['atk', '攻擊 +'], m: ['shield', '開戰時擋下傷害次數 +'], y: ['time', '冒險每題秒數 +'], r: ['charge', '開戰時技能充能 +'], w: ['shield', '開戰時擋下傷害次數 +'],
};

// 長得像的字，出選項時優先放在一起
export const LOOKALIKE = {};
for (const g of ['a o', 'a nu me', 'a no', 'i ri', 'i ko', 'u e', 'u ra', 'u tsu', 'ka ke', 'ka ya', 'ki sa', 'ki ke', 'ku he', 'ku shi', 'ku ko', 'ke ha ho ni', 'ko ni ta', 'sa chi', 'shi mo', 'shi tsu', 'su mu', 'se ya', 'so te', 'so ro', 'ta na', 'chi ra', 'tsu te', 'to wo', 'nu ne', 'ne re wa', 'no me', 'ha ma', 'hi fu', 'ho ma mo', 'mi su', 'yu ko', 'yo ma', 'yo ho', 'ra ro', 'ri ke', 'ru ro', 'wo chi', 'n re', 'n e', 'he shi']) {
  const m = g.split(' '); for (const k of m) (LOOKALIKE[k] ||= new Set()), m.forEach(x => x !== k && LOOKALIKE[k].add(x));
}
