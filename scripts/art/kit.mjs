// Shared pieces for the profile art: palette, lettering, and shape sampling. No dependencies.
import { readFileSync } from 'node:fs';

const TYPE = JSON.parse(readFileSync(new URL('./type.json', import.meta.url), 'utf8'));

// The portfolio's own palette.
export const C = {
  paper: '#ede6d6', sheet: '#f6eee0', ink: '#221f1b', line: '#9a8a76', seal: '#c1272d',
  dusk: '#ef9f5c', sun: '#f7c77e', plum: '#3b2438', night: '#2b1a2a', cream: '#fbf3e4', bird: '#24182a',
};

// Seeded, so the same art comes out of every build.
export function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

const n1 = (v) => String(Math.round(v * 10) / 10);
const n3 = (v) => String(Math.round(v * 1000) / 1000);

// A line of static lettering, drawn as outlines. y is the baseline.
export function text(face, str, { x, y, size, fill, anchor = 'start', opacity, extra = '' }) {
  const t = TYPE.text[face]?.[str];
  if (!t) throw new Error(`No outline for ${face}: "${str}". Add it to strings.json and run outline.py.`);
  const k = size / 1000, dx = anchor === 'end' ? -t.w * k : anchor === 'middle' ? (-t.w * k) / 2 : 0;
  return `<path transform="translate(${n1(x + dx)} ${n1(y)}) scale(${n3(k)})" fill="${fill}"${opacity ? ` opacity="${opacity}"` : ''} d="${t.d}"${extra ? `>${extra}</path>` : '/>'}`;
}
export const widthOf = (face, str, size) => (TYPE.text[face][str].w * size) / 1000;

// Lettering that changes on every run (counts, dates) is set glyph by glyph instead.
export function liveText(face, str, { x, y, size, fill, anchor = 'start' }) {
  const g = TYPE.glyphs[face], k = size / 1000;
  const w = [...str].reduce((a, c) => a + (g[c]?.w ?? 250), 0) * k;
  let cx = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, out = '';
  for (const c of str) {
    if (!g[c]) throw new Error(`No glyph for "${c}" in ${face}`);
    if (g[c].d) out += `<path transform="translate(${n1(cx)} ${n1(y)}) scale(${n3(k)})" d="${g[c].d}"/>`;
    cx += g[c].w * k;
  }
  return { svg: `<g fill="${fill}">${out}</g>`, width: w };
}

// ---- Shapes as dots ----

// Turn an outline into closed polygons.
function flatten(d) {
  const polys = []; let cur = [], x = 0, y = 0;
  for (const [, cmd, args] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const a = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (cmd === 'Z') { if (cur.length) polys.push(cur); cur = []; continue; }
    if (cmd === 'M') { if (cur.length) polys.push(cur); cur = []; }
    if (cmd === 'H') for (const v of a) { x = v; cur.push([x, y]); }
    else if (cmd === 'V') for (const v of a) { y = v; cur.push([x, y]); }
    else {
      const step = cmd === 'Q' ? 4 : cmd === 'C' ? 6 : 2;
      for (let i = 0; i + step <= a.length; i += step) {
        const p = a.slice(i, i + step), [ex, ey] = p.slice(-2);
        if (step === 2) cur.push([ex, ey]);
        else for (let k = 1; k <= 8; k++) {
          const t = k / 8, u = 1 - t;
          cur.push(step === 4
            ? [u * u * x + 2 * u * t * p[0] + t * t * ex, u * u * y + 2 * u * t * p[1] + t * t * ey]
            : [u ** 3 * x + 3 * u * u * t * p[0] + 3 * u * t * t * p[2] + t ** 3 * ex, u ** 3 * y + 3 * u * u * t * p[1] + 3 * u * t * t * p[3] + t ** 3 * ey]);
        }
        x = ex; y = ey;
      }
    }
  }
  if (cur.length) polys.push(cur);
  return polys;
}

// Nonzero winding, because variable fonts draw letters from overlapping strokes. Points are asked for
// row by row, so the edges a row crosses are worked out once per row.
function insideOf(polys) {
  let rowY = null, row = [];
  return (x, y) => {
    if (y !== rowY) {
      rowY = y; row = [];
      for (const p of polys) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [x0, y0] = p[j], [x1, y1] = p[i];
        if (y0 <= y !== y1 <= y) row.push([x0 + ((y - y0) / (y1 - y0)) * (x1 - x0), y1 > y0 ? 1 : -1]);
      }
    }
    let w = 0; for (const [cx, dir] of row) if (x < cx) w += dir;
    return w !== 0;
  };
}

// Exactly n points spread evenly over a region, in random order.
export function fill(test, [x0, y0, x1, y1], n, r) {
  const lay = (gap) => {
    const pts = [];
    for (let y = y0 + gap / 2, row = 0; y < y1; y += gap * 0.87, row++) for (let x = x0 + (row % 2 ? gap : gap / 2); x < x1; x += gap) if (test(x, y)) pts.push([x, y]);
    return pts;
  };
  let lo = 1, hi = 60;
  for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (lay(mid).length >= n) lo = mid; else hi = mid; }
  const pts = shuffle(lay(lo), r).slice(0, n), j = lo * 0.16;
  while (pts.length < n) pts.push([...pts[Math.floor(r() * pts.length)]]);
  return pts.map(([x, y]) => [x + (r() - 0.5) * 2 * j, y + (r() - 0.5) * 2 * j]);
}

export function shuffle(a, r) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// A word as n dots, centered on (cx, cy) by its ink, no larger than maxW by maxH.
export function wordDots(face, str, { cx, cy, maxW, maxH, n, r }) {
  const t = TYPE.text[face][str], test = insideOf(flatten(t.d)), [bx0, by0, bx1, by1] = t.b;
  const k = Math.min(maxW / (bx1 - bx0), maxH / (by1 - by0));
  return fill(test, t.b, n, r).map(([x, y]) => [cx + (x - (bx0 + bx1) / 2) * k, cy + (y - (by0 + by1) / 2) * k]);
}

// n points spread evenly along a line of points, with a soft spread either side.
export function alongLine(line, n, spread, r) {
  const L = [0]; for (let i = 1; i < line.length; i++) L.push(L[i - 1] + (line[i].jump ? 0 : Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])));
  const pts = []; let i = 1;
  for (let k = 0; k < n; k++) {
    const s = ((k + 0.5) / n) * L[L.length - 1]; while (L[i] < s) i++;
    const f = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), g = (r() + r() + r() - 1.5) * spread, h = (r() + r() + r() - 1.5) * spread;
    pts.push([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * f + g, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * f + h]);
  }
  return shuffle(pts, r);
}

// The double rule round an old map.
export const neatline = (w, h, color) =>
  `<g fill="none" stroke="${color}"><path stroke-width="2.5" d="M14 14H${w - 14}V${h - 14}H14z"/><path d="M21.5 21.5H${w - 21.5}V${h - 21.5}H21.5z"/></g>`;

// The arrow that says a card opens something.
export const arrow = (x, y, color) => `<path fill="none" stroke="${color}" stroke-width="3.5" d="M${x - 26} ${y + 26}L${x} ${y}M${x - 22} ${y}H${x}V${y + 22}"/>`;

// The red seal: Muhammad, Ali and Imran stacked in Kufic, as on the site.
export function seal(x, y, s) {
  const row = (w, size, cy) => {
    const b = TYPE.text.kufi[w].b, k = size / 1000;
    return `<path transform="translate(${n1(50 - ((b[0] + b[2]) / 2) * k)} ${cy}) scale(${n3(k)})" d="${TYPE.text.kufi[w].d}"/>`;
  };
  return `<g transform="translate(${x} ${y}) scale(${n3(s / 100)})"><rect width="100" height="100" rx="3" fill="${C.seal}"/><rect x="6" y="6" width="88" height="88" fill="none" stroke="${C.sheet}" stroke-opacity=".85" stroke-width="1.8"/><g fill="${C.sheet}">${row('محمد', 27, 34)}${row('علی', 40, 62)}${row('عمران', 27, 82)}</g></g>`;
}

export const svg = (w, h, title, body, rx = 10) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}"><title>${title}</title><clipPath id="r"><rect width="${w}" height="${h}" rx="${rx}"/></clipPath><g clip-path="url(#r)">${body}</g></svg>\n`;
