import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// 記事は Quartz の頃と同じファイル名を URL に使う（/blog/<ファイル名>/）
const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    // CMS が書くファイル名。URL（/blog/<slug>/）にも使う
    slug: z.string().optional(),
    title: z.string(),
    // Quartz へ移した日。移す前に書いた記事は written に書いた年を入れ、一覧ではその年に並べる
    date: z.coerce.date(),
    written: z.number().optional(),
    tags: z.array(z.string()).nullish(),
    draft: z.boolean().optional(),
    description: z.string().optional(),
  }),
});

export const collections = { blog };
