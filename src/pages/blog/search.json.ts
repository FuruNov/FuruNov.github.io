import { loadDefaultJapaneseParser } from 'budoux';
import { publishedPosts, plainText } from '../../lib/posts';
import { titlePlain } from '../../lib/title';

// ブログの一覧の検索に使う、全記事のタイトル・タグ・本文（数式とコードを除いた文）。
// 本文は検索の結果に抜き出して見せるので、文節の境目に ZWSP（改行してよい位置）を置いておく。
// ページの本文と同じく、単語の途中で改行しないようにするため（scripts/budoux-integration.mjs）
const parser = loadDefaultJapaneseParser();
export async function GET() {
  const posts = await publishedPosts();
  const docs = posts.map((p) => ({
    href: `/blog/${p.id}/`,
    title: titlePlain(p.data.title),
    tags: p.data.tags ?? [],
    text: parser.parse(plainText(p.body ?? '')).join('​'),
  }));
  return new Response(JSON.stringify(docs), { headers: { 'content-type': 'application/json' } });
}
