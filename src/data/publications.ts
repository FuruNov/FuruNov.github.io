// 業績。Publications には予稿のあるもの（国際会議・国内会議の論文、プレプリント）だけを載せ、
// 予稿のない発表は CV の Talks に回す（2026-12-09 に決めた）。
// DOI と arXiv の ID は researchmap の misc から取った。BibTeX は arXiv の生成するものに張る。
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

const arxiv = (id: string) => [
  { label: 'arXiv', href: `https://arxiv.org/abs/${id}` },
  { label: 'BibTeX', href: `https://arxiv.org/bibtex/${id}` },
];

export const publications: Pub[] = [
  {
    kind: 'conf', year: 2026, featured: true, shape: 'sparse',
    title: 'WEEP: A Differentiable Nonconvex Sparse Regularizer via Weakly-Convex Envelope',
    authors: 'T. Furuhashi, H. Hontani, Q. Zhao, T. Yokota', venue: 'ICASSP 2026',
    links: arxiv('2507.20447'),
  },
  {
    kind: 'conf', year: 2024, featured: true, shape: 'block',
    title: 'Adaptive Block Sparse Regularization Under Arbitrary Linear Transform',
    authors: 'T. Furuhashi, H. Hontani, T. Yokota', venue: 'EUSIPCO 2024',
    links: [{ label: 'DOI', href: 'https://doi.org/10.23919/EUSIPCO63174.2024.10714986' }, ...arxiv('2401.15292')],
  },
  {
    kind: 'dom', year: 2026, shape: 'block',
    title: 'Hadamard Power-Parameterized Latent Optimally Partitioning and Its Application to Robust 2-D Block-Sparse ISAR Imaging',
    authors: 'T. Furuhashi, H. Hontani, Q. Zhao, T. Yokota', venue: 'The 41st Signal Processing Symposium (SIPS 2026)',
    links: [],
  },
  {
    kind: 'pre', year: 2026, featured: true, shape: 'block',
    title: 'Deep Unfolded Latent Optimally Partitioned-ℓ2/ℓ1 Networks for Data-driven Block-Sparse Recovery',
    authors: 'T. Furuhashi, H. Hontani, Q. Zhao, T. Yokota', venue: 'arXiv preprint',
    links: arxiv('2606.12740'),
  },
  {
    kind: 'pre', year: 2026, featured: true, shape: 'block',
    title: 'Nonconvex Latent Optimally Partitioned Block-Sparse Recovery via Log-Sum and Minimax Concave Penalties',
    authors: 'T. Furuhashi, H. Kuroda, M. Yukawa, Q. Zhao, H. Hontani, T. Yokota', venue: 'arXiv preprint',
    links: arxiv('2603.01304'),
  },
];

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
