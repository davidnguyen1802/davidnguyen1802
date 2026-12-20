// Logos come from simple-icons. When a brand isn't there (simple-icons
// removes some on request), we draw a simple line icon instead.
import * as simpleIcons from 'simple-icons';

const key = (slug) => 'si' + slug.charAt(0).toUpperCase() + slug.slice(1);

// Filled logos that take priority over simple-icons, for brands whose
// current simple-icons logo isn't the one people recognise. 24x24.
// Docker: the classic whale with containers, from simple-icons 13.21.0 (CC0);
// newer releases carry Docker's 2025 simplified whale.
const FILLED = {
  docker: 'M13.983 11.078h2.119a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.119a.185.185 0 00-.185.185v1.888c0 .102.083.185.185.185m-2.954-5.43h2.118a.186.186 0 00.186-.186V3.574a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m0 2.716h2.118a.187.187 0 00.186-.186V6.29a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.887c0 .102.082.185.185.186m-2.93 0h2.12a.186.186 0 00.184-.186V6.29a.185.185 0 00-.185-.185H8.1a.185.185 0 00-.185.185v1.887c0 .102.083.185.185.186m-2.964 0h2.119a.186.186 0 00.185-.186V6.29a.185.185 0 00-.185-.185H5.136a.186.186 0 00-.186.185v1.887c0 .102.084.185.186.186m5.893 2.715h2.118a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.185.185 0 00.185-.185V9.006a.185.185 0 00-.184-.186h-2.12a.186.186 0 00-.186.186v1.887c0 .102.084.185.186.185m-2.92 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.082.185.185.185M23.763 9.89c-.065-.051-.672-.51-1.954-.51-.338.001-.676.03-1.01.087-.248-1.7-1.653-2.53-1.716-2.566l-.344-.199-.226.327c-.284.438-.49.922-.612 1.43-.23.97-.09 1.882.403 2.661-.595.332-1.55.413-1.744.42H.751a.751.751 0 00-.75.748 11.376 11.376 0 00.692 4.062c.545 1.428 1.355 2.48 2.41 3.124 1.18.723 3.1 1.137 5.275 1.137.983.003 1.963-.086 2.93-.266a12.248 12.248 0 003.823-1.389c.98-.567 1.86-1.288 2.61-2.136 1.252-1.418 1.998-2.997 2.553-4.4h.221c1.372 0 2.215-.549 2.68-1.009.309-.293.55-.65.707-1.046l.098-.288Z',
};

// 24x24 line drawings, stroked.
const LINE = {
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10.5V17M8 7.2v.1M12 17v-6.5M12 13.5a3 3 0 0 1 6 0V17"/>',
  amazons3: '<ellipse cx="12" cy="6" rx="8" ry="2.8"/><path d="M4 6l1.8 12.2c.3 1.6 2.9 2.8 6.2 2.8s5.9-1.2 6.2-2.8L20 6"/><path d="M8.5 12.5l6.5 2.5"/>',
  aws: '<path d="M7.5 14.5h9.2a3.3 3.3 0 0 0 .5-6.55A4.8 4.8 0 0 0 8 6.6a3.95 3.95 0 0 0-.5 7.9z"/><path d="M4 17.6c4.6 2.9 11.4 2.9 16 0"/><path d="M17.6 16.4l2.6 1.1-1.4 2.4"/>',
  azure: '<path d="M10 3.5h4.6L8.2 20.5H3.4z"/><path d="M13.2 9.6l7.4 10.9H9.3l5.2-3"/>',
  oracle: '<rect x="2.5" y="7" width="19" height="10" rx="5"/>',
  java: '<path d="M9 2.5c-1.3 1.5 1.3 2.5 0 4.2M12.6 2.5c-1.3 1.5 1.3 2.5 0 4.2"/><path d="M4.5 9.5h12v4.2a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M16.5 11h1.3a2.3 2.3 0 0 1 0 4.6h-1.8"/><path d="M3 21.2h15.5"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  code: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9.5 9l-3 3 3 3M14.5 9l3 3-3 3"/>',
};

/** True when simple-icons has the slug. */
export const hasLogo = (slug) => Boolean(FILLED[slug] || simpleIcons[key(slug)]);

/**
 * An icon drawn into a size x size box at (x, y), in `color`.
 * Returns an SVG fragment.
 */
export function icon(slug, x, y, size, color) {
  const s = size / 24;
  const path = FILLED[slug] ?? simpleIcons[key(slug)]?.path;
  if (path) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="${path}" fill="${color}"/></g>`;
  }
  const body = LINE[slug] ?? LINE.code;
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
}
