---
date: 2025-06-20
written: 2022
slug: build_tectonic
title: Tectonic で日本語 LaTeX 環境構築
draft: false
tags:
    - LaTeX
    - Tectonic
---

※ 本記事は2022年に書いた記事を更新したものです．少々情報が古いかもしれません．

# はじめに
Tectonic は Rust 製のモダンな LaTeX 組版エンジンです
XeTeX と TexLive を元にして作られています

▼ 公式サイト

[The Tectonic Typesetting System](https://tectonic-typesetting.github.io/en-US/)

# メリット
1. `\usepackage` で指定したパッケージを自動でインストール
    ▲ **ファイルサイズが巨大**な TexLive Full（下記補足）のインストールが不要

2. 文書のビルド（PDF作成）が容易
    ▲ わずか数行のコマンドでビルド可能

## TexLive
**ローカル環境で LaTeX を動かすためのファイル群**
これのおかげで**環境構築に苦労する**こともしばしば．．．
また，パッケージを不自由なく使うためには，**巨大（数GB程度？）**な TexLive Full をインストールする必要があり，**インストールにとても時間がかかる**

# インストール
以下のコマンドをターミナル上で実行するとインストールできます

```bash
**curl --proto '=https' --tlsv1.2 -fsSL https://drop-sh.fullyjustified.net |sh**
```

次に `tectonic -h` と打って Tectonic のヘルプが出ればインストール成功です

▼ ドキュメント

brew や cargo を用いたインストール方法も記載されている
[The Tectonic Typesetting System](https://tectonic-typesetting.github.io/book/latest/installation/index.html)

# 文書作成 → PDF 作成まで
コマンドをターミナル上でいくつか実行するのみで完了です
▼ ビルドに用いるファイル群を作成するコマンド

```bash
tectonic -X new myfirstdoc
```

```txt
./
├── src/
│  ├── _postamble.tex （本文の後に記述）
│  ├── _preamble.tex （本文の前に記述）
│  └── **index.tex （本文）**
└── Tectonic.toml （設定ファイル）
```

▼ ビルドを行うコマンド

```bash
tectonic -X build # cd myfirstdoc/src などで src ディレクトリへ移動してから実行
```

```txt

./
├── build/
│  └── default/
│     └── **default.pdf （生成物）**
├── src/
│  ├── _postamble.tex
│  ├──_preamble.tex
│  └── index.tex
└── Tectonic.toml

```

▼ ドキュメント

[The Tectonic Typesetting System](https://tectonic-typesetting.github.io/book/latest/getting-started/first-document.html)

# 日本語表示への対応
`_preamble.tex` の `\documentclass` を以下の通りに書き換えた上でビルドしてください
．．．以上！！！

```latex
\documentclass[
    xelatex,
    ja=standard,
]{bxjsarticle}
```

# まとめ
以上で Tectonic を用いた日本語 LaTeX 環境の構築は終了です
TexLive と違って一瞬で終わるので楽ちんですね
