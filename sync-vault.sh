#!/usr/bin/env bash
# Obsidian の vault の publish/ を content/ へ写し、--push を付けたら GitHub へ送る。
#
# 以前は content/ を pCloud へのシンボリックリンクにして `npx quartz sync` に任せていた。
# quartz sync はリンク先をそのまま content/ へ写してコミットするので、pCloud のマウント
# （davfs）が作る .davfs.tmp* まで公開リポジトリに入った。rsync で除外してから写す。
set -euo pipefail

vault="${OBSIDIAN_PUBLISH:-$HOME/pCloudDrive/Documents/Obsidian/publish}"
repo="$(cd "$(dirname "$0")" && pwd)"

if [[ ! -d "$vault" ]]; then
  echo "vault の publish/ が見つからない: $vault（pCloud がマウントされているか確かめる）" >&2
  exit 1
fi

# pCloud の同期の失敗で 0 バイトになったノートがあった（2025-06 の non_convex_sparse_reg.md）。
# そのまま写すと公開中の記事が空になるので、空の .md があれば写す前に止める
mapfile -t empty < <(find "$vault" -name '*.md' -size 0 -not -name '.davfs.tmp*' | sort -u)
if ((${#empty[@]})); then
  printf '空のノートがあるので止めた（公開版は git show HEAD:content/<名前> で取り出せる）:\n' >&2
  printf '  %s\n' "${empty[@]}" >&2
  exit 1
fi

# --delete で vault から消したノートを content/ からも消す。
# content/bibliography.bib は vault に無いが、消すと過去の版との差分が増えるだけなので残す
# （引用に使うのはリポジトリ直下の bibliography.bib）
rsync -a --delete \
  --exclude='.davfs.tmp*' \
  --exclude='.obsidian/' \
  --filter='P bibliography.bib' \
  "$vault/" "$repo/content/"

git -C "$repo" status --short -- content

if [[ "${1:-}" == "--push" ]]; then
  cd "$repo"
  nix shell nixpkgs#nodejs_22 -c npx quartz sync --no-pull
fi
