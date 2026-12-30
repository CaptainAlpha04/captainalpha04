// The year's commits, buried along seven dunes (one per weekday), and the worm that eats them.
//
// The worm is made of the same dots as the flock. It swims each dune in turn, in and out of the sand,
// and a commit disappears when its head gets there. Everything is laid out from real contribution data,
// so the picture is drawn again every day.
import { C, liveText, neatline, seeded, svg, text } from './kit.mjs';

const SAND = ['#f4dcae', '#f2d29e', '#efc68e', '#ebb87d', '#e6a96c', '#e0995c', '#d8884e'];
// Commits by level: darker and larger with a busier day.
const GEM = [null, ['#b9744d', 5], ['#a85a3f', 6.5], ['#7a3345', 8], [C.plum, 9.5]];

// Days as { week, day, level }, oldest week first. Weeks start on Sunday, as on GitHub.
export function layout(days) {
  const t = (d) => Date.parse(`${d}T00:00:00Z`) / 864e5, first = t(days[0].date), lead = new Date(first * 864e5).getUTCDay();
  return days.map((d) => { const i = t(d.date) - first + lead; return { week: Math.floor(i / 7), day: i % 7, level: d.level }; });
}

export function worm({ days, total, narrow = false, still = null }) {
  const r = seeded(31), [W, H] = narrow ? [640, 660] : [1280, 584];
  let cells = layout(days); const last = Math.max(...cells.map((c) => c.week)), show = narrow ? 26 : last + 1;
  cells = cells.filter((c) => c.week > last - show).map((c) => ({ ...c, week: c.week - (last - show) - 1 }));
  const mx = narrow ? 46 : 62, pitch = (W - mx * 2) / (show - 1), top = narrow ? 236 : 216, gap = narrow ? 58 : 50;
  const crest = (k, x) => {
    // Dunes lean with the wind: a slow rise, a sharp crest, then a quick drop.
    const u = x / 310 + k * 0.63, f = u - Math.floor(u), lean = f < 0.68 ? f / 0.68 : (1 - f) / 0.32;
    return top + k * gap - 20 * Math.pow(lean, 1.7) + 10 + 5 * Math.sin(x * 0.007 + k * 2.1);
  };

  // ---- The route: one swim per dune, left to right, then right to left ----
  const SEG = 32, STEP = 17, R = 25, LEN = SEG * STEP, WAVE = 330, SPEED = narrow ? 185 : 250, edge = 90;
  const swims = [0, 1, 2, 3, 4, 5, 6].map((k) => {
    const ltr = k % 2 === 0, pts = [], from = -edge, to = W + edge;
    for (let i = 0; i <= 300; i++) {
      const x = from + ((to - from) * i) / 300, ph = (x / WAVE) * Math.PI * 2 + k * 1.7;
      pts.push([x, crest(k, x) + 6 - 50 * Math.sin(ph)]);
    }
    if (!ltr) pts.reverse();
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const at = (s) => { s = Math.min(L.at(-1), Math.max(0, s)); let i = L.findIndex((v) => v >= s); i = Math.max(1, i); const f = (s - L[i - 1]) / (L[i] - L[i - 1]); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f, Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) * 57.2958]; };
    const reach = (x) => { const i = pts.findIndex((p) => (ltr ? p[0] >= x : p[0] <= x)); return L[Math.max(0, i)]; };
    return { k, ltr, pts, len: L.at(-1), at, reach };
  });
  let clock = 1.2; for (const s of swims) { s.t0 = clock; clock += s.len / SPEED - 0.2; }
  const eaten = clock + LEN / SPEED, END = eaten + 2.4, pct = (t) => Math.min(1, Math.max(0, t / END)).toFixed(4);

  // ---- The body: rings of dots, tapering to the tail, with a gold band now and then ----
  const ring = (rad, n) => { let d = ''; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, q = Math.sqrt(r()) * rad; d += `M${(Math.cos(a) * q * 0.55).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}h0`; } return d; };
  const rim = (rad) => `M0 ${(-rad).toFixed(1)}h0M5 ${(-rad).toFixed(1)}h0M0 ${rad.toFixed(1)}h0M5 ${rad.toFixed(1)}h0M-5 ${(-rad).toFixed(1)}h0M-5 ${rad.toFixed(1)}h0`;
  let defs = '';
  for (let j = 1; j < SEG; j++) {
    const f = j / (SEG - 1), rad = R * (f < 0.12 ? 0.86 + f * 1.2 : 1 - Math.pow((f - 0.12) / 0.88, 2.2) * 0.86), band = j % 5 === 3;
    // Every segment carries a short fin on its back, so the outline is feathered and not a plain tube.
    const fin = f < 0.85 && j % 2 ? `<path stroke="${C.seal}" stroke-width="3.4" d="M-1 ${(-rad - 3).toFixed(1)}h0M-5 ${(-rad - 8).toFixed(1)}h0M-10 ${(-rad - 13).toFixed(1)}h0M-17 ${(-rad - 16).toFixed(1)}h0"/>` : '';
    defs += `<g id="b${j}"><path stroke="${band ? C.sun : C.bird}" stroke-width="3.6" d="${ring(rad, Math.round(8 + rad * 1.95))}"/><path stroke="${band ? C.seal : C.bird}" stroke-width="3.2" d="${rim(rad)}"/>${fin}</g>`;
  }
  // The head is its own animal: a blunt snout, one bright eye, long whiskers and a red crest.
  const headDots = (() => { let d = ''; for (let y = -16, o = 0; y <= 16; y += 2.5, o = 1.4 - o) for (let x = -12 + o; x <= 26; x += 2.8) { const u = x < 4 ? 1 : (x - 4) / 23, half = 17 * Math.sqrt(Math.max(0, 1 - u * u * (x < 4 ? 0 : 1))); if (Math.abs(y) <= half) d += `M${(x + (r() - 0.5) * 1.1).toFixed(1)} ${(y + (r() - 0.5) * 1.1).toFixed(1)}h0`; } return d; })();
  const upper = headDots.split('M').filter(Boolean).map((p) => p.split(' ')), split = (test) => upper.filter(([x, y]) => test(Number(x), parseFloat(y))).map((p) => `M${p.join(' ')}`).join('');
  const jaw = split((x, y) => x > 2 && y > 3), skull = split((x, y) => !(x > 2 && y > 3));
  const chomp = still != null ? '<g transform="rotate(16 2 4)">' : '<g><animateTransform attributeName="transform" type="rotate" dur=".55s" repeatCount="indefinite" values="2 2 4;24 2 4;2 2 4"/>';
  defs += `<g id="b0" transform="scale(${(R / 17).toFixed(2)})"><path stroke="${C.seal}" stroke-width="3" d="M-4 -19h0M-8 -23h0M-13 -26h0M2 -19h0M-2 -24h0M-6 -29h0M-12 -32h0M7 -18h0M4 -23h0"/>`
    + `${chomp}<path stroke="${C.bird}" stroke-width="2.6" d="${jaw}"/></g><path stroke="${C.bird}" stroke-width="2.6" d="${skull}"/>`
    + `<g fill="none" stroke="${C.bird}" stroke-width="1.8"><path d="M20 -4C32 -14 30 -30 14 -40"/><path d="M22 0C38 -4 44 -18 36 -32"/></g>`
    + `<circle cx="8" cy="-7" r="5.6" fill="${C.sun}"/><circle cx="9.6" cy="-7" r="2.5" fill="${C.bird}"/></g>`;

  const body = (s) => {
    let out = '';
    for (let j = SEG - 1; j >= 0; j--) {
      const t0 = s.t0 + (j * STEP) / SPEED, t1 = t0 + s.len / SPEED, use = `<use href="#b${j}"${s.ltr ? '' : ' transform="scale(1 -1)"'}/>`;
      if (still != null) {
        if (still <= t0 || still >= t1) continue;
        const [x, y, a] = s.at((still - t0) * SPEED); out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})">${use}</g>`;
      } else out += `<g>${use}<animateMotion dur="${END.toFixed(2)}s" repeatCount="indefinite" rotate="auto" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;${pct(t0)};${pct(t1)};1"><mpath href="#p${s.k}"/></animateMotion></g>`;
    }
    return `<g stroke-linecap="round" fill="none">${out}</g>`;
  };

  // ---- The dunes, back to front, each with its own days buried along the crest ----
  let scene = '';
  for (const s of swims) {
    const { k } = s; let d = `M0 ${H}`; for (let x = 0; x <= W; x += 10) d += `L${x} ${crest(k, x).toFixed(1)}`;
    let specks = ''; for (let i = 0; i < W / 22; i++) { const x = r() * W; specks += `M${x.toFixed(0)} ${(crest(k, x) + 6 + r() * r() * (k === 6 ? 60 : 30)).toFixed(0)}h0`; }
    const row = cells.filter((c) => c.day === k), quiet = row.filter((c) => !c.level).map((c) => { const x = mx + c.week * pitch; return `M${x.toFixed(1)} ${(crest(k, x) + 9).toFixed(1)}h0`; }).join('');
    const gems = row.filter((c) => c.level).map((c) => {
      const x = mx + c.week * pitch, y = crest(k, x) + 9, [fill, q] = GEM[c.level], t = s.t0 + s.reach(x) / SPEED;
      if (still != null && still > t && still < eaten) return '';
      const eat = still != null ? '' : `<animate attributeName="opacity" dur="${END.toFixed(2)}s" repeatCount="indefinite" keyTimes="0;${pct(t)};${pct(t + 0.12)};${pct(eaten + 0.4)};1" values="1;1;0;0;1"/>`;
      return `<path fill="${fill}" d="M${x.toFixed(1)} ${(y - q).toFixed(1)}l${q * 0.8} ${q}l${-q * 0.8} ${q}l${-q * 0.8} ${-q}z"${eat ? `>${eat}</path>` : '/>'}`;
    }).join('');
    // Sand thrown up where the worm breaks the surface.
    let spray = '';
    if (still == null) for (let i = 1; i < s.pts.length; i++) {
      const [x0, y0] = s.pts[i - 1], [x1, y1] = s.pts[i], a = y0 - crest(k, x0), b = y1 - crest(k, x1);
      if (Math.sign(a) === Math.sign(b) || x1 < 10 || x1 > W - 10) continue;
      const t = s.t0 + s.reach(x1) / SPEED;
      let p = ''; for (let q = 0; q < 14; q++) { const an = -Math.PI * (0.12 + r() * 0.76), l = 10 + r() * 26; p += `M${(Math.cos(an) * l).toFixed(0)} ${(Math.sin(an) * l).toFixed(0)}h0`; }
      spray += `<g transform="translate(${x1.toFixed(0)} ${crest(k, x1).toFixed(0)})" opacity="0"><animate attributeName="opacity" dur="${END.toFixed(2)}s" repeatCount="indefinite" keyTimes="0;${pct(t - 0.1)};${pct(t + 0.08)};${pct(t + 0.75)};1" values="0;0;1;0;0"/><path stroke="${SAND[Math.max(0, k - 2)]}" stroke-width="3.4" d="${p}"><animateTransform attributeName="transform" type="scale" dur="${END.toFixed(2)}s" repeatCount="indefinite" keyTimes="0;${pct(t - 0.1)};${pct(t + 0.75)};1" values=".2;.2;1.25;1.25"/></path></g>`;
    }
    let slip = '';
    for (let q = Math.floor(k * 0.63) - 1; ; q++) {
      const cx = (q + 0.68 - k * 0.63) * 310, ex = cx + 99; if (cx > W) break; if (ex < 0) continue;
      slip += `M${cx.toFixed(0)} ${crest(k, cx).toFixed(1)}`; for (let x = cx + 11; x <= ex + 1; x += 11) slip += `L${x.toFixed(0)} ${crest(k, x).toFixed(1)}`;
      slip += `Q${(cx + 44).toFixed(0)} ${(crest(k, ex) + 4).toFixed(1)} ${(cx - 26).toFixed(0)} ${(crest(k, cx) + gap * 0.92).toFixed(1)}Q${(cx + 6).toFixed(0)} ${(crest(k, cx) + gap * 0.4).toFixed(1)} ${cx.toFixed(0)} ${crest(k, cx).toFixed(1)}z`;
    }
    scene += body(s) + `<path fill="${SAND[k]}" d="${d}L${W} ${H}z"/><path fill="#a5583f" fill-opacity=".16" d="${slip}"/>`
      + `<g fill="none" stroke-linecap="round"><path stroke="#8a4f34" stroke-opacity=".3" stroke-width="2" d="${specks}"/><path stroke="#8a4f34" stroke-opacity=".45" stroke-width="3" d="${quiet}"/>${spray}</g>${gems}`;
  }
  const paths = still != null ? '' : swims.map((s) => `<path id="p${s.k}" d="M${s.pts.map(([x, y]) => `${x.toFixed(0)} ${y.toFixed(1)}`).filter((_, i) => i % 3 === 0 || i === 300).join('L')}"/>`).join('');
  const count = total.toLocaleString('en-US'), size = narrow ? 66 : 76, n = liveText('display', count, { x: narrow ? 44 : 60, y: narrow ? 96 : 104, size, fill: C.seal });
  const words = narrow ? text('displayItalic', 'contributions in the last year', { x: 46, y: 144, size: 31, fill: C.ink }) : text('displayItalic', 'contributions in the last year', { x: 60 + n.width + 16, y: 104, size: 40, fill: C.ink });
  return svg(W, H, `${count} contributions in the last year, with a giant worm swimming through the dunes and eating them`,
    `<defs>${paths}${defs}</defs><rect width="${W}" height="${H}" fill="#f8ead0"/><circle cx="${W * (narrow ? 0.8 : 0.79)}" cy="${narrow ? 160 : 142}" r="${narrow ? 56 : 66}" fill="${C.sun}"/>${n.svg}${words}${scene}${neatline(W, H, C.ink)}`);
}
