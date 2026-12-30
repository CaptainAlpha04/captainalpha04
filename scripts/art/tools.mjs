// The tools I use, set out like specimens on one sheet. Icons are from Simple Icons (CC0), in ink.
import { readFileSync } from 'node:fs';
import { C, neatline, svg, text } from './kit.mjs';

const ICONS = JSON.parse(readFileSync(new URL('./icons.json', import.meta.url), 'utf8'));

export function tools({ narrow = false } = {}) {
  const names = Object.keys(ICONS), cols = narrow ? 4 : 8, W = narrow ? 640 : 1280, H = narrow ? 600 : 330, mx = narrow ? 34 : 56, my = narrow ? 44 : 42;
  const cw = (W - mx * 2) / cols, ch = (H - my * 2) / (names.length / cols), s = narrow ? 52 : 54, size = narrow ? 21 : 22;
  const cells = names.map((n, i) => {
    const cx = mx + cw * ((i % cols) + 0.5), y = my + ch * Math.floor(i / cols) + (ch - s - 40) / 2;
    return `<path transform="translate(${(cx - s / 2).toFixed(1)} ${y.toFixed(1)}) scale(${(s / 24).toFixed(3)})" fill="${C.ink}" d="${ICONS[n]}"/>` + text('ui', n, { x: cx, y: y + s + 32, size, fill: C.ink, anchor: 'middle' });
  });
  return svg(W, H, names.join(', '), `<rect width="${W}" height="${H}" fill="${C.paper}"/>${cells.join('')}${neatline(W, H, C.ink)}`);
}
