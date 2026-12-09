// Hobbies の 5 ページが使う値を src/data/*.json から作る。
// lives・games・anime-favorites・anime-great は手（CMS）で、songs・anime-seasons は scripts/fetch-data.mjs で更新する
import livesData from '../data/lives.json';
import games from '../data/games.json';
import animeFavorites from '../data/anime-favorites.json';
import animeSeasons from '../data/anime-seasons.json';
import animeGreat from '../data/anime-great.json';
import songsData from '../data/songs.json';
import gameSongsData from '../data/game-songs.json';
import spotifySongsData from '../data/game-songs-spotify.json';

const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const watch = (id: string) => `https://www.youtube.com/watch?v=${id}`;
const yt = (title: string, id: string) => ({ title, img: thumb(id), href: watch(id) });

// 写真のない公演は日付を大きく出す。タイルの色は 3 色を順に使う
const tiles = ['var(--tile1)', 'var(--tile2)', 'var(--tile3)'];
const row = (e: { date: string; where?: string; photo?: string }, i: number) => {
  const d = new Date(e.date + 'T00:00:00+09:00');
  return {
    ...e, ymd: e.date.replace(/-/g, '.'), md: `${d.getMonth() + 1}.${d.getDate()}`, noPhoto: !e.photo,
    tile: tiles[i % 3], tileText: 'var(--body)',
    whereStyle: e.where === '現地' ? 'color: var(--text); font-weight: 600' : '',
  };
};
export const lives = [...livesData.lives].sort((a, b) => b.date.localeCompare(a.date)).map(row);
// 即売会もライブと同じ行の形にそろえ、年ごとに新しい順で混ぜる
const fairRows = livesData.fairs.map((e) => ({ ...row({ date: e.date }, 0), title: `${e.title}（${e.note}）`, where: '即売会', venue: '', photo: '', noPhoto: true, tile: 'var(--fairbg)', tileText: 'var(--fairtext)', whereStyle: 'color: var(--muted)' }));
const all = [...lives, ...fairRows].sort((a, b) => b.date.localeCompare(a.date));
export const liveYears = [...new Set(all.map((e) => e.date.slice(0, 4)))].map((year) => ({ year, items: all.filter((e) => e.date.startsWith(year)) }));

const favWorks = animeFavorites.reduce((n, w) => n + w.works, 0);
export const animeFavList = animeFavorites.map((w) => ({ ...w, img: thumb(w.pv), href: watch(w.pv), meta: w.season }));
// 好きな作品に入っている作品は太字にして、一覧の中でも見つけやすくする
export const seasonRows = animeSeasons.map((s) => ({
  ...s,
  items: s.items.map((w, i) => ({ ...w, style: w.fav ? 'font-weight: 600; color: var(--text)' : '', sep: i < s.items.length - 1 ? '、' : '' })),
}));

export const gameFavs = games.favorites.map((g) => ({ ...yt(g.title, g.pv), meta: (g.platform ? g.platform + '、' : '') + '★' + g.rating }));
export const gamePlayed = games.played.map((g) => ({ name: g.title, platform: g.platform, rate: g.rating, when: g.when }));

// 順番はプレイリスト（音源の動画）、表示は公式 MV があればそちら（mv）
const songVideo = (s: { videoId: string; mv?: string }) => s.mv ?? s.videoId;
export const songs = songsData.map((s) => ({ title: s.title, artist: s.artist, v: songVideo(s), img: thumb(songVideo(s)), href: watch(songVideo(s)) }));

// ゲーム音楽は作品ごとにまとめる。サムネイルは収録アルバムのジャケットなので、曲ごとに並べると同じ画像が続くため。
// 作品名は収録アルバム名の「〜」や英語の副題より前（「東方地霊殿　〜 Subterranean Animism. サウンドトラック」→「東方地霊殿」）。
// 作品は発売の古い順（収録アルバムの発売日。Spotify の曲は CMS の発売年）。日付の無い作品は最後
// 英語だけのアルバム名（Whenever You Need Somebody など）は切らずにそのまま使う
const workName = (album: string) => {
  const head = album.split(/[\s　]+(?:[～〜~]|[A-Za-z])/)[0].replace(/\s*(?:オリジナル・?)?サウンドトラック$/, '');
  return (/[^\x00-\x7f]/.test(head) ? head : album.trim()) || 'そのほか';
};
export const gameMusic: { name: string; img: string; href: string; square?: boolean; released: string; songs: { title: string; href: string }[] }[] = [];
for (const s of gameSongsData as { videoId: string; title: string; album: string; released?: string }[]) {
  const name = workName(s.album);
  let g = gameMusic.find((x) => x.name === name);
  if (!g) gameMusic.push((g = { name, img: thumb(s.videoId), href: watch(s.videoId), released: '', songs: [] }));
  if (s.released && (!g.released || s.released < g.released)) g.released = s.released;
  // 曲名の英語の副題（「輝く針の小人族　～ Little Princess」の「～ Little Princess」）は省く。折り返して縦に伸びるため
  g.songs.push({ title: s.title.split(/[\s　]+[～〜~]\s*(?=[A-Za-z0-9])/)[0], href: watch(s.videoId) });
}
// Spotify の曲。作品名は CMS で入れた値か、無ければ収録アルバム名から YouTube の曲と同じ規則で作る。
// ジャケットは正方形なので、表示で切り抜かずに全体を出す（square）
for (const s of spotifySongsData as { url: string; work?: string; title?: string; image?: string; album?: string; released?: string }[]) {
  if (!s.url) continue;
  const name = s.work || workName(s.album ?? '');
  const title = (s.title || '').split(/[\s　]+[～〜~]\s*(?=[A-Za-z0-9])/)[0] || s.url;
  let g = gameMusic.find((x) => x.name === name);
  if (!g) gameMusic.push((g = { name, img: s.image ?? '', href: s.url, square: true, released: '', songs: [] }));
  if (s.released && (!g.released || s.released < g.released)) g.released = s.released;
  g.songs.push({ title, href: s.url });
}
gameMusic.sort((x, y) => (x.released || '9999').localeCompare(y.released || '9999'));
export const gameSongCount = gameSongsData.length + spotifySongsData.length;

// Hobbies のトップの棚。1 行（6 本）に収め、残りは「〜を見る」の先のページに出す
export const shelves = [
  { name: '好きなアニメ', edit: 'hobbies/entries/anime-favorites', more: `${favWorks} 作品を見る`, moreHref: '/hobbies/anime/', items: animeFavorites.map((w) => yt(w.title, w.pv)) },
  { name: '好きな曲', edit: 'hobbies/entries/songs', more: `${songsData.length} 曲を見る`, moreHref: '/hobbies/music/', items: songsData.map((s) => yt(`${s.title}（${s.artist}）`, songVideo(s))) },
  { name: '好きなゲーム', edit: 'hobbies/entries/games', more: 'ライブラリを見る', moreHref: '/hobbies/game/', items: games.favorites.map((g) => yt(g.title, g.pv)) },
  // 作品ごとのジャケットを 1 枚ずつ（同じジャケットが続かないように）
  { name: '好きなゲーム音楽', edit: 'hobbies/entries/game-songs', more: `${gameSongCount} 曲を見る`, moreHref: '/hobbies/music/', items: gameMusic.map((g) => ({ title: g.name, img: g.img, href: g.href })) },
  // 最新のクールに Annict で見た作品。画像は Annict が持つ公式サイトの画像の URL（無ければ作品名の文字のタイル）
  { name: '最近見たアニメ', edit: '', more: 'クールごとに見る', moreHref: '/hobbies/anime/', items: (animeSeasons[0]?.items ?? []).map((w: { title: string; id?: number; image?: string }) => ({ title: w.title, img: w.image?.replace(/^http:/, 'https:') ?? '', href: w.id ? `https://annict.com/works/${w.id}` : 'https://annict.com/@Nov', noPlay: true })) },
].map((s) => ({ ...s, items: s.items.slice(0, 6) }));

export const greatCount = animeGreat.length;

