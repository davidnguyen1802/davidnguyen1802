// Logos come from simple-icons. When a brand isn't there (simple-icons
// removes some on request), we draw a simple line icon instead.
import * as simpleIcons from 'simple-icons';

const key = (slug) => 'si' + slug.charAt(0).toUpperCase() + slug.slice(1);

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
export const hasLogo = (slug) => Boolean(simpleIcons[key(slug)]);

/**
 * An icon drawn into a size x size box at (x, y), in `color`.
 * Returns an SVG fragment.
 */
export function icon(slug, x, y, size, color) {
  const s = size / 24;
  const si = simpleIcons[key(slug)];
  if (si) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="${si.path}" fill="${color}"/></g>`;
  }
  const body = LINE[slug] ?? LINE.code;
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
}
