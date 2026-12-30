// The banner: evening over the Margallas, with the flock spelling hello, as on the portfolio's home.
import { C, seal, seeded, svg, text, wordDots } from './kit.mjs';
import { Swarm } from './swarm.mjs';

// The same ridges as the site: three sine waves per ridge, seen at five depths, mist between them.
function hills(W, H, still, phase = 0) {
  const vy = H * 0.5, base = H * 0.44, amp = H * 0.34, F = 1.8, pad = 70;
  const layers = [0, 1, 2, 3, 4].map((i) => ({ rel: [4.35, 3.55, 2.75, 1.95, 1.3][i], ph: i * 1.9 + 0.3 + phase, f: (0.0038 + i * 0.0011) * (900 / Math.max(W, 800)) }));
  const ridge = (l, x) => 0.55 * Math.sin(x * l.f + l.ph) + 0.3 * Math.sin(x * l.f * 2.3 + l.ph * 1.7) + 0.15 * Math.sin(x * l.f * 6.1 + l.ph * 0.3);
  let out = '';
  layers.forEach((l, i) => {
    if (i === 2) out += `<circle cx="${W * 0.74}" cy="${H * 0.45}" r="${Math.min(W, H) * 0.115}" fill="${C.sun}"/>`;
    const s = F / l.rel, alpha = Math.min(0.95, Math.max(0.22, 1.05 - l.rel * 0.17));
    let d = `M${-pad} ${H + 10}`;
    for (let x = -pad; x <= W + pad; x += 8) d += `L${x} ${Math.min(H + 10, vy + (base - amp * ridge(l, W / 2 + (x - W / 2) / s)) * s).toFixed(1)}`;
    const move = Math.round(10 + s * 26);
    out += `<path fill="${C.plum}" fill-opacity="${alpha.toFixed(2)}" d="${d}L${W + pad} ${H + 10}z">${still != null ? '' : `<animateTransform attributeName="transform" type="translate" dur="${38 + i * 5}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" values="0 0;${i % 2 ? move : -move} 0;0 0"/>`}</path>`
      + `<rect width="${W}" height="${H}" fill="${C.dusk}" fill-opacity="${i === 4 ? 0 : 0.2}"/>`;
  });
  // A little more evening at the foot of the hills, so the name always reads.
  return `<linearGradient id="foot" x1="0" y1="0" x2="0" y2="1"><stop offset=".58" stop-color="${C.plum}" stop-opacity="0"/><stop offset=".95" stop-color="${C.plum}" stop-opacity=".62"/></linearGradient>`
    + `<rect width="${W}" height="${H}" fill="${C.dusk}"/>${out}<rect width="${W}" height="${H}" fill="url(#foot)"/>`;
}

export function banner({ narrow = false, still = null } = {}) {
  const [W, H] = narrow ? [760, 700] : [1280, 600], r = seeded(11), n = narrow ? 900 : 1150;
  const box = narrow ? { cx: 330, cy: 200, maxW: 520, maxH: 190 } : { cx: 520, cy: 178, maxW: 640, maxH: 205 };
  const word = (face, str, more = {}) => wordDots(face, str, { ...box, ...more, n, r });
  const hello = word('displayBold', 'Hello'), salam = word('nastaliq', 'سلام'), ali = word('amiri', 'علی');
  const sky = { x: box.cx + 40, y: box.cy + 10, w: narrow ? 420 : 720, h: 170 };
  const flock = new Swarm(hello, { seed: 7 })
    .hold(3.6).fly(2, sky).form(salam)
    .hold(3).fly(2, sky).form(ali)
    .hold(3).fly(2.6, sky).form(hello);
  const words = narrow
    ? text('displayItalic', 'Muhammad Ali Imran', { x: 48, y: 560, size: 84, fill: C.cream })
      + text('ui', 'Currently arguing with a compiler', { x: 50, y: 612, size: 29, fill: C.cream })
      + text('ui', 'and a theologian, simultaneously.', { x: 50, y: 650, size: 29, fill: C.cream })
    : text('displayItalic', 'Muhammad Ali Imran', { x: 60, y: 508, size: 104, fill: C.cream })
      + text('ui', 'Currently arguing with a compiler and a theologian, simultaneously.', { x: 64, y: 556, size: 27, fill: C.cream });
  const s = narrow ? 104 : 112;
  return svg(W, H, 'Muhammad Ali Imran. Currently arguing with a compiler and a theologian, simultaneously.',
    hills(W, H, still, narrow ? 0.4 : 0) + flock.svg({ color: C.bird, size: narrow ? 3.7 : 3.9, still }) + words + seal(W - s - 40, 40, s));
}
