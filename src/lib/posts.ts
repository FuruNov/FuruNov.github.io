import { getCollection } from 'astro:content';

// 一覧に渡す形。移す前に書いた記事は、日付の代わりに書いた年（YYYY）を入れる
export async function listPosts() {
  const entries = await getCollection('blog', (e) => !e.data.draft);
  return entries
    .map((e) => ({
      title: e.data.title,
      href: `/blog/${e.id}/`,
      date: e.data.written ? String(e.data.written) : e.data.date.toISOString().slice(0, 10),
      tags: e.data.tags ?? [],
      topic: (e.data.tags ?? []).some((t) => t.includes('スパース')) ? 'research' : 'dev',
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
}
