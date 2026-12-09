// ビルドした dist/ を公開の前に検査する。見つかれば終了コード 1 で止め、公開しない。
//
// 1. 参照切れ：全ページの src・href・srcset のうちサイト内を指すものが、dist/ にあるか。
//    本文に HTML の <img src="assets/..."> を書くと Astro は画像をサイトに含めず、404 のまま公開された（2026-12-09）。
// 2. 横のはみ出し：全ページを幅 320px と 390px で開き、ページの幅が画面の幅を超えないか。
//    表や固定幅の埋め込みがスマートフォンで横スクロールを生んだまま公開された（2026-12-09）。
//    パソコンの幅で撮った画面だけを見て確かめた気になっていたので、幅ごとに機械で測る。
// 3. 画像の読み込み：同じく開いたページで、サイト内の画像が読み込めたか。
// 4. リンクのカード：各ページに og:image があり、その画像が dist/ にあるか（scripts/og.mjs を build の後に実行する）。
//    og:image は https://furunov.github.io/ から書く決まりなので、1 の参照の検査には掛からない。
//
// 2 と 3 には Chrome が要る。CHROME_PATH か、PATH の google-chrome / chromium を使う。
// 見つからなければ 1 だけを行い、そのことを表示する（手元では nix shell nixpkgs#chromium で用意する）。
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';

const dist = path.resolve('dist');
const htmlFiles = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) htmlFiles.push(p); } };
walk(dist);

const problems = [];
const exists = (urlPath) => {
  const p = path.join(dist, decodeURIComponent(urlPath));
  if (!p.startsWith(dist)) return false;
  if (fs.existsSync(p) && fs.statSync(p).isFile()) return true;
  return fs.existsSync(path.join(p, 'index.html'));
};

// 1. 参照切れ
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const pageUrl = '/' + path.relative(dist, file).replace(/index\.html$/, '').split(path.sep).join('/');
  const refs = [...html.matchAll(/\s(?:src|href)="([^"]*)"/g)].map((m) => m[1]);
  for (const m of html.matchAll(/\ssrcset="([^"]*)"/g)) refs.push(...m[1].split(',').map((s) => s.trim().split(/\s+/)[0]));
  for (const ref of refs) {
    if (!ref || /^(https?:|mailto:|tel:|data:|javascript:|#|\/\/)/.test(ref)) continue;
    // CMS の画面（/admin/#/...）は CMS が描くので、ファイルとしてはあるかだけを見る
    const clean = ref.split('#')[0].split('?')[0];
    if (!clean) continue;
    const abs = clean.startsWith('/') ? clean : path.posix.join(pageUrl, clean);
    if (!exists(abs)) problems.push(`参照切れ: ${pageUrl} → ${ref}`);
  }
  // 4. リンクのカード。CMS の画面・旧 URL の転送・カードを描くページ（/og/）は除く
  if (pageUrl.startsWith('/admin/') || pageUrl.startsWith('/og/') || /<meta http-equiv="refresh"/i.test(html)) continue;
  const og = html.match(/<meta property="og:image" content="https:\/\/furunov\.github\.io(\/[^"]*)"/)?.[1];
  if (!og) problems.push(`リンクのカードが無い: ${pageUrl}`);
  else if (!exists(og)) problems.push(`リンクのカードの画像が無い: ${pageUrl} → ${og}（scripts/og.mjs を実行したか）`);
}

// 2・3 は Chrome があるときだけ
const findChrome = () => {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    try { return execFileSync('which', [name], { encoding: 'utf8' }).trim(); } catch {}
  }
  return null;
};
const chrome = findChrome();
if (!chrome) {
  console.log('Chrome が見つからないので、横のはみ出しと画像の読み込みは検査していない');
} else {
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.json': 'application/json' };
  const server = http.createServer((req, res) => {
    let p = path.join(dist, decodeURIComponent(req.url.split('?')[0]));
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!p.startsWith(dist) || !fs.existsSync(p)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] ?? 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
  const pages = htmlFiles
    .map((f) => '/' + path.relative(dist, f).split(path.sep).join('/').replace(/index\.html$/, ''))
    .filter((u) => !u.startsWith('/admin/') && !u.startsWith('/og/'))
    // 旧 URL の転送（/log など）は開いた直後に別のページへ移るので、横幅は測らない
    .filter((u) => !/<meta http-equiv="refresh"/i.test(fs.readFileSync(path.join(dist, u, u.endsWith('.html') ? '' : 'index.html'), 'utf8')));
  for (const width of [320, 390]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await ctx.newPage();
    // 外のサイト（YouTube の画像、フォントなど）は待たない。サイト内の読み込みだけを見る
    await page.route((url) => !url.href.startsWith(base), (route) => route.abort());
    for (const u of pages) {
      await page.goto(base + u, { waitUntil: 'load' });
      const r = await page.evaluate(() => {
        const W = document.documentElement.clientWidth;
        const over = [];
        if (document.documentElement.scrollWidth > W) {
          // 横にずらせる箱（表、数式）の中身と、読み上げ用で画面に出ない MathML は原因にならないので除く
          const clipped = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { if (p.classList.contains('katex-mathml')) return true; const ox = getComputedStyle(p).overflowX; if (ox !== 'visible') return true; } return false; };
          for (const e of document.querySelectorAll('body *')) {
            if (clipped(e)) continue;
            const b = e.getBoundingClientRect();
            const pb = e.parentElement?.getBoundingClientRect();
            // はみ出した要素のうち、親ははみ出していないもの（原因の要素）だけを挙げる
            if (b.width > 0 && b.right > W + 1 && (!pb || pb.right <= W + 1)) over.push(`<${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? ' class="' + e.className + '"' : ''}> 幅 ${Math.round(b.width)}px`);
          }
        }
        const broken = [...document.images].filter((i) => i.src.startsWith(location.origin) && i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src'));
        return { W, sw: document.documentElement.scrollWidth, over: over.slice(0, 5), broken };
      });
      if (r.sw > r.W) problems.push(`横のはみ出し（幅 ${width}px）: ${u} のページの幅が ${r.sw}px\n    ${r.over.join('\n    ')}`);
      for (const b of r.broken) problems.push(`画像を読み込めない（幅 ${width}px）: ${u} → ${b}`);
    }
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(`${pages.length} ページを幅 320px と 390px で検査した`);
}

console.log(`${htmlFiles.length} ページの参照を検査した`);
if (problems.length) {
  console.error(`問題が ${problems.length} 件ある:\n` + problems.map((p) => '- ' + p).join('\n'));
  process.exit(1);
}
console.log('問題は見つからなかった');
