import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { titlePlain } from '../lib/title';

export async function GET(context: APIContext) {
  const posts = (await getCollection('blog', (e) => !e.data.draft)).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
  return rss({
    title: '古橋 敬信のブログ',
    description: 'スパース正則化と開発のメモ',
    site: context.site!,
    items: posts.map((p) => ({ title: titlePlain(p.data.title), pubDate: p.data.date, link: `/blog/${p.id}/`, categories: p.data.tags ?? [] })),
  });
}
