// Project cards. Each is a sheet from the portfolio's world, with the flock acting out what the project does.
// Wide cards have words left and art right; tall ones, for phones, have art over words.
import { alongLine, arrow, C, fill, neatline, seeded, shuffle, svg, text, widthOf, wordDots } from './kit.mjs';
import { during, Swarm } from './swarm.mjs';

const TAU = Math.PI * 2;
export const WIDE = { W: 1280, H: 460, art: { x0: 640, y0: 60, x1: 1200, y1: 400 } };
export const TALL = { W: 640, H: 600, art: { x0: 60, y0: 58, x1: 580, y1: 330 } };

function words(shape, { kicker, name, wide, tall, ink, quiet }) {
  const w = shape === WIDE;
  const x = w ? 68 : 46, size = w ? 104 : 70, lines = w ? wide : tall;
  let kx = x, k = '';
  kicker.forEach((s, i) => {
    if (i) { k += `<rect x="${kx + 10}" y="${(w ? 106 : 409) - 9}" width="6" height="6" fill="${quiet}"/>`; kx += 26; }
    k += text('uiBold', s, { x: kx, y: w ? 106 : 409, size: w ? 21 : 20, fill: quiet }); kx += widthOf('uiBold', s, w ? 21 : 20);
  });
  const y = w ? 226 : 475;
  return k + text('display', name, { x: x - 3, y, size, fill: ink })
    + lines.map((l, i) => text('ui', l, { x, y: y + (w ? 58 : 42) + i * (w ? 42 : 34), size: w ? 30 : 25, fill: ink, opacity: 0.88 })).join('');
}

const card = (shape, title, { ground, ink, body }) =>
  svg(shape.W, shape.H, title, `<rect width="${shape.W}" height="${shape.H}" fill="${ground}"/>${body}${neatline(shape.W, shape.H, ink)}${arrow(shape.W - 46, 46, ink)}`);

const center = (a) => ({ cx: (a.x0 + a.x1) / 2, cy: (a.y0 + a.y1) / 2, w: a.x1 - a.x0, h: a.y1 - a.y0 });

// ---- Golem: the flock plots whatever equation is written under it ----

// Survey contours behind the card, like the portfolio's map of projects.
function contours(W, H, peaks) {
  const g = 10, cols = Math.ceil(W / g), rows = Math.ceil(H / g), f = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const x = i * g, y = j * g; let v = 0.1 * Math.sin(x * 0.009) * Math.cos(y * 0.012);
    for (const [px, py, h, s] of peaks) v += h * Math.exp(-((x - px) ** 2 + (y - py) ** 2) / (2 * s * s));
    f.push(v);
  }
  let out = '';
  for (let li = 0, lv = 0.12; lv < 1.6; lv += 0.12, li++) {
    let d = '';
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = f[j * (cols + 1) + i], b = f[j * (cols + 1) + i + 1], c = f[(j + 1) * (cols + 1) + i + 1], e = f[(j + 1) * (cols + 1) + i];
      const id = (a > lv ? 8 : 0) + (b > lv ? 4 : 0) + (c > lv ? 2 : 0) + (e > lv ? 1 : 0); if (id === 0 || id === 15) continue;
      const x = i * g, y = j * g, k = (p, q) => ((lv - p) / (q - p)) * g;
      const T = [x + k(a, b), y], R = [x + g, y + k(b, c)], B = [x + k(e, c), y + g], L = [x, y + k(a, e)];
      const seg = (p, q) => { d += `M${p.map((v) => v.toFixed(1)).join(' ')}L${q.map((v) => v.toFixed(1)).join(' ')}`; };
      ({ 1: () => seg(L, B), 14: () => seg(L, B), 2: () => seg(B, R), 13: () => seg(B, R), 3: () => seg(L, R), 12: () => seg(L, R), 4: () => seg(T, R), 11: () => seg(T, R),
        5: () => { seg(L, T); seg(B, R); }, 6: () => seg(T, B), 9: () => seg(T, B), 7: () => seg(L, T), 8: () => seg(L, T), 10: () => { seg(L, B); seg(T, R); } })[id]();
    }
    out += `<path fill="none" stroke="${C.line}" stroke-opacity="${li % 5 === 4 ? 0.5 : 0.26}" stroke-width="${li % 5 === 4 ? 1.8 : 1.1}" d="${d}"/>`;
  }
  return out;
}

export function golem(shape, still = null) {
  const r = seeded(5), a = shape.art, { cx, cy, w } = center(a), n = 760, wide = shape === WIDE;
  const h = a.y1 - a.y0 - 50, oy = a.y0 + h / 2;
  const plot = (ux, uy) => (x, y) => [cx + x * ux, oy - y * uy];
  const curve = (fn, [x0, x1], p) => { const l = []; for (let i = 0; i <= 400; i++) { const x = x0 + ((x1 - x0) * i) / 400; l.push(p(x, fn(x))); } return l; };
  const sine = alongLine(curve((x) => 2 * Math.sin(x), [-6.6, 6.6], plot(w / 13.6, h / 5)), n, 7, r);
  // y^2 = x^3 - x + 1, traced up one branch and back down the other.
  const p2 = plot(h / 5.4, h / 5.4), ell = []; const root = -1.3247;
  for (let i = 0; i <= 300; i++) { const x = 1.75 - (1.75 - root) * Math.sin((i / 300) * (Math.PI / 2)); ell.push(p2(x, Math.sqrt(Math.max(0, x ** 3 - x + 1)))); }
  const elliptic = alongLine([...ell, ...ell.slice(0, -1).reverse().map(([x, y]) => [x, 2 * oy - y])], n, 7, r);
  const R = h * 0.4, disc = fill((x, y) => Math.hypot(x - cx, y - oy) <= R, [cx - R, oy - R, cx + R, oy + R], n, r);
  const damp = alongLine(curve((x) => Math.exp(-x / 4) * Math.cos(3 * x), [0, 12], (x, y) => [a.x0 + 14 + (x * (w - 28)) / 12, oy - y * h * 0.44]), n, 7, r);
  const s = new Swarm(sine, { seed: 3 }), marks = [0];
  const next = (pts) => { s.hold(2.6); const t = s.clock; s.fly(0.5, { x: cx, y: oy, w, h: h * 0.8 }, 0.25).form(pts, 2.1, 0.26); marks.push(t + 1.1); };
  next(elliptic); next(disc); next(damp); next(sine);
  const end = s.clock, eqs = ['y = sin(x) * 2', 'y^2 = x^3 - x + 1', 'x^2 + y^2 <= 16', 'y = e^(-x/4) * cos(3x)'];
  const label = (i) => text('mono', eqs[i], { x: cx, y: a.y1 + 2, size: wide ? 23 : 22, fill: C.ink, anchor: 'middle' });
  const caption = during(0, marks[1], end, label(0), still) + during(marks[1], marks[2], end, label(1), still) + during(marks[2], marks[3], end, label(2), still)
    + during(marks[3], marks[4], end, label(3), still) + during(marks[4], end + 1, end, label(0), still);
  const axes = `<g fill="none" stroke="${C.ink}" stroke-opacity=".5" stroke-width="1.5"><path d="M${a.x0} ${oy}H${a.x1}M${cx} ${a.y0}V${a.y0 + h}"/><path stroke-opacity=".8" d="${[-4, -3, -2, -1, 1, 2, 3, 4].map((k) => `M${cx + (k * w) / 9.2} ${oy - 5}v10`).join('')}"/></g>`;
  const peaks = wide ? [[1010, 210, 1.1, 150], [240, 420, 0.8, 120], [620, 40, 0.6, 90]] : [[330, 170, 1.1, 130], [70, 560, 0.7, 100], [600, 480, 0.6, 90]];
  return card(shape, 'Golem. Write equations, get beautiful graphs. JavaScript, on npm.', {
    ground: C.paper, ink: C.ink,
    body: contours(shape.W, shape.H, peaks) + axes + s.svg({ colors: [C.seal, C.ink, C.seal], size: 4.2, still }) + caption
      + words(shape, { kicker: ['JAVASCRIPT', 'NPM'], name: 'Golem', wide: ['Write equations.', 'Get beautiful graphs.'], tall: ['Write equations. Get beautiful graphs.'], ink: C.ink, quiet: C.seal }),
  });
}

// ---- rev: a pot breaks, then the recording runs backwards and it is whole again ----

export function rev(shape, still = null) {
  const r = seeded(9), a = shape.art, { cx, w } = center(a), wide = shape === WIDE, n = 900;
  const top = a.y0 - 6, floor = a.y1 - 62, ph = floor - top, S = ph / 100;
  // Half width of the pot at each height, from the lip (0) to the foot (100).
  const prof = [[0, 19], [5, 21], [9, 15], [20, 13], [30, 21], [42, 33], [54, 38], [66, 36], [80, 26], [92, 16], [96, 19], [100, 19]];
  const half = (v) => { let i = 1; while (prof[i][0] < v) i++; const [v0, h0] = prof[i - 1], [v1, h1] = prof[i], k = (v - v0) / (v1 - v0), e = k * k * (3 - 2 * k); return h0 + (h1 - h0) * e; };
  // Painted bands stay open, so it reads as a pot and not a blob.
  const band = (v, u) => (v > 34 && v < 37) || (v > 70 && v < 73) || (v > 37 && v < 70 && Math.abs(((u + 60) % 15) - 7.5) * 2.1 > 13.6 - Math.abs(v - 53.5) * 0.1 && Math.abs(v - 53.5) < 12);
  const pot = fill((x, y) => { const v = (y - top) / S, u = (x - cx) / S; return v >= 0 && v <= 100 && Math.abs(u) <= half(v) && !band(v, u); }, [cx - 45 * S, top, cx + 45 * S, floor], n, r);
  const s = new Swarm(pot, { seed: 21 });
  const hit = [cx + 24 * S, top + 40 * S];
  s.hold(2.6); const crash = s.clock, from = s.frames.length - 1;
  // Shards: dots near each other share most of their speed, then gravity and the floor take over.
  s.dots.forEach((d) => {
    const cell = Math.floor((d.x - cx) / (9 * S)) * 7.3 + Math.floor((d.y - top) / (11 * S)) * 3.1, dx = d.x - hit[0], dy = d.y - hit[1], q = 1 / (1 + Math.hypot(dx, dy) / 160);
    d.vx = Math.sin(cell * 12.9) * 150 + (dx / 60) * 80 * q - 60 + (s.r() - 0.5) * 60; d.vy = -90 + Math.cos(cell * 7.7) * 130 - q * 90 + (s.r() - 0.5) * 60; d.rest = floor - 1 - s.r() * s.r() * 16;
  });
  s.run(1.9, 0.1, (d) => {
    const dt = 1 / 60; d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
    if (d.y > d.rest) { d.y = d.rest; d.vy *= -0.28; d.vx *= 0.6; }
    if (d.x < a.x0 || d.x > a.x1) { d.vx *= -0.4; d.x = Math.min(a.x1, Math.max(a.x0, d.x)); }
  });
  const down = s.clock; s.hold(1.1); const back = s.clock;
  s.rewind(from, 2.3);
  const whole = s.clock; s.hold(1); const end = s.clock;
  // The timeline: runs to the crash, then is dragged back.
  const y = a.y1 - 18, x0 = a.x0 + 10, x1 = a.x1 - 10, xc = x0 + (x1 - x0) * 0.86;
  const keys = [[0, x0 + 40], [crash, xc], [down, xc], [back, xc], [whole, x0 + 40], [end, x0 + 40]];
  const at = (t) => { const i = keys.findIndex(([k]) => k >= t); if (i <= 0) return keys[0][1]; const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0 || 1); };
  const anim = (attr, off = 0) => still != null ? '' : `<animate attributeName="${attr}" dur="${end.toFixed(2)}s" repeatCount="indefinite" keyTimes="${keys.map(([t]) => (t / end).toFixed(4)).join(';')}" values="${keys.map(([, v]) => (v + off).toFixed(1)).join(';')}"/>`;
  const p = still != null ? at(still) : x0 + 40;
  let ticks = ''; for (let k = 0; k <= 40; k++) ticks += `M${(x0 + ((x1 - x0) * k) / 40).toFixed(1)} ${y}v${k % 5 ? 7 : 13}`;
  const line = `<path fill="none" stroke="${C.sheet}" stroke-opacity=".45" stroke-width="1.5" d="M${x0} ${y}H${x1}${ticks}"/>`
    + `<rect x="${x0}" y="${y - 2}" height="4" fill="${C.sun}" width="${(p - x0).toFixed(1)}">${anim('width', -x0)}</rect>`
    + `<g stroke="${C.seal}" stroke-width="4"><path d="M${xc - 8} ${y - 8}l16 16m0 -16l-16 16"/></g>`
    + `<circle cx="${p.toFixed(1)}" cy="${y}" r="9" fill="${C.sun}">${anim('cx')}</circle>`;
  const tag = (s1, c) => `<circle cx="${x0 + 6}" cy="${y + 34}" r="6" fill="${c}"/>` + text('uiBold', s1, { x: x0 + 22, y: y + 41, size: 19, fill: c });
  const tags = during(0, crash, end, tag('RECORDING', C.sun), still) + during(crash, back, end, tag('CRASHED', '#f0645a'), still) + during(back, whole, end, tag('REWINDING', C.sheet), still) + during(whole, end + 1, end, tag('RECORDING', C.sun), still);
  let stars = ''; for (let i = 0; i < (wide ? 120 : 70); i++) { const q = (0.8 + r() * 1.5).toFixed(1); stars += `<rect x="${(r() * shape.W).toFixed(0)}" y="${(r() * shape.H).toFixed(0)}" width="${q}" height="${q}" opacity="${(0.2 + r() * 0.5).toFixed(2)}"/>`; }
  return card(shape, 'rev. It records your program as it runs. When it crashes, step back in time. Rust.', {
    ground: C.night, ink: C.sheet,
    body: `<g fill="${C.sheet}">${stars}</g>` + s.svg({ colors: [C.dusk, C.sun, C.sheet], size: 4.2, still }) + line + tags
      + text('mono', '$ rev python main.py', { x: x1, y: y + 41, size: 19, fill: C.sheet, anchor: 'end', opacity: 0.8 })
      + words(shape, { kicker: ['RUST'], name: 'rev', wide: ['It records your program as it runs.', 'When it crashes, step back in time.'], tall: ['It records your program as it runs.', 'When it crashes, step back in time.'], ink: C.sheet, quiet: C.sun }),
  });
}

// ---- Urdu LLM: asked in Urdu, answered in English, and back ----

export function urdu(shape, still = null) {
  const r = seeded(13), a = shape.art, { cx, cy, w } = center(a), n = 850;
  const k = shape === WIDE ? 1.25 : 1, word = (f, s, h) => wordDots(f, s, { cx, cy: cy + 6, maxW: w - 20, maxH: h * k, n, r });
  const q = word('nastaliq', 'سوال', 190), seq = [word('displayBold', 'question', 150), word('nastaliq', 'جواب', 190), word('displayBold', 'answer', 130), q];
  const s = new Swarm(q, { seed: 5 });
  for (const p of seq) s.hold(2.4).fly(0.9, { x: cx, y: cy, w, h: 150 }).form(p, 2.2);
  return card(shape, 'Urdu LLM. A bilingual Urdu and English assistant, trained by our group on one 8 GB laptop GPU. Python, Qwen2.5.', {
    ground: C.dusk, ink: C.ink,
    body: `<circle cx="${cx}" cy="${cy + 4}" r="${128 * k}" fill="${C.sun}"/>` + s.svg({ color: C.bird, size: 4 * k, still })
      + words(shape, { kicker: ['PYTHON', 'QWEN2.5'], name: 'Urdu LLM', wide: ['A bilingual assistant, trained by', 'our group on one 8 GB laptop GPU.'], tall: ['A bilingual Urdu and English assistant,', 'trained by our group on one 8 GB laptop GPU.'], ink: C.ink, quiet: '#7a1a1e' }),
  });
}

// ---- GitHide: a secret, sealed while it travels, readable again on the other side ----

export function githide(shape, still = null) {
  const r = seeded(17), a = shape.art, { cx, cy, w } = center(a), n = 850, y0 = cy - 14, k = shape === WIDE ? 1.25 : 1;
  const env = () => wordDots('mono', '.env', { cx, cy: y0, maxW: 380 * k, maxH: 150 * k, n, r });
  const lock = fill((x, y) => {
    const u = (x - cx) / k, v = (y - y0) / k;
    const body = Math.abs(u) < 84 && v > -18 && v < 100, d = Math.hypot(u, v + 42), arch = (v < -42 ? d < 62 && d > 38 : Math.abs(u) < 62 && Math.abs(u) > 38 && v <= -18);
    const hole = Math.hypot(u, v - 30) < 17 || (Math.abs(u) < 8 && v > 30 && v < 68);
    return (body && !hole) || arch;
  }, [cx - 90 * k, y0 - 110 * k, cx + 90 * k, y0 + 105 * k], n, r);
  // Encrypted: the same dots, evenly scattered, saying nothing.
  const noise = () => shuffle(fill(() => true, [a.x0 + 20, y0 - 84 * k, a.x1 - 20, y0 + 84 * k], n, r), r);
  const first = env(), s = new Swarm(first, { seed: 8 });
  s.hold(2.4); const t1 = s.clock; s.form(noise(), 1.5, 0.25).form(lock, 2); s.hold(2.2); const t2 = s.clock; s.form(noise(), 1.5, 0.25).form(env(), 2); s.hold(2.2); const t3 = s.clock; s.fly(0.6, { x: cx, y: y0, w, h: 140 }).form(first, 1.8); const end = s.clock;
  const tag = (t) => text('uiBold', t, { x: cx, y: a.y1 + 6, size: 19, fill: C.sheet, anchor: 'middle', opacity: 0.85 });
  return card(shape, 'GitHide. Share .env files with your team, encrypted and self-hosted. Rust.', {
    ground: C.seal, ink: C.sheet,
    body: s.svg({ color: C.sheet, size: 4 * k, still })
      + during(0, t1 + 0.7, end, tag('ON YOUR MACHINE'), still) + during(t1 + 0.7, t2 + 1, end, tag('ON THE SERVER'), still) + during(t2 + 1, t3 + 0.6, end, tag("ON YOUR TEAMMATE'S MACHINE"), still) + during(t3 + 0.6, end + 1, end, tag('ON YOUR MACHINE'), still)
      + words(shape, { kicker: ['RUST'], name: 'GitHide', wide: ['Share .env files with your team,', 'encrypted and self-hosted.'], tall: ['Share .env files with your team,', 'encrypted and self-hosted.'], ink: C.sheet, quiet: C.sun }),
  });
}
