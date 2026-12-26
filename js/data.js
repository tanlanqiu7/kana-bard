// 遊戲內容。之後要加新的一行假名，在 YOKAI 補上資料、在 ROWS 補上順序即可。
export const ROWS = [
  { id: 'a', name: 'あ行', keys: ['a', 'i', 'u', 'e', 'o'] },
  { id: 'k', name: 'か行', keys: ['ka', 'ki', 'ku', 'ke', 'ko'] },
];
export const KEYS = ROWS.flatMap(r => r.keys);

export const YOKAI = {
  a: { kana: 'あ', row: 'a', name: '小豆洗い', yomi: 'あずきあらい', zh: '洗紅豆的老人', say: '像「啊」，嘴巴張大。',
    memo: '橫的是桶邊，直的是手臂，最後繞的一大圈，是手在桶裡把紅豆洗得沙沙轉。', desc: '夜裡在河邊沙沙地洗紅豆，走近一看卻誰也不在。',
    skill: { name: '撒豆', text: '造成 6 點傷害' } },
  i: { kana: 'い', row: 'a', name: '一反木綿', yomi: 'いったんもめん', zh: '會飛的白布', say: '像「衣」，嘴角往兩邊拉。',
    memo: '兩筆就是白布垂下來的兩端，左邊長、右邊短。', desc: '傍晚飄在空中的長布，會突然捲住路人。',
    skill: { name: '纏繞', text: '造成 3 點傷害，強敵的蓄力延後 2 回合' } },
  u: { kana: 'う', row: 'a', name: '海坊主', yomi: 'うみぼうず', zh: '海上的巨大黑影', say: '像「烏」，但嘴唇放鬆、不用噘。',
    memo: '上面一點是濺起的浪花，下面那道彎，是海坊主浮出水面的圓圓大頭。', desc: '平靜的海面忽然隆起，一顆光溜溜的大頭看著你的船。',
    skill: { name: '大浪', text: '造成 3 點傷害，回復 1 點魂' } },
  e: { kana: 'え', row: 'a', name: '煙々羅', yomi: 'えんえんら', zh: '煙裡的妖怪', say: '像「ㄟ」，短短的。',
    memo: '上面一點是火星，下面一筆是煙，往左飄下來，再拖出長長的尾巴。', desc: '從爐火的煙裡浮現的臉，心裡平靜的人才看得見。',
    skill: { name: '迷煙', text: '這一題刪掉 2 個錯的選項' } },
  o: { kana: 'お', row: 'a', name: '鬼', yomi: 'おに', zh: '日本的鬼怪', say: '像「喔」，嘴巴圓圓的。',
    memo: '長得像「あ」，但右上角多了一點，那就是鬼的角。', desc: '頭上長角、拿著狼牙棒。節分時大家會撒豆子把牠趕走。',
    skill: { name: '金棒', text: '下一次攻擊傷害變 3 倍' } },
  ka: { kana: 'か', row: 'k', name: '河童', yomi: 'かっぱ', zh: '愛吃小黃瓜的水怪', say: '像「咖」。',
    memo: '右邊單獨的那一撇，是從河童頭頂的盤子濺出來的水。', desc: '頭上的盤子沒水就沒力氣。最愛相撲和小黃瓜。',
    skill: { name: '河童靈藥', text: '回復 2 點魂' } },
  ki: { kana: 'き', row: 'k', name: '狐', yomi: 'きつね', zh: '九條尾巴的狐狸', say: '像英文的 key，短一點。',
    memo: '兩橫一斜是翹起來的尾巴，最下面的彎，是狐狸偷笑的嘴。印刷字常把下面連起來，是同一個字。', desc: '活得越久尾巴越多，能點起狐火迷惑旅人。',
    skill: { name: '狐火', text: '點燃對手，接下來 3 回合各受 3 點傷害' } },
  ku: { kana: 'く', row: 'k', name: '鞍馬天狗', yomi: 'くらまてんぐ', zh: '鞍馬山的長鼻子高手', say: '像「哭」，但嘴唇放鬆。',
    memo: '只有一筆，像天狗的側臉，尖尖的長鼻子朝左邊伸出去。', desc: '住在京都鞍馬山，傳說教過源義經劍術。',
    skill: { name: '神風', text: '連擊數 +3' } },
  ke: { kana: 'け', row: 'k', name: '毛羽毛現', yomi: 'けうけげん', zh: '全身是毛的稀客', say: '像「ㄎㄟ」，短短的。',
    memo: '左邊一道是垂下來的長毛，右邊是一隻把毛撥開的手。', desc: '全身長毛、很少現身，名字就有「稀奇少見」的意思。',
    skill: { name: '毛盾', text: '擋下接下來的 1 次傷害' } },
  ko: { kana: 'こ', row: 'k', name: '木霊', yomi: 'こだま', zh: '老樹裡的精靈', say: '像「摳」。',
    memo: '上下兩筆，像樹幹上木靈的眉毛和嘴巴。', desc: '住在老樹裡。山裡的回音，據說就是木靈在回話，所以日文的回音也叫 こだま。',
    skill: { name: '回音', text: '其他夥伴的技能各充能 2 格' } },
};

export const RELICS = {
  hannya: { name: '般若面', text: '每次攻擊傷害 +1' },
  furin: { name: '風鈴', text: '每場戰鬥第一次答錯，連擊不會中斷' },
  omamori: { name: '御守', text: '魂的上限 +1，並回復 2 點' },
  magatama: { name: '勾玉', text: '每場戰鬥開始，夥伴技能充能 1 格' },
  taiko: { name: '太鼓', text: '每連對 3 題，追加 3 點傷害' },
  sake: { name: '清酒', text: '每場戰鬥勝利後回復 1 點魂' },
  kagami: { name: '銅鏡', text: '受傷時，對手也受 3 點傷害' },
};

export const NODES = {
  battle: { name: '鬼火', sub: '戰鬥' }, elite: { name: '鳥居', sub: '強敵' }, rest: { name: '茶屋', sub: '休息' },
  shrine: { name: '神社', sub: '御守' }, boss: { name: '髑髏', sub: '首領' },
};
