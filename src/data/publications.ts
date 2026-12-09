// 業績。Publications には予稿のあるもの（国際会議・国内会議の論文、プレプリント）だけを載せ、
// 予稿のない発表は CV の Talks に回す（2026-12-09 に決めた）。
// 中身は publications.json（CMS で編集する）。arXiv の論文は arXiv と BibTeX（arXiv が生成するもの）に張る
import pubData from './publications.json';

export type Kind = 'conf' | 'dom' | 'pre';
export type Pub = {
  kind: Kind;
  year: number;
  title: string;
  authors: string;
  venue: string;
  shape: 'sparse' | 'block';
  links: { label: string; href: string }[];
  // プロフィールの「主な業績」に出すもの
  featured?: boolean;
  lang?: 'ja';
};

export const publications = pubData as Pub[];

export const kinds: [Kind, string][] = [
  ['conf', 'International conference papers'],
  ['dom', 'Domestic conference papers'],
  ['pre', 'Preprints'],
];

// 論文の形はプロフィールと同じ 5×12 の行列。0 でない要素だけを色にする
const shapes = {
  sparse: (r: number, c: number) => [[0, 2], [1, 7], [2, 4], [3, 10], [4, 1], [4, 8]].some(([a, b]) => a === r && b === c),
  block: (r: number, c: number) => [[0, 5, 1, 4], [0, 5, 7, 9]].some(([r0, r1, c0, c1]) => r >= r0 && r < r1 && c >= c0 && c < c1),
};
export const glyph = (k: Pub['shape']) => {
  const o: string[] = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 12; c++) o.push('border-radius: 1px; background: ' + (shapes[k](r, c) ? 'var(--link)' : 'var(--border)'));
  return o;
};

// researchmap にあるが、予稿がないので Publications に載せない発表（CV の Talks にだけ載せる）。
// scripts/fetch-data.mjs が「Publications に無い業績」として知らせないように、タイトルをここに持つ
export const talkOnlyTitles = [
  'Tensor Completion with Adaptive Block Multi-layer Sparsity-based CP Decomposition',
  '任意の線形変換に基づく特徴空間での適応的ブロックスパース正則化',
];
