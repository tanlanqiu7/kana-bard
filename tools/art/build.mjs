// node tools/art/build.mjs [名稱…] — 重新繪製 assets/art 裡的圖
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const here = dirname(fileURLToPath(import.meta.url)), out = join(here, '../../assets/art');
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.error(e)); await p.setContent('<body></body>');
for (const f of ['engine.js', 'figures.js', 'figures-more.js', 'figures-part2.js', 'figures-evo.js', 'scenes.js']) if (existsSync(join(here, f))) await p.addScriptTag({ content: readFileSync(join(here, f), 'utf8') });
const names = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => Object.keys(FIG));
for (const n of names) {
  const u = await p.evaluate(n => { const [w, h, f, q = .86] = FIG[n], k = new Brush(w, h, 11 + n.length * 7 + n.charCodeAt(0)); f(k); return k.cv.toDataURL('image/webp', q); }, n);
  const buf = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(join(out, n + '.webp'), buf); console.log(n, (buf.length / 1024).toFixed(0) + 'KB');
}
await b.close();
