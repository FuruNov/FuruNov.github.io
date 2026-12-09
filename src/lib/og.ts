import { createHash } from 'node:crypto';
import { getCollection, type CollectionEntry } from 'astro:content';
import profile from '../data/profile.json';
import cv from '../data/cv.json';
import lives from '../data/lives.json';
import { publications } from '../data/publications';
import cardSource from '../components/OgCard.astro?raw';
import { titlePlain } from './title';

// SNS にリンクを貼ったときのカード（OGP の画像）。カードの中身はここでデータから作り、
// /og/<key>/ のページ（OgCard.astro）が描き、scripts/og.mjs がビルドの後に 1200×630 の PNG に撮る。
// 中身は 2026-12-09 にモックアップで決めた（見出しはページの見出しと同じ、右上にページの中身を表す図、
// 下の段はアイコン・名前・URL）

export type Foot = { name: string; en?: string; sub?: string } | null;
export type Card =
  | { kind: 'top'; title: string; sub: string; aff: string[] }
  | { kind: 'pubs'; title: string; papers: string[] }
  | { kind: 'cv'; title: string; rows: [string, string][] }
  | { kind: 'blogIndex'; title: string; posts: { title: string; date: string }[] }
  | { kind: 'post'; title: string; date: string; tex?: string; img?: string }
  | { kind: 'hobbies'; title: string }
  | { kind: 'hobby'; title: string; icon: 'anime' | 'music' | 'game' }
  | { kind: 'live'; title: string; tickets: { date: string; title: string }[] };
export type CardData = Card & { foot: Foot; warm: boolean };

const JA: Foot = { name: '古橋 敬信', en: 'Takanobu Furuhashi' };
const EN: Foot = { name: 'Takanobu Furuhashi', sub: profile.en.aff1b };

const ymd = (d: Date) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
const jaDate = (d: Date) => `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;

// 記事の中心の数式。frontmatter の ogMath があればそれを、無ければ本文の最初の別行立ての数式を使う。
// 数式の無い記事は本文の最初の画像を使う
const firstTex = (body: string) => body.match(/\$\$([\s\S]+?)\$\$/)?.[1].trim();
const firstImg = (body: string) => body.match(/!\[[^\]]*\]\(\.\/assets\/([^)\s]+)\)/)?.[1];

// CV の年表。学歴・職歴・研究滞在を開始の年の新しい順に 5 つ。説明は最初の読点の前（Ph.D. student など）だけ
const cvRows = (): [string, string][] =>
  cv.filter((s) => s.label !== 'Talks').flatMap((s) => s.items)
    .map((i) => [i.when.slice(0, 4), i.what.split(',')[0]] as [string, string])
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 5);

async function posts() {
  return (await getCollection('blog', (e) => !e.data.draft)).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

const postCard = (p: CollectionEntry<'blog'>): CardData => {
  const body = p.body ?? '';
  const tex = (p.data as { ogMath?: string }).ogMath ?? firstTex(body);
  return { kind: 'post', title: p.data.title, date: jaDate(p.data.date), tex, img: tex ? undefined : firstImg(body), foot: { ...JA!, sub: jaDate(p.data.date) }, warm: false };
};

export async function allCards(): Promise<Record<string, CardData>> {
  const ps = await posts();
  const cards: Record<string, CardData> = {
    'top-ja': { kind: 'top', title: '古橋 敬信', sub: 'Takanobu Furuhashi', aff: [`${profile.ja.aff1b} ${profile.ja.aff1a}`, `理化学研究所 AIP ${profile.ja.aff2a}`], foot: null, warm: false },
    'top-en': { kind: 'top', title: 'Takanobu Furuhashi', sub: '古橋 敬信', aff: [`${profile.en.aff1a}, ${profile.en.aff1b}`, `${profile.en.aff2a}, ${profile.en.aff2b}`], foot: null, warm: false },
    pubs: { kind: 'pubs', title: 'Publications', papers: publications.filter((p) => p.kind === 'conf').slice(0, 2).map((p) => p.title), foot: EN, warm: false },
    cv: { kind: 'cv', title: 'CV', rows: cvRows(), foot: EN, warm: false },
    blog: { kind: 'blogIndex', title: 'ブログ', posts: ps.slice(0, 2).map((p) => ({ title: p.data.title, date: ymd(p.data.date) })), foot: JA, warm: false },
    hobbies: { kind: 'hobbies', title: 'Hobbies', foot: JA, warm: true },
    'hobbies-anime': { kind: 'hobby', title: 'アニメ', icon: 'anime', foot: JA, warm: true },
    'hobbies-music': { kind: 'hobby', title: '音楽', icon: 'music', foot: JA, warm: true },
    'hobbies-game': { kind: 'hobby', title: 'ゲーム', icon: 'game', foot: JA, warm: true },
    'hobbies-live': { kind: 'live', title: 'ライブ・イベント', tickets: lives.lives.slice(0, 3).map((l) => ({ date: l.date.replace(/-/g, '.'), title: l.title })), foot: JA, warm: true },
  };
  for (const p of ps) cards[`blog-${p.id}`] = postCard(p);
  return cards;
}

// 画像のファイル名に中身のハッシュを入れる。X や Discord は同じ URL の画像を長く使い回すので、
// 中身が変わったら URL を変えて、新しく貼ったリンクに新しいカードが出るようにする。
// カードの見た目（OgCard.astro）を変えたときも作り直す
export const cardHash = (c: CardData) => createHash('sha1').update(JSON.stringify(c)).update(cardSource).digest('hex').slice(0, 10);

let cache: Promise<Record<string, CardData>> | undefined;
export async function ogImage(key: string) {
  cache ??= allCards();
  const c = (await cache)[key];
  if (!c) throw new Error(`リンクのカードが無い: ${key}`);
  return `/og/${key}-${cardHash(c)}.png`;
}

