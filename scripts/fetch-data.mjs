// 毎日の Actions で、YouTube のプレイリスト・Annict・researchmap から src/data/*.json を作り直す。
// 取得元ごとに独立させ、失敗したものは前回の JSON をそのまま残す（ページが空になるのを避ける）。
// 鍵が無い取得元は飛ばすので、手元では鍵を渡さずに実行しても壊れない。
import fs from 'node:fs';

const DATA = new URL('../src/data/', import.meta.url);
const read = (f) => JSON.parse(fs.readFileSync(new URL(f, DATA), 'utf8'));
const write = (f, v) => fs.writeFileSync(new URL(f, DATA), JSON.stringify(v, null, 2) + '\n');
const summary = [];
const log = (s) => { console.log(s); summary.push(s); };

async function getJson(url, headers = {}) {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${r.status} ${url.replace(/key=[^&]+/, 'key=***')}`);
  return r.json();
}

// 好きな曲：プレイリストの順（上ほど好き）。プレイリストには音源の動画が入るので、曲名・歌い手・表示に使う
// 公式 MV（mv）は手で整えた値をプレイリストの動画 ID で引き継ぎ、
// 新しく入った曲だけ動画のタイトルとチャンネル名（「 - Topic」を除く）で埋める
async function songs() {
  const key = process.env.YOUTUBE_API_KEY, list = process.env.YOUTUBE_PLAYLIST_ID || 'PLP0brogb4xs4';
  if (!key) return log('songs: YOUTUBE_API_KEY が無いので飛ばした');
  const old = new Map(read('songs.json').map((s) => [s.videoId, s]));
  const items = []; let page = '';
  do {
    const j = await getJson(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${list}&key=${key}${page ? '&pageToken=' + page : ''}`);
    items.push(...j.items); page = j.nextPageToken;
  } while (page);
  const next = items
    .map((it) => it.snippet)
    .filter((s) => s.resourceId?.videoId && s.title !== 'Deleted video' && s.title !== 'Private video')
    .map((s) => old.get(s.resourceId.videoId) ?? { videoId: s.resourceId.videoId, title: s.title, artist: (s.videoOwnerChannelTitle || '').replace(/ - Topic$/, '') });
  const added = next.filter((s) => !old.has(s.videoId));
  write('songs.json', next);
  log(`songs: ${next.length} 曲${added.length ? `（新しい曲 ${added.length}：${added.map((s) => s.title).join('、')}。曲名と歌い手を確かめる）` : ''}`);
}

// アニメ：Annict の「見た」「見てる」を放送の季節ごとに分け、新しい 4 季節を出す。
// 好きな作品（Annict のコレクション。API で取れないので anime-great.json に手で持つ）は太字にする
async function anime() {
  const token = process.env.ANNICT_TOKEN;
  if (!token) return log('anime: ANNICT_TOKEN が無いので飛ばした');
  const works = [];
  for (const status of ['watching', 'watched']) {
    for (let page = 1; ; page++) {
      const j = await getJson(`https://api.annict.com/v1/me/works?filter_status=${status}&fields=id,title,season_name,season_name_text,images&per_page=50&page=${page}&sort_season=desc`, { Authorization: `Bearer ${token}` });
      works.push(...j.works);
      if (!j.next_page) break;
    }
  }
  const great = new Set(read('anime-great.json'));
  const order = { winter: 0, spring: 1, summer: 2, autumn: 3 };
  const key = (n) => { const [y, s] = (n || '0-winter').split('-'); return Number(y) * 4 + (order[s] ?? 0); };
  const bySeason = new Map();
  for (const w of works) {
    if (!w.season_name) continue;
    if (!bySeason.has(w.season_name)) bySeason.set(w.season_name, []);
    if (!bySeason.get(w.season_name).some((x) => x.title === w.title)) bySeason.get(w.season_name).push({ title: w.title, fav: great.has(w.title), id: w.id, image: w.images?.recommended_url || w.images?.facebook?.og_image_url || '' });
  }
  const seasons = [...bySeason.entries()]
    .sort((a, b) => key(b[0]) - key(a[0]))
    .slice(0, 4)
    .map(([name, items]) => {
      const [y, s] = name.split('-');
      return { label: `${y} 年 ${{ winter: '冬', spring: '春', summer: '夏', autumn: '秋' }[s]}`, count: items.length, items };
    });
  write('anime-seasons.json', seasons);
  log(`anime: ${seasons.map((s) => `${s.label} ${s.count}`).join('、')}`);
}

// 業績：Publications は手で分類する（予稿のあるものだけを載せるため）。researchmap に載っていて
// publications.ts に無いものを知らせるだけにして、自動では加えない
async function researchmap() {
  // 載せた論文と、予稿がないので載せない発表（publications.ts の talkOnlyTitles）のタイトル
  const known = (fs.readFileSync(new URL('publications.json', DATA), 'utf8') + fs.readFileSync(new URL('publications.ts', DATA), 'utf8')).toLowerCase();
  const items = [];
  for (const type of ['misc', 'published_papers']) {
    const j = await getJson(`https://api.researchmap.jp/takanobu-furuhashi/${type}?limit=100`);
    items.push(...(j.items ?? []));
  }
  const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ');
  const unknown = items
    .map((i) => i.paper_title?.en || i.paper_title?.ja || '')
    .filter((t) => t && !known.includes(norm(t)))
    .filter((t, i, a) => a.indexOf(t) === i);
  log(unknown.length ? `researchmap: Publications に無い業績 ${unknown.length} 件（予稿があれば publications.ts に加える）：\n- ${unknown.join('\n- ')}` : 'researchmap: 新しい業績なし');
}

// ゲーム音楽：好きな曲と別のプレイリスト。歌の無い曲が多いので、歌い手の代わりに収録アルバム（作品名）を持つ。
// YouTube Music の音源の動画は、説明文の 3 段落目がアルバム名（Provided to YouTube by … / 曲名 · 作者 / アルバム / ℗ …）
async function gameSongs() {
  const key = process.env.YOUTUBE_API_KEY, list = process.env.YOUTUBE_GAME_PLAYLIST_ID || 'PLXhOV7okuelY';
  if (!key) return log('game-songs: YOUTUBE_API_KEY が無いので飛ばした');
  const old = new Map(read('game-songs.json').map((s) => [s.videoId, s]));
  const items = []; let page = '';
  do {
    const j = await getJson(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${list}&key=${key}${page ? '&pageToken=' + page : ''}`);
    items.push(...j.items); page = j.nextPageToken;
  } while (page);
  const album = (d) => { const p = (d || '').split(/\n\s*\n/); return /^Provided to YouTube/.test(p[0] || '') ? (p[2] || '').trim() : ''; };
  const next = items
    .map((it) => it.snippet)
    .filter((s) => s.resourceId?.videoId && s.title !== 'Deleted video' && s.title !== 'Private video')
    .map((s) => {
      // 発売日（説明文の Released on:）は作品を発売順に並べるのに使う。前からある曲にも、無ければ入れる
      const released = (s.description || '').match(/Released on: (\d{4}-\d{2}-\d{2})/)?.[1] ?? '';
      const o = old.get(s.resourceId.videoId);
      return o ? { ...o, released: o.released || released } : { videoId: s.resourceId.videoId, title: s.title, album: album(s.description), released };
    });
  const added = next.filter((s) => !old.has(s.videoId));
  write('game-songs.json', next);
  log(`game-songs: ${next.length} 曲${added.length ? `（新しい曲 ${added.length}：${added.map((s) => `${s.title}（${s.album || '作品名なし'}）`).join('、')}）` : ''}`);
}
// ゲーム音楽のうち Spotify にしか無い曲：CMS で曲の URL を入れ、曲名・ジャケットは oEmbed から、
// 収録アルバムと発売日は曲のページの公開情報（og:description の「作者 · アルバム · Song · 年」と music:release_date）から取る。
// Spotify の Web API は、2026-03 から作った人が Premium でないと動かないので使わない。どちらも認証が要らない
async function spotifySongs() {
  const list = read('game-songs-spotify.json');
  const unescape = (t) => t.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  let filled = 0;
  for (const s of list) {
    // 日本語の画面で共有すると /intl-ja/track/ の形になるので、言語の部分を外す
    const url = (s.url || '').split('?')[0].replace(/\/intl-[a-z-]+\//i, '/');
    if (!/^https:\/\/open\.spotify\.com\/track\//.test(url)) { log(`spotify: 曲の URL でない（${s.url}）`); continue; }
    const j = await getJson(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`);
    if (!s.title && j.title) { s.title = j.title; filled++; }
    if (j.thumbnail_url) s.image = j.thumbnail_url;
    if (!s.album || !s.released) {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64)' } });
      const html = r.ok ? await r.text() : '';
      const desc = html.match(/<meta property="og:description" content="([^"]*)"/)?.[1] ?? '';
      const parts = unescape(desc).split(' · ');
      if (!s.album && parts.length >= 4) s.album = parts.slice(1, -2).join(' · ');
      if (!s.released) s.released = html.match(/<meta name="music:release_date" content="(\d{4}-\d{2}-\d{2})"/)?.[1] ?? '';
    }
  }
  write('game-songs-spotify.json', list);
  log(`spotify: ${list.length} 曲${filled ? `（曲名を ${filled} 曲取得した）` : ''}`);
}
for (const [name, f] of [['songs', songs], ['game-songs', gameSongs], ['spotify', spotifySongs], ['anime', anime], ['researchmap', researchmap]]) {
  try { await f(); } catch (e) { log(`${name}: 取得に失敗したので前回のデータのまま（${e.message}）`); }
}
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary.map((s) => s + '\n').join(''));
