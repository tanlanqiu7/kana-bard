// 遊戲內容。加新的一行：ROWS 補順序、YOKAI 補資料；技能在 skills.js，劇情在 story.js。章節、冒險和存檔碼會自動跟上。
import { MORE_ROWS, MORE_YOKAI } from './yokai-more.js';
import { KATA, KATA_MARKS, MARK_ROWS, BAR_WORDS, SONGS } from './kata.js';
import { ROWS2, WORDS as WORDS1, forms } from './part2.js';

export const ROWS = [
  { id: 'a', name: 'あ行', keys: ['a', 'i', 'u', 'e', 'o'] },
  { id: 'k', name: 'か行', keys: ['ka', 'ki', 'ku', 'ke', 'ko'] },
  ...MORE_ROWS,
  ...ROWS2,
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
Object.assign(YOKAI, forms(YOKAI));

// ── 片假名 ── 鍵是平假名的鍵加上 x；妖怪是同一隻進化後的樣子，kata 指回平假名
const toKata = t => t.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96));
export const KATA_ROWS = ROWS.map(r => ({ id: 'x' + r.id, name: toKata(r.name), kata: r.id, keys: r.keys.filter(k => KATA[k]).map(k => 'x' + k) })).filter(r => r.keys.length);
for (const r of KATA_ROWS) for (const key of r.keys) { const k = key.slice(1), y = YOKAI[k], [kana, memo, word, mean] = KATA[k]; YOKAI[key] = { ...y, kana, memo, eg: word, mean, row: r.id, yomi: toKata(y.yomi), kata: k }; }
// 第十一章：ー 和兩點、小圈。同一行的 kin 一起教
YOKAI.xbar = { kana: 'ー', row: 'xv', kata: '-', base: 'i', mood: '長', word: true, ex: 'カレー', name: '一反木綿・一直線', yomi: 'イッタンモメン', zh: '被拉成一直線的一反木綿', say: '把前面的音再唱一拍。', memo: '一條線，就是把前面的音拉長一拍。外來語多半不寫 ア、イ、ウ，直接畫線（日語本來就有的詞，像 ゾウ，照平假名的寫法）。直著寫的時候，線也跟著變成直的。', desc: '追著 ン 的尾音飛，結果自己也被拉直了。' };
const DOTS = { 怒: '兩點', 笑: '小圈' };
for (const keys of MARK_ROWS) for (const k of keys) { const y = YOKAI[k], b = YOKAI['x' + y.base], [eg, mean] = KATA_MARKS[k] || []; YOKAI['x' + k] = { ...y, kana: toKata(y.kana), row: 'xv', kata: k, yomi: toKata(y.yomi), eg, mean, kin: keys.map(t => 'x' + t), memo: `「${b.kana}」加上${DOTS[y.mood]}。和平假名的「${y.kana}」是同一套規則，聲音也一樣。${eg ? '' : '現在的外來語幾乎不用這個字，看過就好。'}` }; }
const marks = MARK_ROWS.map(r => r.map(k => 'x' + k));
KATA_ROWS.push({ id: 'xv', name: 'ー・ガ・パ', kata: 'v', keys: ['xbar', ...marks.flat()], sets: [['xbar'], marks.slice(0, 3).map(r => r[0]), marks.slice(3).map(r => r[0])] });
export const KATA_KEYS = KATA_ROWS.flatMap(r => r.keys), ALL = [...KEYS, ...KATA_KEYS], ALL_ROWS = [...ROWS, ...KATA_ROWS];
export const isKata = k => !!YOKAI[k]?.kata;

const WORDS = [...WORDS1, ...BAR_WORDS.map(([w, zh, x]) => ({ w, zh, k: 'xbar', x: x.split(' ') }))];

// ── 查詢 ──
export const hira = k => YOKAI[k]?.kata || k;            // 片假名的鍵 → 平假名的鍵
export const rom = k => YOKAI[k]?.ro || hira(k);        // 畫面上的拼音（ぢ di → ji）
export const baseOf = k => YOKAI[k].base || hira(k);          // 變相妖怪的本尊
export const isWord = k => !!YOKAI[k]?.word;            // 促音、長音：沒有單音，用單字學
export const isYoon = k => !!YOKAI[k]?.ride;
export const sound = k => isWord(k) ? 'w_' + romaji(YOKAI[k].ex) : hira(k); // assets/voice 裡的檔名
const SAME = [['di', 'ji'], ['du', 'zu']];              // 唸起來、拼起來都一樣，不能同時當選項
export const same = (a, b, ear = true) => (a = hira(a), b = hira(b), SAME.some(g => g.includes(a) && g.includes(b)) || (ear && ['o', 'wo'].includes(a) && ['o', 'wo'].includes(b)));

// 把一個詞拆成拍：きゃ 算一拍，っ 和 ん 也各算一拍
export const beats = w => w.match(/.[ゃゅょ]?/g);
const KANA = Object.fromEntries(ALL.filter(k => !isWord(k) || k === 'xbar').map(k => [YOKAI[k].kana, k]));
const LONGS = { aa: 'la', ii: 'li', uu: 'lu', ei: 'le', ee: 'le', ou: 'lo', oo: 'lo' };
// 這個詞用到哪些假名，全都學過才會拿來考
export const parts = w => { const out = new Set(); let v = ''; for (const b of beats(w)) { if (b === 'っ') { out.add('lq'); v = ''; continue; } const k = KANA[b], r = rom(k); out.add(k); if (/^[aiueo]$/.test(k) && LONGS[v + k]) out.add(LONGS[v + k]); v = r.at(-1); } return [...out]; };
// 整個詞的拼音：促音是下一個子音重複
export const romaji = w => { let out = '', q = false; for (const b of beats(w)) { if (b === 'っ') { q = true; continue; } if (b === 'ー') { out += out.at(-1); continue; } const r = rom(KANA[b]); out += (q ? r.startsWith('ch') ? 't' : r[0] : '') + r; q = false; } return out; };
export const PARTS = Object.fromEntries(WORDS.map(x => [x.w, parts(x.w)]));
export { WORDS, SONGS };
for (const g of SONGS) g.keys = beats(g.song).map(b => KANA[b]);
export const exFile = w => 'w_' + romaji(w); // 單字音檔

// 御守：text 的第二句是供奉（升級）後的效果
export const RARE = ['普通', '稀有', '詛咒'];
export const RELICS = {
  hannya: { name: '般若面', rare: 0, text: ['每次攻擊傷害 +1', '每次攻擊傷害 +2'] },
  taiko: { name: '太鼓', rare: 0, text: ['每連對 3 題，追加 3 點傷害', '每連對 3 題，追加 5 點傷害'] },
  fude: { name: '朱筆', rare: 0, text: ['答對弱點或走音的假名，傷害 +4', '答對弱點或走音的假名，傷害 +7'] },
  kagami: { name: '銅鏡', rare: 0, text: ['受傷時，對手也受 3 點傷害', '受傷時，對手也受 6 點傷害'] },
  furin: { name: '風鈴', rare: 0, text: ['每場第一次答錯，連擊不會中斷', '每場前 2 次答錯，連擊不會中斷'] },
  magatama: { name: '勾玉', rare: 0, text: ['每場開始，夥伴充能 1 格', '每場開始，夥伴充能 2 格'] },
  omamori: { name: '御守', rare: 0, text: ['魂的上限 +1，並回復 2 點', '魂的上限再 +1，並再回復 2 點'] },
  suna: { name: '沙漏', rare: 0, text: ['每一題多 1 秒', '每一題多 2 秒'] },
  chochin: { name: '提燈', rare: 0, text: ['濃霧對你沒有用', '濃霧和催促對你沒有用'] },
  soroban: { name: '算盤', rare: 0, text: ['打贏時，最高連擊每 3 多 1 文，最多 5 文', '打贏時，最高連擊每 2 多 1 文，最多 8 文'] },
  waraji: { name: '草鞋', rare: 0, text: ['每場第一題不計時，答對傷害 +5', '每場前 2 題不計時，答對傷害 +5'] },
  hyoshigi: { name: '拍子木', rare: 0, text: ['用技能後，下一次答對傷害 +4', '用技能後，下一次答對傷害 +7'] },
  sake: { name: '清酒', rare: 1, text: ['每場勝利回復 1 點魂', '每場勝利回復 2 點魂'] },
  idaten: { name: '韋馱天', rare: 1, text: ['3 秒內答對，再追加一半傷害', '4 秒內答對，再追加一半傷害'] },
  haisui: { name: '背水刀', rare: 1, text: ['魂剩 2 點以下時，傷害加倍', '魂剩 3 點以下時，傷害加倍'] },
  neko: { name: '招財貓', rare: 1, text: ['銅錢多拿 30%', '銅錢多拿 60%'] },
  kyokan: { name: '經卷', rare: 1, text: ['每場第一次答對某個假名，傷害 +3', '每場第一次答對某個假名，傷害 +5'] },
  kagura: { name: '御神樂', rare: 1, text: ['連唸全對，夥伴各充能 2 格', '連唸全對，夥伴各充能 3 格'] },
  onmyo: { name: '陰陽符', rare: 1, text: ['狐火、山氣、百足每次傷害 +1', '狐火、山氣、百足每次傷害 +2'] },
  tengu: { name: '天狗扇', rare: 1, text: ['連擊每 2 題就加 1 點傷害（原本 3 題），最多加 8', '連擊每 2 題就加 1 點傷害（原本 3 題），最多加 12'] },
  yoto: { name: '妖刀', rare: 2, text: ['傷害 +4，但每題少 1 秒', '傷害 +6，但每題少 1 秒'] },
  kehai: { name: '血盃', rare: 2, text: ['夥伴少充 1 格就能用技能，但魂的上限 −1', '夥伴少充 1 格就能用技能，也不再減少魂的上限'] },
  donyoku: { name: '貪欲袋', rare: 2, text: ['銅錢加倍，但每場第一次答錯多扣 1 點魂', '銅錢變 3 倍，但每場第一次答錯多扣 1 點魂'] },
  mekura: { name: '盲眼佛', rare: 2, text: ['招式直接造成的傷害加倍，但回魂減半', '招式直接造成的傷害加倍，回魂恢復正常'] },
};

export const NODES = {
  battle: { name: '鬼火', sub: '戰鬥' }, elite: { name: '鳥居', sub: '強敵' }, rest: { name: '茶屋', sub: '休息' },
  shrine: { name: '神社', sub: '御守' }, event: { name: '怪談', sub: '奇遇' }, boss: { name: '髑髏', sub: '首領' },
};

// 對手的招式：倒數歸零時使出，畫面上會先預告
export const MOVES = {
  claw: { name: '襲擊', text: '扣 1 點魂' },
  fog: { name: '濃霧', text: '接下來 2 題，假名被霧遮住一部分' },
  chain: { name: '連唸', text: '下一題要連續唸好幾個假名' },
  rush: { name: '催促', text: '下一題的時間變短' },
  drain: { name: '吸魂', text: '夥伴的技能各退 2 格' },
};

// 冒險路上的怪談：每則兩個選擇 [標題, 結果, 動作]。exam 開頭的會考假名；規則在 night.js
export const EVENTS = {
  well: { title: '會回話的井', text: '井底有人學你說話，學得比你還像。', a: ['對著井唱一段', '夥伴的技能全部充滿', 'fill'], b: ['打水喝', '回復 2 點魂', 'heal2'] },
  dice: { title: '賭骰子的小鬼', text: '「單還是雙？押什麼都行。」', a: ['押 10 文', '一半機會變成 25 文，一半機會沒了', 'betcoin'], b: ['押 1 點魂', '一半機會攻擊 +1，一半機會少 1 點魂', 'betsoul'] },
  peddler: { title: '沒有影子的小販', text: '他什麼都收，也什麼都賣。', a: ['用 1 點魂交換', '得到一樣普通御守', 'buysoul'], b: ['賣掉一樣御守', '得到 15 文', 'sell'] },
  clock: { title: '走得很慢的鐘', text: '寺裡的鐘敲了一下，餘音怎麼也不停。', a: ['站著聽完', '到天亮前，每題多 0.5 秒', 'slow'], b: ['借鐘聲調弦', '下一場從 4 連擊開始', 'combo'] },
  teller: { title: '無臉的說書人', text: '他沒有嘴，聲音卻從四面八方傳來。', a: ['聽聲音猜字', '考 3 個音，全對得到稀有御守', 'exam-listen'], b: ['只聽故事', '回復 1 點魂', 'heal1'] },
  scholar: { title: '寫錯字的書生', text: '他抓著頭：「總覺得有一個字怪怪的……」', a: ['幫他找', '找出左右寫反的字，玩 3 回，每對一回 6 文', 'exam-mirror'], b: ['陪他練字', '練一個你的弱點，那個字的弱點減輕', 'practice'] },
  echo: { title: '山谷回音', text: '山的另一頭有人喊了四個音，等你喊回去。', a: ['大聲喊回去', '連唸 4 個，全對攻擊 +1，唸錯少 1 點魂', 'exam-chain'], b: ['摀住耳朵', '下一場對手的第一招無效', 'deaf'] },
  jizo: { title: '路邊的地藏', text: '地藏的石板上，有幾個字被青苔蓋住了。', a: ['把字補上', '拼 3 個不熟的字，每對一個回復 1 點魂', 'exam-spell'], b: ['供奉 10 文', '魂的上限 +1', 'offer'] },
  snow: { title: '迷路的雪女', text: '「請問……冬天往哪裡走？」', a: ['陪她走一段', '少 1 點魂，下一場每隻對手先凍住 4 題不出招', 'freeze'], b: ['幫她指路', '得到 5 文', 'guide'] },
  candle: { title: '百物語的蠟燭', text: '說完第九十九個故事，只剩最後一根還亮著。', a: ['把它吹熄', '到天亮前傷害 +2，但每題少 0.5 秒', 'blow'], b: ['護著它走', '下一場前 5 題不計時', 'guard'] },
  tanuki: { title: '狸貓的葉子', text: '「你的錢借我變一下，馬上還你。」', a: ['全部借牠', '一半機會加倍，一半機會只剩一半', 'betall'], b: ['跟牠拍肚皮', '下一場先擋下 1 次傷害', 'shield'] },
  harp: { title: '會說話的舊琴', text: '「我活了一百年，看得出好東西。」', a: ['請它祝福', '免費供奉一樣御守', 'bless'], b: ['跟它交換', '把一樣普通御守換成隨機的稀有御守', 'swap'] },
  mirror: { title: '照妖的雲外鏡', text: '鏡子裡有兩個你，連眨眼的時間都一樣。', a: ['分辨真假', '聽聲音，從兩個很像的字選一個。5 題對 4 題，得到一樣普通御守', 'exam-pair'], b: ['把鏡子蓋上', '解開一組你常搞混的字，兩個字的弱點都減輕', 'untangle'] },
  beans: { title: '洗紅豆的小豆洗', text: '河邊傳來沙沙聲：「洗紅豆呢，還是抓人來吃呢？」', a: ['跟他玩翻牌', '配對假名和拼音，翻錯 3 次以內得到 20 文', 'exam-memory'], b: ['幫他洗豆', '下一場勝利多得 5 文', 'wash'] },
  hoichi: { title: '無耳芳一', text: '他全身寫滿了經文。「麻煩你看看，有沒有漏抄的字？」', a: ['幫他檢查', '找出漏掉的字，3 回全對，之後兩場各先擋下 1 次傷害', 'exam-gap'], b: ['陪他彈琴', '接下來兩場，第一題不計時', 'duet'] },
  rollcall: { title: '百鬼點名', text: '妖怪排成一列，等人照順序叫名字。', a: ['站上去點名', '照五十音的順序點 5 個字，全對攻擊 +1', 'exam-order'], b: ['躲起來', '下一次遇到的鬼火只剩 1 隻，但沒有銅錢', 'hide'] },
  kappa: { title: '河童相撲', text: '「撐過 20 秒，頭上的水就不會灑出來！」', a: ['上場比賽', '20 秒內盡量答，每對一題 2 文，最多 24 文', 'exam-rush'], b: ['送小黃瓜', '付 6 文，下一場傷害 +3', 'cucumber'] },
  giant: { title: '見越入道', text: '和尚越長越高，你只看得到他身上的一角字。', a: ['抬頭看仔細', '看一角猜字，猜 3 回，每對一回，下一場傷害 +2', 'exam-huge'], b: ['喊「看穿你了」', '一個走音的字恢復', 'retune'] },
  child: { title: '座敷童子', text: '空房間裡有個孩子在拍球，她在的家都會有錢。', a: ['請她同行', '每場勝利多 4 文，累計答錯 3 次她就離開', 'invite'], b: ['陪她玩', '每隻夥伴充能 2 格', 'play'] },
  wolf: { title: '送行犬', text: '身後一直有腳步聲。聽說只要不跌倒，牠就會保護你。', a: ['讓牠跟著', '下一場全對，魂的上限 +1；有答錯，少 1 點魂', 'follow'], b: ['餵牠吃飯', '付 8 文，下一場第一次答錯不受傷', 'feed'] },
  manor: { title: '迷途之家', text: '山裡的大宅沒有人，爐子上的水卻正在滾。', a: ['拿走一個碗', '得到一樣稀有御守，但接下來兩場，對手都提早 1 題出招', 'bowl'], b: ['什麼都不拿', '下一間神社半價', 'leave'] },
  ferry: { title: '渡船的船夫', text: '「過河嗎？別問我為什麼沒有腳。」', a: ['付 8 文', '直接跳過下一站', 'skip'], b: ['自己划', '少 1 點魂，下一場對手的血少四分之一', 'row'] },
  tengu: { title: '天狗的修行', text: '「鼻子不夠高，就靠苦練。」', a: ['跟他修行', '接下來兩場每題少 1 秒，都打贏後攻擊 +2', 'train'], b: ['聽他說教', '下一場對手每次出招都晚 1 題', 'lecture'] },
  soba: { title: '深夜的蕎麥麵攤', text: '湯很燙，老闆轉過來，臉上什麼都沒有。', a: ['付 7 文', '回復 3 點魂', 'eat'], b: ['先賒帳', '回復 3 點魂，之後賺到的錢先還 12 文', 'debt'] },
  sake: { title: '酒吞童子的酒', text: '紅臉的大鬼倒了滿滿一杯，正等著你喝。', a: ['一口喝下去', '攻擊 +2，但魂的上限 −1', 'drink'], b: ['偷偷裝進葫蘆', '現在少 2 點魂，今晚魂歸零時救你一次，剩 1 點', 'gourd'] },
  doll: { title: '會走路的人偶', text: '每次回頭，她都比剛才更近一點。', a: ['帶她走', '免費得到一樣供奉過的詛咒御守', 'curse'], b: ['找寺廟超渡', '燒掉一樣御守，魂全部回復', 'burn'] },
};
