# 百鬼夜歌

跟著日本妖怪學五十音的回合制 roguelike 網頁遊戲。失去歌聲的三味線樂師，在百鬼夜行的長卷裡，把假名一個一個唸回來。

- **繪卷（主線）**：一章一行假名，先認識、再小戰鬥、最後打首領，不計時。
- **百鬼夜行（冒險）**：每次隨機的路線，只出學過的假名，每題限時，贏了開更高的難度。
- **熟練度**：初見、熟悉、熟練、精通，也就是妖怪的等級；太久沒練會走音。
- **片假名與進化**：一行的妖怪都練到「熟悉」，就能學那一行的片假名，打贏首領整行進化。學完歌名用到的字，會出現要唱出歌名才會倒下的首領（只用歌名，不含歌詞）。

手機和電腦瀏覽器都能玩，進度只存在自己的瀏覽器裡，可以用存檔碼搬移。

## 開發

沒有建置步驟，在專案根目錄開靜態伺服器即可：`python3 -m http.server`。

- `js/data.js`：假名、妖怪、御守、招式、怪談的內容，要加新的一行從這裡開始
- `js/night.js`：冒險路上的神社（買御守、抽籤、繪馬、供奉）、茶屋和怪談的規則
- `js/yokai-more.js`：さ行～ん 的妖怪；`js/lore.js`：圖鑑的妖怪介紹
- `js/part2.js`：第 11～22 章的濁音、半濁音、促音、長音、拗音，和考拍子用的單字
- `js/kata.js`：片假名的口訣、例字、章節劇情和歌名首領；`js/evolve.js`：進化特性；`js/strokes-kata.js`：片假名筆順
- `js/skills.js`：妖怪技能、同行加成、相似字；`js/story.js`：各章劇情與首領（22 章）
- `js/logic.js`：遊戲規則，`npm test` 會檢查規則與難度
- `js/main.js`、`css/style.css`：畫面
- `tools/art/`：角色與場景的繪圖程式，`node tools/art/build.mjs` 重新產生圖片（需要 Playwright）
- `tools/recordings.mjs`、`tools/names.py`、`tools/fonts.py`：剪輯單音、拼妖怪名字、產生字型子集。改了畫面文字後要重跑字型

## 素材來源

- 筆順：[KanjiVG](https://kanjivg.tagaini.net)，© Ulrich Apel，CC BY-SA 3.0
- 假名發音：[Fukujinzuke](https://commons.wikimedia.org/wiki/File:LL-Q5287_(jpn)-Fukujinzuke-%E3%81%86.wav)，Lingua Libre／Wikimedia Commons，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。已剪去前後空白並調整音量，處理方式在 `tools/recordings.mjs`
- 妖怪名字：「鬼」「狐」是同一位錄音者的整詞錄音，其他用單音錄音拼接，並調整音高與長度（`tools/names.py`）
- 字型：Yuji Boku、Klee One、LXGW WenKai TC（子集），SIL Open Font License 1.1
- 妖怪、角色與場景：本專案原創
