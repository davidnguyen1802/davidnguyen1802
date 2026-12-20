// Shared SVG building blocks: escaping, the card shell, CSS keyframe
// animation, and the embedded (subset) JetBrains Mono font.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const FONT_DIR = new URL('../../node_modules/@fontsource/jetbrains-mono/files/', import.meta.url);
const fontCache = {};
function fontFile(weight) {
  fontCache[weight] ??= readFileSync(
    fileURLToPath(new URL(`jetbrains-mono-latin-${weight}-normal.woff2`, FONT_DIR)),
  );
  return fontCache[weight];
}

export const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const r = (n) => Math.round(n * 10) / 10;

/** JetBrains Mono advance width is 600/1000 em. */
export const charW = (size) => size * 0.6;

/** Deterministic PRNG so cards only change when the data changes. */
export function rng(seedText) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Every animated element goes: hidden -> (overshoot) -> finished, holds,
// fades out at `clear`, and rebuilds when the loop restarts. The element's
// own (non-animated) style is always the finished state, so with
// prefers-reduced-motion (animation: none) the card is simply complete.
const STATES = {
  pop: {
    from: 'opacity:0;transform:scale(.25)',
    over: 'opacity:1;transform:scale(1.18)',
    to: 'opacity:1;transform:scale(1)',
    out: 'opacity:0;transform:scale(1)',
  },
  fade: {
    from: 'opacity:0;transform:translateX(-12px)',
    to: 'opacity:1;transform:translateX(0)',
    out: 'opacity:0;transform:translateX(0)',
  },
  rise: {
    from: 'opacity:0;transform:translateY(10px)',
    to: 'opacity:1;transform:translateY(0)',
    out: 'opacity:0;transform:translateY(0)',
  },
  drop: {
    from: 'opacity:0;transform:translateY(-90px)',
    over: 'opacity:1;transform:translateY(3px)',
    to: 'opacity:1;transform:translateY(0)',
    out: 'opacity:0;transform:translateY(0)',
  },
  flip: {
    from: 'opacity:0;transform:scaleX(0)',
    over: 'opacity:1;transform:scaleX(1.08)',
    to: 'opacity:1;transform:scaleX(1)',
    out: 'opacity:0;transform:scaleX(1)',
  },
  grow: {
    from: 'opacity:0;transform:scaleX(0)',
    to: 'opacity:1;transform:scaleX(1)',
    out: 'opacity:0;transform:scaleX(1)',
  },
  draw: {
    from: 'opacity:1;stroke-dashoffset:1;animation-timing-function:linear',
    to: 'opacity:1;stroke-dashoffset:0',
    out: 'opacity:0;stroke-dashoffset:0',
  },
  show: { from: 'opacity:0', to: 'opacity:1', out: 'opacity:0' },
};

export class Card {
  /**
   * @param {object} o
   * @param {string} o.id      file name stem
   * @param {number} o.w
   * @param {number} o.h
   * @param {object} o.theme
   * @param {string} o.label   accessible title
   * @param {number} [o.T]     loop length in seconds (10-14)
   * @param {boolean} [o.sample] draw the "Sample data" badge
   */
  constructor({ id, w, h, theme, label, T = 12, sample = false }) {
    Object.assign(this, { id, w, h, theme, label, T, sample });
    this.clear = T - 1.3; // start of the clear phase
    this.clearDur = 0.5;
    this.parts = [];
    this.defs = [];
    this.css = [];
    this.keyframes = new Map(); // name -> css
    this.classes = new Map(); // keyframe name -> class
    this.chars = { 400: new Set(), 700: new Set() };
  }

  add(...s) {
    this.parts.push(...s);
    return this;
  }

  pct(t) {
    return `${+((Math.min(Math.max(t, 0), this.T) / this.T) * 100).toFixed(2)}%`;
  }

  /** Returns attributes that run animation `type` starting `at` seconds in. */
  anim(type, at, dur = 0.45, origin) {
    const q = (x) => Math.round(x * 50); // 20 ms steps
    at = Math.max(0, Math.min(at, this.clear - dur - 0.05));
    const name = `${type}${q(at)}_${q(dur)}`;
    if (!this.keyframes.has(name)) {
      const s = STATES[type];
      const a = q(at) / 50;
      const d = q(dur) / 50;
      const frames = [`0%,${this.pct(a)}{${s.from}}`];
      if (s.over) frames.push(`${this.pct(a + d * 0.65)}{${s.over}}`);
      frames.push(`${this.pct(a + d)},${this.pct(this.clear)}{${s.to}}`);
      frames.push(`${this.pct(this.clear + this.clearDur)}{${s.out}}`);
      frames.push(`100%{${s.from.replace(/;animation-timing-function:linear/, '')}}`);
      this.keyframes.set(name, `@keyframes ${name}{${frames.join('')}}`);
      this.classes.set(name, `k${this.classes.size.toString(36)}`);
    }
    const cls = this.classes.get(name);
    return ` class="a ${cls}"${origin ? ` style="transform-origin:${origin}"` : ''}`;
  }

  /** Custom keyframes (already a full @keyframes rule), applied by class. */
  rawAnim(name, css) {
    if (!this.keyframes.has(name)) {
      this.keyframes.set(name, css);
      this.classes.set(name, `k${this.classes.size.toString(36)}`);
    }
    return ` class="a ${this.classes.get(name)}"`;
  }

  useChars(str, weight = 400) {
    for (const ch of String(str)) this.chars[weight].add(ch);
  }

  /** <text> with font bookkeeping. */
  text(x, y, str, o = {}) {
    const { size = 16, weight = 400, fill = this.theme.text, anchor, attrs = '', ls } = o;
    this.useChars(str, weight);
    return `<text x="${r(x)}" y="${r(y)}" font-size="${size}"${weight === 700 ? ' font-weight="700"' : ''}${
      ls ? ` letter-spacing="${ls}"` : ''
    } fill="${fill}"${anchor ? ` text-anchor="${anchor}"` : ''}${attrs}>${esc(str)}</text>`;
  }

  /** <text> made of differently styled runs: [[str, {fill, weight}], ...]. */
  spans(x, y, runs, o = {}) {
    const { size = 16, anchor, attrs = '' } = o;
    const inner = runs
      .map(([str, s = {}]) => {
        const weight = s.weight ?? 400;
        this.useChars(str, weight);
        return `<tspan fill="${s.fill ?? this.theme.text}"${weight === 700 ? ' font-weight="700"' : ''}>${esc(str)}</tspan>`;
      })
      .join('');
    return `<text x="${r(x)}" y="${r(y)}" font-size="${size}" xml:space="preserve"${anchor ? ` text-anchor="${anchor}"` : ''}${attrs}>${inner}</text>`;
  }

  /** The little window bar every card starts with: three squares and a path. */
  bar(title, at = 0) {
    const { sq, sub } = this.theme;
    const out = [];
    [2, 3, 4].forEach((lv, i) =>
      out.push(`<rect x="${32 + i * 16}" y="26" width="11" height="11" rx="2.5" fill="${sq[lv]}"${this.anim('pop', at + i * 0.08, 0.35)}/>`),
    );
    out.push(this.text(90, 36, title, { size: 15, fill: sub, attrs: this.anim('fade', at + 0.2, 0.4) }));
    if (this.sample) out.push(this.sampleBadge());
    return out.join('');
  }

  sampleBadge() {
    const { sub, border } = this.theme;
    const label = 'Sample data';
    const w = charW(12) * label.length + 20;
    const x = this.w - 32 - w;
    return `<g><rect x="${r(x)}" y="18" width="${r(w)}" height="26" rx="6" fill="none" stroke="${border}" stroke-width="1.5" stroke-dasharray="4 3"/>${this.text(
      x + w / 2,
      35.5,
      label,
      { size: 12, fill: sub, anchor: 'middle' },
    )}</g>`;
  }

  async render() {
    const { bg, border } = this.theme;
    const fontCss = [];
    for (const weight of [400, 700]) {
      const chars = [...this.chars[weight]].join('');
      if (!chars) continue;
      const woff2 = await subsetFont(fontFile(weight), chars, { targetFormat: 'woff2' });
      fontCss.push(
        `@font-face{font-family:'JBM';font-weight:${weight};src:url(data:font/woff2;base64,${woff2.toString('base64')}) format('woff2')}`,
      );
    }
    const animCss = [...this.classes].map(([name, cls]) => `.${cls}{animation-name:${name}}`);
    const style = [
      ...fontCss,
      `text{font-family:'JBM',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre}`,
      `.a{animation-duration:${this.T}s;animation-iteration-count:infinite;animation-timing-function:cubic-bezier(.2,.75,.3,1);transform-box:fill-box;transform-origin:center}`,
      ...this.css,
      ...this.keyframes.values(),
      ...animCss,
      `@media (prefers-reduced-motion:reduce){.a{animation:none!important}}`,
    ].join('\n');
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-labelledby="title">`,
      `<title id="title">${esc(this.label)}</title>`,
      `<style>\n${style}\n</style>`,
      this.defs.length ? `<defs>${this.defs.join('')}</defs>` : '',
      `<rect x="1" y="1" width="${this.w - 2}" height="${this.h - 2}" rx="16" fill="${bg}" stroke="${border}" stroke-width="2"/>`,
      ...this.parts,
      `</svg>`,
      '',
    ].join('\n');
  }
}
