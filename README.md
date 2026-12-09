# furunov.github.io

古橋 敬信の研究者サイト。Astro で作り、GitHub Pages に公開する（2026-12 に Quartz から移した）。

## 手元で見る

```sh
pnpm install
pnpm dev        # http://localhost:4321/
pnpm build      # dist/ に書き出す
```

## 中身の置き場所

| 中身 | 場所 | 更新のしかた |
|---|---|---|
| ブログの記事 | `src/content/blog/*.md` | CMS か手で。数式は `$…$` と `$$…$$`（KaTeX） |
| プロフィールの文章 | `src/data/profile.json` | CMS |
| 業績（予稿のあるものだけ） | `src/data/publications.json` | CMS。予稿のない発表は CV の Talks に書く |
| CV | `src/data/cv.json` | CMS |
| ライブ・即売会、ゲーム、好きなアニメ | `src/data/lives.json` など | CMS |
| 好きな曲とゲーム音楽の順番、アニメのクールごとの一覧 | `src/data/songs.json`、`src/data/game-songs.json`、`src/data/anime-seasons.json` | 毎日の Actions が YouTube と Annict から取得する |
| Spotify にしか無いゲーム音楽 | `src/data/game-songs-spotify.json` | CMS で曲の URL を入れる。曲名・ジャケット・収録アルバム・発売日は、毎日の Actions が Spotify の oEmbed と曲のページの公開情報から取る（Web API は Premium が要るので使わない） |

CMS は `/admin/`（Sveltia CMS）。「GitHub でサインイン」でログインし、保存すると v4 にコミットされる。
ログインは GitHub App（furunov-site-cms、このリポジトリの Contents の読み書きだけ）と、Cloudflare Workers の中継
（`cms-auth/`、https://furunov-cms-auth.furunov.workers.dev ）を通る。中継は sveltia/sveltia-cms-auth の `src/index.js` をそのまま使い、
トークンを渡す先を furunov.github.io に限っている。中継を更新するときは `cd cms-auth && npx wrangler@4 deploy`。
GitHub App の秘密の鍵は `npx wrangler@4 secret put GITHUB_CLIENT_SECRET --name furunov-cms-auth` で登録する（リポジトリには置かない）。
Cloudflare のアカウントは Worker の URL を既定で非公開にしているので、この Worker だけ Access のポリシー「Make this Worker public」を付けている。

## 毎日の更新

`.github/workflows/deploy.yml` が毎日 5:00（日本時間）に `scripts/fetch-data.mjs` を実行し、データが変わっていればコミットしてから公開する。
取得に失敗した取得元は前日のデータのまま公開する。researchmap に Publications に無い業績があれば、実行結果の Summary に出す（自動では加えない）。

使う secrets:

- `YOUTUBE_API_KEY`: YouTube Data API v3 のキー（プレイリスト「大好きな曲」を読む）
- `ANNICT_TOKEN`: Annict の個人用アクセストークン（読み取りのみ）

## 旧 URL

Quartz の頃の `/<ファイル名>` と `/tags/<タグ>` は `astro.config.mjs` の `redirects` で新しい URL に転送する。

## リンクのカード（OGP の画像）

SNS にリンクを貼ったときのカードは、`pnpm build` の後に `pnpm og`（`scripts/og.mjs`）が Chrome で撮って `dist/og/<名前>-<ハッシュ>.png` に置く。中身は `src/lib/og.ts` がデータ（論文・CV・ライブ・記事）から作り、見た目は `src/components/OgCard.astro`。ファイル名のハッシュは中身と見た目から作るので、どちらかが変わると URL も変わり、新しく貼ったリンクに新しいカードが出る。

- 記事のカードの数式は、frontmatter の `ogMath` があればそれを、無ければ本文の最初の `$…$` を使う。数式が無ければ本文の最初の画像を使う
- 記事のタイトルには `$…# furunov.github.io

古橋 敬信の研究者サイト。Astro で作り、GitHub Pages に公開する（2026-12 に Quartz から移した）。

## 手元で見る

```sh
pnpm install
pnpm dev        # http://localhost:4321/
pnpm build      # dist/ に書き出す
```

## 中身の置き場所

| 中身 | 場所 | 更新のしかた |
|---|---|---|
| ブログの記事 | `src/content/blog/*.md` | CMS か手で。数式は `$…$` と `$$…$$`（KaTeX） |
| プロフィールの文章 | `src/data/profile.json` | CMS |
| 業績（予稿のあるものだけ） | `src/data/publications.json` | CMS。予稿のない発表は CV の Talks に書く |
| CV | `src/data/cv.json` | CMS |
| ライブ・即売会、ゲーム、好きなアニメ | `src/data/lives.json` など | CMS |
| 好きな曲とゲーム音楽の順番、アニメのクールごとの一覧 | `src/data/songs.json`、`src/data/game-songs.json`、`src/data/anime-seasons.json` | 毎日の Actions が YouTube と Annict から取得する |
| Spotify にしか無いゲーム音楽 | `src/data/game-songs-spotify.json` | CMS で曲の URL を入れる。曲名・ジャケット・収録アルバム・発売日は、毎日の Actions が Spotify の oEmbed と曲のページの公開情報から取る（Web API は Premium が要るので使わない） |

CMS は `/admin/`（Sveltia CMS）。「GitHub でサインイン」でログインし、保存すると v4 にコミットされる。
ログインは GitHub App（furunov-site-cms、このリポジトリの Contents の読み書きだけ）と、Cloudflare Workers の中継
（`cms-auth/`、https://furunov-cms-auth.furunov.workers.dev ）を通る。中継は sveltia/sveltia-cms-auth の `src/index.js` をそのまま使い、
トークンを渡す先を furunov.github.io に限っている。中継を更新するときは `cd cms-auth && npx wrangler@4 deploy`。
GitHub App の秘密の鍵は `npx wrangler@4 secret put GITHUB_CLIENT_SECRET --name furunov-cms-auth` で登録する（リポジトリには置かない）。
Cloudflare のアカウントは Worker の URL を既定で非公開にしているので、この Worker だけ Access のポリシー「Make this Worker public」を付けている。

## 毎日の更新

`.github/workflows/deploy.yml` が毎日 5:00（日本時間）に `scripts/fetch-data.mjs` を実行し、データが変わっていればコミットしてから公開する。
取得に失敗した取得元は前日のデータのまま公開する。researchmap に Publications に無い業績があれば、実行結果の Summary に出す（自動では加えない）。

使う secrets:

- `YOUTUBE_API_KEY`: YouTube Data API v3 のキー（プレイリスト「大好きな曲」を読む）
- `ANNICT_TOKEN`: Annict の個人用アクセストークン（読み取りのみ）

## 旧 URL

Quartz の頃の `/<ファイル名>` と `/tags/<タグ>` は `astro.config.mjs` の `redirects` で新しい URL に転送する。

 で数式を書ける。見出し・一覧・カードでは KaTeX で描き、`<title>` と RSS では ℓ₂ のような文字にする（`src/lib/title.ts`）
- 撮るときに、図が文字に重なる・カードからはみ出す・見出しが枠からはみ出すと失敗する

## 日本語の改行

ビルドの最後に、全ページの日本語を BudouX で文節に区切って `<wbr>` を置く（`scripts/budoux-integration.mjs`）。`site.css` で `word-break: keep-all` にしてあるので、単語の途中では改行しない。

## 公開の前の検査

`pnpm build` と `pnpm og` の後に `pnpm check`（`scripts/check-site.mjs`）を実行する。Actions でも公開の前に実行し、問題があれば公開しない。

- サイト内を指す src・href・srcset の参照切れ（本文に HTML の `<img src="assets/...">` を書くと 404 になる。画像は Markdown の書き方で入れる）
- 全ページを幅 320px と 390px で開いたときの横のはみ出し
- サイト内の画像の読み込み
- 各ページの og:image（リンクのカード）があり、画像が `dist/og/` にあるか

手元では Chrome が要る: `export CHROME_PATH=$(nix shell nixpkgs#chromium -c which chromium); pnpm build && pnpm og && pnpm check`
