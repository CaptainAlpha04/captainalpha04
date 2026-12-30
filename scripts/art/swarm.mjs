// The flock from the portfolio's home screen, run ahead of time.
//
// READMEs cannot run scripts, so the simulation happens here and its positions are written down
// every few frames. Each group of dots is one path of zero-length strokes, and SVG's own animation
// moves the whole path from one set of positions to the next.
import { seeded } from './kit.mjs';

const TAU = Math.PI * 2, DT = 1 / 60;

export class Swarm {
  constructor(start, { seed = 7, groups = 3 } = {}) {
    this.r = seeded(seed); this.groups = groups; this.t = 0; this.clock = 0; this.start = start;
    this.dots = start.map(([x, y]) => ({ x, y, vx: 0, vy: 0, tx: x, ty: y, o: this.r() * TAU }));
    this.frames = []; this.record();
  }
  record() { this.frames.push({ t: this.clock, p: this.dots.map((d) => [Math.round(d.x), Math.round(d.y)]) }); }
  // Run for some seconds, writing positions down every `every` seconds.
  run(seconds, every, step) {
    const n = Math.round(seconds / DT), k = Math.max(1, Math.round(every / DT));
    for (let i = 1; i <= n; i++) { this.t += DT; this.clock += DT; for (const d of this.dots) step(d); if (i % k === 0 || i === n) this.record(); }
    return this;
  }
  hold(seconds) { this.clock += seconds; this.record(); return this; }
  // Loose flight: each bird keeps its own offset from a moving center, so the flock has a body.
  fly(seconds, { x, y, w, h }, every = 0.36, pull = 1) {
    return this.run(seconds, every, (b) => {
      const ax = x + Math.sin(this.t * 0.9) * w * 0.2, ay = y + Math.sin(this.t * 1.3 + 1) * h * 0.1;
      const ang = Math.sin(b.x * 0.006 + this.t * 0.6 + b.o * 0.15) * 2 + Math.cos(b.y * 0.008 - this.t * 0.45) * 2;
      const hx = ax + Math.cos(b.o + this.t * 0.35) * w * 0.5 * Math.sin(b.o * 3), hy = ay + Math.sin(b.o * 2 + this.t * 0.3) * h * 0.5;
      b.vx = b.vx * 0.96 + (Math.cos(ang) * 55 + (hx - b.x) * 0.3 * pull) * DT;
      b.vy = b.vy * 0.96 + (Math.sin(ang) * 55 + (hy - b.y) * 0.3 * pull) * DT;
      b.x += b.vx * DT * 6; b.y += b.vy * DT * 6;
    });
  }
  // Gather into a shape. The last frame lands exactly, so a loop closes without a jump.
  form(pts, seconds = 2.4, every = 0.26) {
    this.dots.forEach((b, i) => { [b.tx, b.ty] = pts[i]; });
    this.run(seconds, every, (b) => {
      b.vx = b.vx * 0.86 + (b.tx - b.x) * 3.6 * DT; b.vy = b.vy * 0.86 + (b.ty - b.y) * 3.6 * DT;
      b.x += b.vx * DT * 6; b.y += b.vy * DT * 6;
    });
    for (const b of this.dots) { b.x = b.tx; b.y = b.ty; b.vx = b.vy = 0; }
    this.frames.pop(); this.record(); return this;
  }
  // Play everything since frame `from` backwards, quicker than it happened. Skips any pause at the end.
  rewind(from, seconds) {
    const part = this.frames.slice(from), last = part.at(-2).t, len = last - part[0].t, base = this.clock;
    for (const f of part.slice(0, -2).reverse()) this.frames.push({ t: base + ((last - f.t) / len) * seconds, p: f.p });
    this.clock = base + seconds; return this;
  }
  // `still` freezes the art at that second: used for people who ask for less motion, and for checks.
  svg({ color, size = 3.2, still = null, colors = null }) {
    const F = this.frames, end = this.clock, path = (p, g) => p.map(([x, y], i) => (i % this.groups === g ? `M${x} ${y}h0` : '')).join('');
    let out = '';
    for (let g = 0; g < this.groups; g++) {
      const w = (size * [1, 0.82, 1.2][g % 3]).toFixed(1), stroke = colors?.[g] ?? color;
      if (still != null) {
        const i = Math.max(1, F.findIndex((f) => f.t >= still)), a = F[i - 1], b = F[i], k = (still - a.t) / (b.t - a.t || 1);
        out += `<path stroke="${stroke}" stroke-width="${w}" d="${path(a.p.map(([x, y], j) => [Math.round(x + (b.p[j][0] - x) * k), Math.round(y + (b.p[j][1] - y) * k)]), g)}"/>`;
        continue;
      }
      // Each group also trembles a little on its own beat, so a held shape still looks alive.
      const a = 1.6, sway = [`0 0;${a} ${-a};0 ${a};${-a} 0;0 0`, `0 0;${-a} ${-a * 0.6};${a} 0;0 ${a};0 0`, `0 0;0 ${a};${a} ${a * 0.4};${-a} ${-a};0 0`][g % 3];
      out += `<g><animateTransform attributeName="transform" type="translate" dur="${[3.1, 3.7, 4.3][g % 3]}s" repeatCount="indefinite" values="${sway}"/>`
        + `<path stroke="${stroke}" stroke-width="${w}" d="${path(F[0].p, g)}"><animate attributeName="d" dur="${end.toFixed(2)}s" repeatCount="indefinite" keyTimes="${F.map((f, i) => (i === F.length - 1 ? 1 : (f.t / end).toFixed(4))).join(';')}" values="${F.map((f) => path(f.p, g)).join(';')}"/></path></g>`;
    }
    return `<g fill="none" stroke-linecap="round">${out}</g>`;
  }
}

// Show something only between two moments of a loop.
export function during(from, to, end, inner, still = null) {
  if (still != null) return still >= from && still < to ? inner : '';
  const k = (v) => (v / end).toFixed(4), first = from <= 0;
  const times = first ? `0;${k(to)}` : to >= end ? `0;${k(from)}` : `0;${k(from)};${k(to)}`;
  const vals = first ? '1;0' : to >= end ? '0;1' : '0;1;0';
  return `<g opacity="${first ? 1 : 0}"><animate attributeName="opacity" calcMode="discrete" dur="${end.toFixed(2)}s" repeatCount="indefinite" keyTimes="${times}" values="${vals}"/>${inner}</g>`;
}
