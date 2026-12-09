import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
// 原稿の 1 行ごとの改行をそのまま改行にする。Quartz（HardLineBreaks）の頃からこの前提で書いてあり、
// 無いと参考文献の行などが 1 段落につながる
import remarkBreaks from 'remark-breaks';
import sitemap from '@astrojs/sitemap';
// 「，**巨大（数GB）**な」のように、日本語の括弧や句読点に接する ** を太字として閉じる。
// CommonMark の規則のままだと記号がそのまま表示される
import remarkCjkFriendly from 'remark-cjk-friendly';
// 日本語を文節の境目でだけ改行させる（scripts/budoux-integration.mjs の冒頭）
import budoux from './scripts/budoux-integration.mjs';

// Quartz の頃の URL（/<ファイル名>、/tags/<タグ>）から新しい URL へ転送する。
// 外部から張られたリンクと検索結果を切らないため。タグはタグのページ（/blog/tags/<タグ>/）へ送る
const posts = [
  'build_notification_on_latex_workshop', 'build_tectonic', 'differentiable_sparse_reg', 'feature_sparsify',
  'lopl2l1', 'nn_visualization_with_julia', 'non_convex_sparse_reg', 'run_discord_bot_with_ts_and_replit',
];
const tags = [
  'LaTeX', 'VSCode', 'MacOS', 'Tectonic', 'スパース正則化', '微分可能', '最急降下法', '深層学習', '凸最適化', '信号処理',
  '深層展開', 'ブロックスパース正則化', 'Julia', 'ニューラルネットワーク', 'Flux.jl', '非凸最適化', 'TypeScript', 'Repl.it', 'Discord-Bot',
];
const redirects = {
  ...Object.fromEntries(posts.map((p) => [`/${p}`, `/blog/${p}/`])),
  '/tags': '/blog/',
  // Log から Hobbies に名前を変えた（2026-12-09）
  '/log': '/hobbies/',
  ...Object.fromEntries(['live', 'anime', 'game', 'music'].map((p) => [`/log/${p}`, `/hobbies/${p}/`])),
  // Discord-Bot は今は「Discord Bot」というタグ。Repl.it は今の記事のタグにも同じ名前がある
  ...Object.fromEntries(tags.map((t) => [`/tags/${t}`, `/blog/tags/${t === 'Discord-Bot' ? 'Discord Bot' : t}/`])),
};

export default defineConfig({
  site: 'https://furunov.github.io',
  trailingSlash: 'always',
  redirects,
  // 転送だけのページ（旧 URL）と、リンクのカードを描くページ（/og/、公開しない）はサイトマップに入れない
  integrations: [
    sitemap({ filter: (page) => !page.startsWith('https://furunov.github.io/og/') && !Object.keys(redirects).some((r) => page === `https://furunov.github.io${r}/`) }),
    budoux(),
  ],
  markdown: {
    remarkPlugins: [remarkMath, remarkBreaks, remarkCjkFriendly],
    rehypePlugins: [rehypeKatex],
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
});
