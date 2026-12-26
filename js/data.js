// 遊戲內容。加新的一行：ROWS 補順序、YOKAI 補資料；技能在 skills.js，劇情在 story.js。章節、冒險和存檔碼會自動跟上。
import { MORE_ROWS, MORE_YOKAI } from './yokai-more.js';

export const ROWS = [
  { id: 'a', name: 'あ行', keys: ['a', 'i', 'u', 'e', 'o'] },
  { id: 'k', name: 'か行', keys: ['ka', 'ki', 'ku', 'ke', 'ko'] },
  ...MORE_ROWS,
];
export const KEYS = ROWS.flatMap(r => r.keys);

export const YOKAI = {
  a: { kana: 'あ', row: 'a', name: '小豆洗い', yomi: 'あずきあらい', zh: '洗紅豆的老人', say: '像「啊」，嘴巴張大。',
    memo: '橫的是桶邊，直的是手臂，最後繞的一大圈，是手在桶裡把紅豆洗得沙沙轉。', desc: '夜裡在河邊沙沙地洗紅豆，走近一看卻誰也不在。' },
  i: { kana: 'い', row: 'a', name: '一反木綿', yomi: 'いったんもめん', zh: '會飛的白布', say: '像「衣」，嘴角往兩邊拉。',
    memo: '兩筆就是白布垂下來的兩端，左邊長、右邊短。', desc: '傍晚飄在空中的長布，會突然捲住路人。' },
  u: { kana: 'う', row: 'a', name: '海坊主', yomi: 'うみぼうず', zh: '海上的巨大黑影', say: '像「烏」，但嘴唇放鬆、不用噘。',
    memo: '上面一點是濺起的浪花，下面那道彎，是海坊主浮出水面的圓圓大頭。', desc: '平靜的海面忽然隆起，一顆光溜溜的大頭看著你的船。' },
  e: { kana: 'え', row: 'a', name: '煙々羅', yomi: 'えんえんら', zh: '煙裡的妖怪', say: '像「ㄟ」，短短的。',
    memo: '上面一點是火星，下面一筆是煙，往左飄下來，再拖出長長的尾巴。', desc: '從爐火的煙裡浮現的臉，心裡平靜的人才看得見。' },
  o: { kana: 'お', row: 'a', name: '鬼', yomi: 'おに', zh: '日本的鬼怪', say: '像「喔」，嘴巴圓圓的。',
    memo: '長得像「あ」，但右上角多了一點，那就是鬼的角。', desc: '頭上長角、拿著狼牙棒。節分時大家會撒豆子把牠趕走。' },
  ka: { kana: 'か', row: 'k', name: '河童', yomi: 'かっぱ', zh: '愛吃小黃瓜的水怪', say: '像「咖」。',
    memo: '右邊單獨的那一撇，是從河童頭頂的盤子濺出來的水。', desc: '頭上的盤子沒水就沒力氣。最愛相撲和小黃瓜。' },
  ki: { kana: 'き', row: 'k', name: '狐', yomi: 'きつね', zh: '九條尾巴的狐狸', say: '像英文的 key，短一點。',
    memo: '兩橫一斜是翹起來的尾巴，最下面的彎，是狐狸偷笑的嘴。印刷字常把下面連起來，是同一個字。', desc: '活得越久尾巴越多，能點起狐火迷惑旅人。' },
  ku: { kana: 'く', row: 'k', name: '鞍馬天狗', yomi: 'くらまてんぐ', zh: '鞍馬山的長鼻子高手', say: '像「哭」，但嘴唇放鬆。',
    memo: '只有一筆，像天狗的側臉，尖尖的長鼻子朝左邊伸出去。', desc: '住在京都鞍馬山，傳說教過源義經劍術。' },
  ke: { kana: 'け', row: 'k', name: '毛羽毛現', yomi: 'けうけげん', zh: '全身是毛的稀客', say: '像「ㄎㄟ」，短短的。',
    memo: '左邊一道是垂下來的長毛，右邊是一隻把毛撥開的手。', desc: '全身長毛、很少現身，名字就有「稀奇少見」的意思。' },
  ko: { kana: 'こ', row: 'k', name: '木霊', yomi: 'こだま', zh: '老樹裡的精靈', say: '像「摳」。',
    memo: '上下兩筆，像樹幹上木靈的眉毛和嘴巴。', desc: '住在老樹裡。山裡的回音，據說就是木靈在回話，所以日文的回音也叫 こだま。' },
  ...MORE_YOKAI,
};

export const RELICS = {
  hannya: { name: '般若面', text: '每次攻擊傷害 +1' },
  furin: { name: '風鈴', text: '每場戰鬥第一次答錯，連擊不會中斷' },
  omamori: { name: '御守', text: '魂的上限 +1，並回復 2 點' },
  magatama: { name: '勾玉', text: '每場戰鬥開始，夥伴技能充能 1 格' },
  taiko: { name: '太鼓', text: '每連對 3 題，追加 3 點傷害' },
  sake: { name: '清酒', text: '每場戰鬥勝利後回復 1 點魂' },
  kagami: { name: '銅鏡', text: '受傷時，對手也受 3 點傷害' },
  suna: { name: '沙漏', text: '每一題多 1 秒' },
  chochin: { name: '提燈', text: '濃霧對你沒有用' },
  fude: { name: '朱筆', text: '答對弱點或走音的假名，傷害 +4' },
};

export const NODES = {
  battle: { name: '鬼火', sub: '戰鬥' }, elite: { name: '鳥居', sub: '強敵' }, rest: { name: '茶屋', sub: '休息' },
  shrine: { name: '神社', sub: '御守' }, event: { name: '怪談', sub: '？？' }, boss: { name: '髑髏', sub: '首領' },
};

// 對手的招式：倒數歸零時使出，畫面上會先預告
export const MOVES = {
  claw: { name: '襲擊', text: '扣 1 點魂' },
  fog: { name: '濃霧', text: '接下來 2 題，假名被霧遮住一部分' },
  chain: { name: '連唸', text: '下一題要連續唸好幾個假名' },
  rush: { name: '催促', text: '下一題的時間變短' },
  drain: { name: '吸魂', text: '夥伴的技能各退 2 格' },
};

// 冒險路上的怪談：每則兩個選擇
export const EVENTS = {
  well: { title: '會回話的井', text: '井底有人學你說話，學得比你還像。', a: ['對著井唱一段', '夥伴的技能全部充滿', 'fill'], b: ['打水喝', '回復 2 點魂', 'heal'] },
  dice: { title: '賭骰子的小鬼', text: '「單還是雙？贏了教你一招，輸了給我一口魂。」', a: ['賭一把', '一半機會攻擊 +1，一半機會少 1 點魂', 'dice'], b: ['不賭，看他們玩', '什麼都不會發生', 'none'] },
  peddler: { title: '沒有影子的小販', text: '他不收錢，只收魂。貨倒是真的。', a: ['用 1 點魂交換', '少 1 點魂，得到一樣御守', 'buy'], b: ['婉拒', '什麼都不會發生', 'none'] },
  clock: { title: '走得很慢的鐘', text: '寺裡的鐘敲了一下，餘音怎麼也不停。', a: ['站著聽完', '到天亮前，每題多 0.5 秒', 'slow'], b: ['借鐘聲調弦', '下一場戰鬥從 4 連擊開始', 'combo'] },
};
