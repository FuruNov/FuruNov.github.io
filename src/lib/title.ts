import katex from 'katex';

// 記事のタイトルには $…$ で数式を書ける（例: LOP-$\ell_2/\ell_1$）。
// 見出しと一覧とリンクのカードでは KaTeX で描き、<title> や RSS のように HTML を書けない所では文字にする

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 太字の見出しの中では、数式も太字（\boldsymbol）にそろえる。一覧のように太字でない所では bold を false にする
export const titleHtml = (t: string, bold = true) =>
  t.split(/(\$[^$]+\$)/).map((p) => (p.startsWith('$') && p.endsWith('$') && p.length > 2
    ? katex.renderToString(bold ? `\\boldsymbol{${p.slice(1, -1)}}` : p.slice(1, -1), { output: 'html', throwOnError: false })
    : esc(p))).join('');

const sub: Record<string, string> = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };
const sym: Record<string, string> = { ell: 'ℓ', alpha: 'α', beta: 'β', gamma: 'γ', lambda: 'λ', mu: 'μ', sigma: 'σ', infty: '∞' };

// 文字にするときは \ell を ℓ、_2 を ₂ のように Unicode の文字に置き換える。置き換えられない記号は名前を外して残す
export const titlePlain = (t: string) =>
  t.replace(/\$([^$]+)\$/g, (_, m: string) => m
    .replace(/\\([a-zA-Z]+)/g, (__, n: string) => sym[n] ?? '')
    .replace(/_\{?([0-9]+)\}?/g, (__, d: string) => [...d].map((c) => sub[c]).join(''))
    .replace(/[{}]/g, ''));
