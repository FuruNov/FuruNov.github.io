import { getCollection, type CollectionEntry } from 'astro:content';
import { getImage } from 'astro:assets';

export type Thumb = { kind: 'img'; src: string } | { kind: 'glyph'; shape: 'sparse' | 'block'; seed: number } | { kind: 'text'; label: string };
export type PostItem = { id: string; title: string; href: string; date: string; tags: string[]; topic: 'research' | 'dev'; thumb: Thumb };

// ブログの一覧のサムネイル（2026-12-09 にモックアップの A 案に決めた）。
// CMS で画像を選んだ記事はその画像。ほかは、スパース正則化の記事なら点の図
// （「ブロックスパース正則化」のタグならブロックの図、ほかは要素ごとの図）、それ以外は最初のタグの名前
async function thumbOf(e: CollectionEntry<'blog'>): Promise<Thumb> {
  if (e.data.thumbnail) return { kind: 'img', src: (await getImage({ src: e.data.thumbnail, width: 176, format: 'webp' })).src };
  const tags = e.data.tags ?? [];
  if (tags.includes('ブロックスパース正則化')) return { kind: 'glyph', shape: 'block', seed: 0 };
  // 点の位置は記事ごとに変える。記事の名前から決めるので、ビルドのたびに変わることはない
  if (tags.some((t) => t.includes('スパース'))) return { kind: 'glyph', shape: 'sparse', seed: [...e.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 233280, 7) };
  return { kind: 'text', label: tags[0] ?? 'Blog' };
}

export async function publishedPosts() {
  return (await getCollection('blog', (e) => !e.data.draft)).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

// 一覧に渡す形。移す前に書いた記事は、日付の代わりに書いた年（YYYY）を入れる
export async function listPosts(): Promise<PostItem[]> {
  const entries = await publishedPosts();
  const items = await Promise.all(entries.map(async (e) => ({
    id: e.id,
    title: e.data.title,
    href: `/blog/${e.id}/`,
    date: e.data.written ? String(e.data.written) : e.data.date.toISOString().slice(0, 10),
    tags: e.data.tags ?? [],
    topic: ((e.data.tags ?? []).some((t) => t.includes('スパース')) ? 'research' : 'dev') as PostItem['topic'],
    thumb: await thumbOf(e),
  })));
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

// タグごとの記事の数。多い順、同じ数なら名前の順
export function tagCounts(posts: PostItem[]) {
  const m = new Map<string, number>();
  for (const p of posts) for (const t of p.tags) m.set(t, (m.get(t) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ja'));
}
export const tagHref = (t: string) => `/blog/tags/${encodeURIComponent(t)}/`;

// 本文から数式・コード・HTML・Markdown の記号を除いた文。記事の説明（description）と検索に使う。
// 検索で LaTeX の記号（\mathbf など）に当たらないように、数式は除く
export const plainText = (body: string) => body
  .replace(/```[\s\S]*?```/g, ' ').replace(/\$\$[\s\S]*?\$\$/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#+\s.*$/gm, ' ')
  .replace(/\$([^$]*)\$/g, '$1').replace(/\\ell/g, 'ℓ').replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '')
  .replace(/[*_`>#|]/g, '').replace(/\s+/g, ' ').trim();
