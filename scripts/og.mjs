// ビルドした dist/og/<key>/ のページ（リンクのカード）を 1200×630 で撮り、dist/og/<key>-<hash>.png に置く。
// 撮り終えたページは dist から消し、公開しない。
//
// 画像をビルドのたびに作るのは、論文の数・CV の年表・ライブの半券・記事の数式をデータから描くため。
// サイトと同じフォント（IBM Plex）と KaTeX で描きたいので、Chrome で撮る（CI では google-chrome を使う）。
// Chrome は CHROME_PATH か、PATH の google-chrome / chromium を使う。見つからなければ失敗する
// （カードの無いまま公開すると、各ページの og:image が 404 になるため）
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const dist = path.resolve('dist');
const ogDir = path.join(dist, 'og');
const keys = fs.readdirSync(ogDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);

const findChrome = () => {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    try { return execFileSync('which', [name], { encoding: 'utf8' }).trim(); } catch {}
  }
  throw new Error('Chrome が見つからない。CHROME_PATH を設定する（手元では nix shell nixpkgs#chromium）');
};

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  let p = path.join(dist, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(dist)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 1200, height: 630 } })).newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('requestfailed', (r) => problems.push(`読み込めない: ${r.url()}`));
for (const key of keys) {
  await page.goto(`${base}/og/${key}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 });
  // サイトと違うフォントで撮らないように、IBM Plex が読み込めたかを確かめる
  // （document.fonts.check は、スタイルシートが読めずフォントの登録が無いときも true を返すので使わない）
  // 日本語のフォントは、カードに日本語があるときだけ読み込まれる（英語だけの CV と業績では読まれない）
  const fontOk = await page.evaluate(() => {
    const loaded = (n) => [...document.fonts].some((f) => f.family.replace(/"/g, '') === n && f.status === 'loaded');
    const ja = /[\u3040-\u30ff\u3400-\u9fff]/.test(document.body.innerText);
    return loaded('IBM Plex Sans') && (!ja || loaded('IBM Plex Sans JP'));
  });
  if (!fontOk) problems.push(`${key}: IBM Plex を読み込めていない`);
  const clash = await page.evaluate(() => {
    const hit = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    const textRects = (el) => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()]; };
    const words = [...document.querySelectorAll('.head > *, .s b, .s .en, .s .sb, .s .lg, .s .av')].flatMap((e) => e.classList.contains('av') ? [e.getBoundingClientRect()] : textRects(e));
    const sh = document.querySelector('.sh').getBoundingClientRect();
    const out = [];
    for (const g of document.querySelectorAll('.gx > *, .pp > *')) {
      const r = g.getBoundingClientRect();
      if (r.right > sh.right || r.top < sh.top || r.bottom > sh.bottom) out.push('図がカードからはみ出す');
      if (words.some((w) => hit(r, w))) out.push('図が文字に重なる');
    }
    for (const t of document.querySelectorAll('.t')) if (t.scrollWidth > t.clientWidth + 1) out.push('見出しが枠からはみ出す');
    return [...new Set(out)];
  });
  for (const c of clash) problems.push(`${key}: ${c}`);
  const file = await page.locator('meta[name="og-file"]').getAttribute('content');
  await page.screenshot({ path: path.join(ogDir, file), clip: { x: 0, y: 0, width: 1200, height: 630 } });
  fs.rmSync(path.join(ogDir, key), { recursive: true });
}
await browser.close();
server.close();
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`リンクのカードを ${keys.length} 枚作った`);
