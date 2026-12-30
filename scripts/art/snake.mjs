// The contribution calendar, and a snake that glides through it eating the year's commits.
//
// The route is worked out from the real squares: cell to cell, never through its own body. The body is
// one long line shown through a moving window (a stroke dash), so it bends round corners like a ribbon.
// Laying shorter and wider windows on top of each other gives the taper and the overlapping plates.
import { C, liveText, neatline, svg, text } from './kit.mjs';

const SQUARE = ['#ecdbbb', '#f3bd7e', '#e58f4c', '#cf5a37', '#9c2230'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PLATES = 15, REACH = 12; // Plates in the body, and its length in squares.

// Days as { week, day, level, month }, oldest week first. Weeks start on Sunday, as on GitHub.
export function layout(days) {
  const t = (d) => Date.parse(`${d}T00:00:00Z`) / 864e5, first = t(days[0].date), lead = new Date(first * 864e5).getUTCDay();
  return days.map((d) => { const i = t(d.date) - first + lead; return { week: Math.floor(i / 7), day: i % 7, level: d.level, month: Number(d.date.slice(5, 7)) - 1 }; });
}

// The squares the head visits, in order. It takes the cheapest square next, where cost is distance plus
// a pull towards the oldest week, so it works its way across the year and doubles back for leftovers.
export function route(cells, weeks) {
  const key = (x, y) => (x + 20) * 100 + y + 20, food = new Map(cells.filter((c) => c.level).map((c) => [key(c.week, c.day), c]));
  const path = []; for (let x = -REACH - 4; x <= -1; x++) path.push([x, 3]);
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; let dir = 0;

  // From here, could the head keep moving until its whole body has followed? If not, it is a dead end.
  const within = (x, y) => x >= -1 && x <= weeks && y >= -1 && y <= 7;
  const roomy = (n) => {
    const trail = []; for (let q = n; q.from && trail.length < REACH; q = q.from) trail.push([q.x, q.y]);
    const body = [...path.slice(-REACH), ...trail.reverse()].slice(-REACH), left = new Map(body.map(([x, y], i, a) => [key(x, y), REACH - (a.length - 1 - i)]));
    let edge = [[n.x, n.y]]; const been = new Set([key(n.x, n.y)]);
    for (let step = 1; step <= REACH; step++) {
      const next = [];
      for (const [x0, y0] of edge) for (const [dx, dy] of DIRS) { const x = x0 + dx, y = y0 + dy, k = key(x, y); if (within(x, y) && !been.has(k) && step > (left.get(k) ?? 0)) { been.add(k); next.push([x, y]); } }
      if (!next.length) return false; edge = next;
    }
    return true;
  };

  const search = (goal, room) => {
    // Cheapest way from the head to a goal square, by square and heading, with turns costing extra.
    // The body moves too, so a square behind it is free again once the tail has passed.
    const [hx, hy] = path.at(-1), left = new Map(path.slice(-room).map(([x, y], i, a) => [key(x, y), room - (a.length - 1 - i)]));
    const best = new Map(), open = [{ x: hx, y: hy, d: dir, cost: 0, steps: 0, bent: 0, from: null }]; let found = null;
    while (open.length) {
      let i = 0; for (let j = 1; j < open.length; j++) if (open[j].cost < open[i].cost) i = j;
      const n = open.splice(i, 1)[0], id = key(n.x, n.y) * 8 + n.d * 2 + n.bent;
      if (best.has(id)) continue; best.set(id, n);
      if (found && n.cost > found.score) break;
      const extra = n.from ? goal(n.x, n.y) : null;
      if (extra != null && (!found || n.cost + extra < found.score) && (room < REACH || roomy(n))) found = { node: n, score: n.cost + extra };
      for (let d = 0; d < 4; d++) {
        if ((d + 2) % 4 === n.d) continue;
        const x = n.x + DIRS[d][0], y = n.y + DIRS[d][1], turn = d !== n.d;
        if (!within(x, y) || n.steps + 1 <= (left.get(key(x, y)) ?? 0)) continue;
        const outside = x < 0 || x >= weeks || y < 0 || y > 6;
        open.push({ x, y, d, bent: turn ? 1 : 0, from: n, steps: n.steps + 1, cost: n.cost + 1 + (turn ? 0.35 + (n.bent ? 0.9 : 0) : 0) + (outside ? 0.5 : 0) });
      }
    }
    if (!found) return false;
    const leg = []; for (let n = found.node; n.from; n = n.from) leg.push(n);
    for (const n of leg.reverse()) { path.push([n.x, n.y]); food.delete(key(n.x, n.y)); }
    dir = found.node.d; return true;
  };
  const go = (goal) => { for (const room of [REACH, 8, 5, 2]) if (search(goal, room)) return; throw new Error('The snake is stuck'); };

  while (food.size) {
    const oldest = Math.min(...[...food.values()].map((c) => c.week));
    go((x, y) => { const c = food.get(key(x, y)); return c ? (c.week - oldest) * 0.8 : null; });
  }
  go((x) => (x === weeks ? 0 : null));
  // Leave straight ahead, off the right edge.
  const y = path.at(-1)[1]; for (let x = weeks + 1; x <= weeks + REACH + 5; x++) path.push([x, y]);
  return path;
}

export function snake({ days, total, narrow = false, still = null }) {
  let cells = layout(days); const last = Math.max(...cells.map((c) => c.week)), weeks = narrow ? 26 : last + 1;
  cells = cells.filter((c) => c.week > last - weeks).map((c) => ({ ...c, week: c.week - (last + 1 - weeks) }));
  const W = narrow ? 640 : 1280, mx = narrow ? 46 : 60, P = (W - mx * 2) / weeks, top = narrow ? 216 : 178, H = Math.round(top + P * 7 + (narrow ? 58 : 60));
  const S = P * 0.8, px = (x) => mx + (x + 0.5) * P, py = (y) => top + (y + 0.5) * P, f1 = (v) => String(Math.round(v * 10) / 10);

  // ---- The line: straight runs joined by quarter circles, with the distance to each square ----
  const path = route(cells, weeks), R = P / 2, at = [0]; let len = 0;
  const pts = path.map(([x, y]) => [px(x), py(y)]), side = (i) => [Math.sign(pts[i][0] - pts[i - 1][0]), Math.sign(pts[i][1] - pts[i - 1][1])];
  const parts = [{ kind: 'line', a: pts[0], b: null }];
  for (let i = 1; i < pts.length; i++) {
    const [dx, dy] = side(i), next = i + 1 < pts.length ? side(i + 1) : [dx, dy], bend = next[0] !== dx || next[1] !== dy;
    const before = i > 1 && side(i - 1), wasBent = before && (before[0] !== dx || before[1] !== dy);
    // Half the previous bend is behind the last square; count from the middle of each bend.
    len += (wasBent ? (Math.PI * R) / 4 : R) + (bend ? (Math.PI * R) / 4 : R); at.push(len);
    if (bend) {
      const a = [pts[i][0] - dx * R, pts[i][1] - dy * R], b = [pts[i][0] + next[0] * R, pts[i][1] + next[1] * R];
      parts.at(-1).b = a; parts.push({ kind: 'arc', a, b, sweep: dx * next[1] - dy * next[0] > 0 ? 1 : 0 }, { kind: 'line', a: b, b: null });
    }
  }
  parts.at(-1).b = pts.at(-1);
  // Drawn from the far end back to the start, so every window can share one offset and be measured from the head.
  let d = `M${parts.at(-1).b.map(f1).join(' ')}`;
  for (const p of parts.reverse()) if (p.kind === 'arc') d += `A${f1(R)} ${f1(R)} 0 0 ${1 - p.sweep} ${p.a.map(f1).join(' ')}`; else if (p.a[0] !== p.b[0] || p.a[1] !== p.b[1]) d += `L${p.a.map(f1).join(' ')}`;

  const SPEED = P * 13, RUN = len / SPEED, END = RUN + 1.6, pct = (t) => Math.min(1, Math.max(0, t / END)).toFixed(5);
  const now = still == null ? null : still * len, loop = `dur="${END.toFixed(2)}s" repeatCount="indefinite"`;

  // ---- The calendar ----
  const seen = new Map(); path.forEach(([x, y], i) => { const k = `${x} ${y}`; if (!seen.has(k)) seen.set(k, at[i]); });
  const box = (c) => `M${f1(px(c.week) - S / 2 + 3)} ${f1(py(c.day) - S / 2)}h${f1(S - 6)}q3 0 3 3v${f1(S - 6)}q0 3 -3 3h${f1(6 - S)}q-3 0 -3 -3v${f1(6 - S)}q0 -3 3 -3z`;
  const squares = `<path fill="${SQUARE[0]}" d="${cells.map(box).join('')}"/>` + [1, 2, 3, 4].map((l) => `<g fill="${SQUARE[l]}">${cells.filter((c) => c.level === l).map((c) => {
    const s = seen.get(`${c.week} ${c.day}`) - P * 0.85, t = s / SPEED;
    if (now != null) return s < now ? '' : `<path d="${box(c)}"/>`;
    return `<path d="${box(c)}"><animate attributeName="opacity" ${loop} keyTimes="0;${pct(t)};${pct(t + 0.09)};${pct(RUN)};1" values="1;1;0;0;1"/></path>`;
  }).join('')}</g>`).join('');
  let months = '', free = -1;
  for (let w = 0; w < weeks; w++) {
    const c = cells.find((q) => q.week === w), p = cells.find((q) => q.week === w - 1);
    if ((p && p.month === c.month) || w < free || w > weeks - 2 || (!p && cells.find((q) => q.week === w + 2)?.month !== c.month)) continue;
    months += text('ui', MONTHS[c.month], { x: px(w) - S / 2, y: top - 12, size: narrow ? 19 : 18, fill: '#7d6a55' }); free = w + 3;
  }

  // ---- The snake ----
  const L = REACH * P, thick = P * 0.93, plates = [];
  for (let i = PLATES; i >= 1; i--) {
    const f = i / PLATES, w = thick * (0.2 + 0.8 * Math.pow(1 - f, 0.62)), n = L * f;
    plates.push({ w: Math.min(thick, w * 1.06), n });
  }
  const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const far = Math.ceil(len + L * 2), use = (stroke, w, n) => `<use href="#way" stroke="${stroke}" stroke-width="${f1(w)}" stroke-dasharray="${f1(n)} ${far}"/>`;
  const shade = plates.filter((_, i) => i % 4 === 0).map((p) => use('#5b3420', p.w + 2, p.n)).join('');
  const skin = plates.map((p, i) => { const t = i / (PLATES - 1); return use('#f0b36c', p.w - 1.4, p.n + 2.6) + use(mix('#8f2436', C.night, Math.min(1, t * 1.5)), p.w, p.n); }).join('');
  const slide = now != null ? '' : `<animate attributeName="stroke-dashoffset" ${loop} keyTimes="0;${pct(RUN)};1" values="${f1(-len)};0;0"/>`;
  const off = now != null ? ` stroke-dashoffset="${f1(now - len)}"` : '';
  // The head points left, because the line runs from the end of the route to its start.
  const k = P / 22, headShape = `<path fill="${C.night}" d="M9 0C9 6 5 10.6 -1 12C-6 13 -10 11 -13.5 7.6C-16.5 5 -19 2.8 -19 0C-19 -2.8 -16.5 -5 -13.5 -7.6C-10 -11 -6 -13 -1 -12C5 -10.6 9 -6 9 0z"/><path fill="#f7c77e" d="M-12.4 -5.2Q-8 -8.6 -3.4 -8.8Q-6 -4.8 -12.4 -5.2zM-12.4 5.2Q-8 8.6 -3.4 8.8Q-6 4.8 -12.4 5.2z"/>`;
  let head;
  if (now == null) head = `<g>${`<g transform="scale(${k.toFixed(3)})">${headShape}</g>`}<animateMotion ${loop} calcMode="linear" rotate="auto" keyPoints="1;0;0" keyTimes="0;${pct(RUN)};1"><mpath href="#way"/></animateMotion></g>`;
  else {
    const i = at.findIndex((s) => s >= now), g = (now - at[i - 1]) / (at[i] - at[i - 1]), a = pts[i - 1], b = pts[i];
    head = `<g transform="translate(${f1(a[0] + (b[0] - a[0]) * g)} ${f1(a[1] + (b[1] - a[1]) * g)}) rotate(${Math.round((Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / Math.PI)}) scale(${k.toFixed(3)})">${headShape}</g>`;
  }

  // ---- The heading and the key ----
  const count = total.toLocaleString('en-US'), n = liveText('display', count, { x: narrow ? 44 : 58, y: narrow ? 98 : 104, size: narrow ? 66 : 76, fill: C.seal });
  const words = narrow ? text('displayItalic', 'contributions in the last year', { x: 46, y: 146, size: 31, fill: C.ink }) : text('displayItalic', 'contributions in the last year', { x: 58 + n.width + 16, y: 104, size: 40, fill: C.ink });
  const ky = narrow ? 88 : 98, kx = W - mx - 2; let keys = text('ui', 'More', { x: kx, y: ky, size: 18, fill: '#7d6a55', anchor: 'end' });
  SQUARE.forEach((c, i) => { keys += `<rect x="${f1(kx - 148 + i * 20)}" y="${ky - 14}" width="16" height="16" rx="3" fill="${c}"/>`; });
  keys += text('ui', 'Less', { x: kx - 158, y: ky, size: 18, fill: '#7d6a55', anchor: 'end' });
  return svg(W, H, `${count} contributions in the last year, with a snake gliding through the calendar and eating them`,
    `<defs><path id="way" d="${d}"/></defs><rect width="${W}" height="${H}" fill="#f8ecd4"/>${n.svg}${words}${keys}${months}${squares}`
    + `<g fill="none" stroke-linecap="round"${off}>${slide}<g transform="translate(0 4)" opacity=".16">${shade}</g>${skin}</g>${head}${neatline(W, H, C.ink)}`);
}
