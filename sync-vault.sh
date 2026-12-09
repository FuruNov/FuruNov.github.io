#!/usr/bin/env bash
# Obsidian の vault の publish/ を content/ へ写し、--push を付けたら GitHub へ送る。
#
# 以前は content/ を pCloud へのシンボリックリンクにして `npx quartz sync` に任せていた。
# quartz sync はリンク先をそのまま content/ へ写してコミットするので、pCloud のマウント
# （davfs）が作る .davfs.tmp* まで公開リポジトリに入った。rsync で除外してから写す。
set -euo pipefail

# 2026-12 に Astro へ移し、記事は src/content/blog に置いて CMS（/admin）からも編集するようにした。
# vault から rsync --delete で写すと、CMS が書いた date・slug と、Astro 用に直した画像のパスが消える。
# vault と CMS のどちらで記事を書くかを決めるまで止めておく
echo "sync-vault.sh は Astro への移行で止めている（README を参照）" >&2
exit 1

vault="${OBSIDIAN_PUBLISH:-$HOME/pCloudDrive/Documents/Obsidian/publish}"
repo="$(cd "$(dirname "$0")" && pwd)"

if [[ ! -d "$vault" ]]; then
  echo "vault の publish/ が見つからない: $vault（pCloud がマウントされているか確かめる）" >&2
  exit 1
fi

# pCloud の同期の失敗で 0 バイトになったノートがあった（2025-06 の non_convex_sparse_reg.md）。
# そのまま写すと公開中の記事が空になるので、空の .md は写さず content/ の版を残す。
# pCloud のドライブ側で同じ名前のファイルが 2 つ見え、書き戻しても 0 バイトに戻ったので、
# vault を直すのは pCloud のアプリで行う
mapfile -t empty < <(cd "$vault" && find . -name '*.md' -size 0 -not -name '.davfs.tmp*' | sed 's#^\./#/#' | sort -u)
filters=()
if ((${#empty[@]})); then
  printf '空のノートは写さず、content/ の版を残す:\n' >&2
  for f in "${empty[@]}"; do
    printf '  %s\n' "${f#/}" >&2
    filters+=(--exclude="$f" --filter="P $f")
  done
fi

# --delete で vault から消したノートを content/ からも消す。
# content/bibliography.bib は vault に無いが、消すと過去の版との差分が増えるだけなので残す
# （引用に使うのはリポジトリ直下の bibliography.bib）
# memory_bank/ と GEMINI.md は記事を書くための AI 向けの下書き。サイトには出ないが、
# 公開リポジトリに入ると誰でも読めるので写さない
rsync -a --delete \
  --exclude='.davfs.tmp*' \
  --exclude='.obsidian/' \
  --exclude='/memory_bank/' \
  --exclude='/GEMINI.md' \
  --filter='P bibliography.bib' \
  "${filters[@]}" \
  "$vault/" "$repo/content/"

git -C "$repo" status --short -- content

if [[ "${1:-}" == "--push" ]]; then
  cd "$repo"
  nix shell nixpkgs#nodejs_22 -c npx quartz sync --no-pull
fi
