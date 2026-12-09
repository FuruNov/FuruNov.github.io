// ビルドした全ページの日本語の文を BudouX で文節に区切り、文節の境目にだけ <wbr> を置く。
// site.css で word-break: keep-all にしてあるので、日本語は <wbr> の位置（と空白）でだけ改行する。
//
// 単語の途中（「アソシエイ/ト」「正則/化」）で改行されるのを避けるため（2026-12-09 に利用者が指摘）。
// CSS の word-break: auto-phrase は Chrome でしか機能せず、iPhone の Safari では機能しないので、
// HTML に区切りを書き込む。BudouX の HTMLProcessor は Node では要素の表示（block か inline か）を
// 判定できないので使わず、テキストノードごとに区切る
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHTML } from 'linkedom';
import { loadDefaultJapaneseParser } from 'budoux';

const parser = loadDefaultJapaneseParser();
const JA = /[぀-ヿ㐀-鿿＀-￯]/;
// 中身を区切らない要素。数式（KaTeX）とコードは区切ると表示が崩れ、コピーした文にも影響する
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'PRE', 'CODE', 'KBD', 'SVG', 'MATH', 'TITLE']);
const skipped = (el) => SKIP.has(el.nodeName.toUpperCase()) || el.classList?.contains('katex') || el.classList?.contains('katex-display');

const splitIn = (document, root) => {
  const texts = [];
  const walk = (n) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) { if (JA.test(c.nodeValue)) texts.push(c); }
      else if (c.nodeType === 1 && !skipped(c)) walk(c);
    }
  };
  walk(root);
  let n = 0;
  for (const t of texts) {
    const chunks = parser.parse(t.nodeValue);
    if (chunks.length < 2) continue;
    const frag = document.createDocumentFragment();
    chunks.forEach((s, i) => { if (i) frag.appendChild(document.createElement('wbr')); frag.appendChild(document.createTextNode(s)); });
    t.parentNode.replaceChild(frag, t);
    n += chunks.length - 1;
  }
  return n;
};

export const processHtml = (html) => {
  const { document } = parseHTML(html);
  const n = splitIn(document, document.body);
  return { html: n ? '<!DOCTYPE html>' + document.documentElement.outerHTML : html, n };
};

export default function budoux() {
  return {
    name: 'budoux-wbr',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        let files = 0, breaks = 0;
        const walk = (d) => {
          for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const p = path.join(d, e.name);
            if (e.isDirectory()) { if (!(d === root && e.name === 'admin')) walk(p); continue; }
            if (!e.name.endsWith('.html')) continue;
            const { html, n } = processHtml(fs.readFileSync(p, 'utf8'));
            if (n) { fs.writeFileSync(p, html); files++; breaks += n; }
          }
        };
        walk(root);
        logger.info(`${files} ページの日本語に、文節の区切りを ${breaks} か所置いた`);
      },
    },
  };
}
