# 只留遊戲用到的字，產生 assets/fonts（pip install fonttools brotli）
# 用法：python3 tools/fonts.py <放 Google Fonts 原始 ttf 的資料夾>
import sys, glob, subprocess
src = sys.argv[1]
chars = lambda files: ''.join(sorted(set(''.join(open(f, encoding='utf8').read() for f in files))))
files = ['index.html'] + glob.glob('js/*.js')
text, title = chars(files), chars([f for f in files if not f.endswith('lore.js')])  # 圖鑑介紹只用內文字型
kana = ''.join(chr(c) for c in range(0x3041, 0x30ff)) + ''.join(map(chr, range(0x20, 0x7f))) + '，。「」、？！：（）／％＋−×～・ー'
for f, out, t in [('YujiBoku-Regular', 'display', title), ('LXGWWenKaiTC-Regular', 'text', text + kana), ('KleeOne-SemiBold', 'kana', kana)]:
    subprocess.run(['pyftsubset', f'{src}/{f}.ttf', f'--text={t}', '--flavor=woff2', '--layout-features=*', f'--output-file=assets/fonts/{out}.woff2'], check=True)
