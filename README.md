# 百鬼夜歌

跟著日本妖怪學五十音的回合制 roguelike 網頁遊戲。失去歌聲的三味線樂師，在百鬼夜行的長卷裡，把假名一個一個唸回來。

目前是試玩版：あ行＋か行共 10 個假名、10 隻妖怪、1 隻首領。手機和電腦瀏覽器都能玩，進度只存在自己的瀏覽器裡。

## 開發

沒有建置步驟，在專案根目錄開靜態伺服器即可：`python3 -m http.server`。

- `js/data.js`：假名、妖怪、御守的內容，要加新的一行從這裡開始
- `js/logic.js`：遊戲規則，`npm test` 會檢查規則與難度
- `js/main.js`、`css/style.css`：畫面
- `tools/art/`：角色與場景的繪圖程式，`node tools/art/build.mjs` 重新產生圖片（需要 Playwright）
- `tools/voice.py`、`tools/fonts.py`：產生發音檔與字型子集。改了畫面文字後要重跑字型

## 素材來源

- 筆順：[KanjiVG](https://kanjivg.tagaini.net)，© Ulrich Apel，CC BY-SA 3.0
- 發音：Open JTalk，HTS Voice “Mei”，© 名古屋工業大學，CC BY 3.0
- 字型：Yuji Boku、Klee One、LXGW WenKai TC（子集），SIL Open Font License 1.1
- 妖怪、角色與場景：本專案原創
