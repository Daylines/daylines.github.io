// Elevated rail: a viaduct that follows any route through the city, curving
// round corners, with stations that straddle the road below and trains that
// run to a timetable. Plan units throughout (x, y ground, z up).

import * as THREE from 'three';
import { KIND, glassKind, GLASS } from './build.js';
import { makeCoach } from './movers.js';
import { K, view } from './world.js';

// ---- paths ---------------------------------------------------------------------------------
// A polyline with arc-length lookup.
export class Path {
  constructor(pts) {
    this.pts = pts; this.cum = [0];
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.len = this.cum[this.cum.length - 1];
  }
  // [x, y, tx, ty] at distance s along the path.
  at(s) {
    s = Math.max(0, Math.min(this.len, s));
    let lo = 0, hi = this.cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.cum[m] <= s) lo = m; else hi = m; }
    const a = this.pts[lo], b = this.pts[hi], L = this.cum[hi] - this.cum[lo] || 1, f = (s - this.cum[lo]) / L;
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[0] - a[0]) / L, (b[1] - a[1]) / L];
  }
  // Same route shifted sideways by d (left of travel is positive).
  offset(d) {
    return new Path(this.pts.map((p, i) => {
      const a = this.pts[Math.max(0, i - 1)], b = this.pts[Math.min(this.pts.length - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      return [p[0] - ty * d, p[1] + tx * d];
    }));
  }
  reversed() { return new Path([...this.pts].reverse()); }
  // Distance along the path of the point nearest (x, y).
  sOf(x, y) {
    let best = 1e9, bs = 0;
    for (let s = 0; s <= this.len; s += 0.05) { const [px, py] = this.at(s), d = (px - x) ** 2 + (py - y) ** 2; if (d < best) { best = d; bs = s; } }
    return bs;
  }
}

// Straight legs between corner points, with each corner rounded off.
export function filletPath(corners, R = 1.4, step = 0.12) {
  const raw = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) {
    const a = corners[i - 1], p = corners[i], b = corners[i + 1];
    const u = norm([p[0] - a[0], p[1] - a[1]]), v = norm([b[0] - p[0], b[1] - p[1]]);
    const t1 = [p[0] - u[0] * R, p[1] - u[1] * R], t2 = [p[0] + v[0] * R, p[1] + v[1] * R];
    raw.push(t1);
    for (let k = 1; k < 12; k++) { const t = k / 12, m = 1 - t; raw.push([m * m * t1[0] + 2 * m * t * p[0] + t * t * t2[0], m * m * t1[1] + 2 * m * t * p[1] + t * t * t2[1]]); }
    raw.push(t2);
  }
  raw.push(corners[corners.length - 1]);
  const P = new Path(raw), out = [];
  for (let s = 0; s < P.len; s += step) out.push(P.at(s).slice(0, 2));
  out.push(P.at(P.len).slice(0, 2));
  return new Path(out);
}
const norm = ([x, y]) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

// A box laid along a direction (tx, ty), centred at (x, y), bottom at z0.
function along(B, x, y, z0, len, across, h, tx, ty, color, kind) {
  const g = new THREE.BoxGeometry(len, h, across).rotateY(Math.atan2(-ty, tx));
  B.push(B.at(g, x, y, z0 + h / 2), color, kind);
}

// ---- the viaduct -----------------------------------------------------------------------------
// corners: route corner points; z: rail level. noPillar(x, y) keeps the piers
// out of junctions. stations: [{ x, y }] near the route.
export function elevatedRail(t, corners, { z = 1.75, R = 1.4, deck = '#d9d4ca', pillarEvery = 1.6, noPillar = () => false, stations = [], roof = '#2f6fb3', label = null } = {}) {
  const B = t.B, path = filletPath(corners, R), W = 0.78, TH = 0.17;
  const n = Math.ceil(path.len / 0.3);
  for (let i = 0; i < n; i++) {
    const s0 = (i * path.len) / n, s1 = ((i + 1) * path.len) / n;
    const [x0, y0] = path.at(s0), [x1, y1] = path.at(s1), [, , tx, ty] = path.at((s0 + s1) / 2);
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0) + 0.03;
    along(B, mx, my, z - TH, L, W, TH, tx, ty, deck);
    for (const o of [-W / 2 + 0.03, W / 2 - 0.03]) along(B, mx - ty * o, my + tx * o, z, L, 0.05, 0.1, tx, ty, '#eeeae2');
    for (const o of [-0.27, -0.13, 0.13, 0.27]) along(B, mx - ty * o, my + tx * o, z, L, 0.025, 0.02, tx, ty, '#8e877c');
    B.flat([[x0 - ty * 0.32, y0 + tx * 0.32], [x1 - ty * 0.32, y1 + tx * 0.32], [x1 + ty * 0.32, y1 - tx * 0.32], [x0 + ty * 0.32, y0 - tx * 0.32]], z + 0.002, '#b9b3aa');
  }
  for (let s = 0.6; s < path.len - 0.3; s += pillarEvery) {
    const [x, y, tx, ty] = path.at(s);
    if (noPillar(x, y)) continue;
    B.cyl(x, y, 0, 0.13, z - TH, '#cfc8bb', 12);
    along(B, x, y, z - TH - 0.14, 0.32, W * 0.95, 0.14, tx, ty, '#cfc8bb');
  }
  const stops = stations.map(st => { const s = path.sOf(st.x, st.y); station(t, path, s, z, roof, label); return s; });
  return { path, z, stops };
}

// A station straddling the road: platforms both sides, a long roof, glazed
// sides that glow at night, columns down to the pavements, stairs, a board.
function station(t, path, s, z, roof, label) {
  const B = t.B, [x, y, tx, ty] = path.at(s), nx = -ty, ny = tx, LEN = 3.2;
  for (const side of [-1, 1]) {
    along(B, x + nx * 0.62 * side, y + ny * 0.62 * side, z - 0.17, LEN, 0.48, 0.17, tx, ty, '#d8cbb3');
    along(B, x + nx * 0.86 * side, y + ny * 0.86 * side, z + 0.05, LEN, 0.03, 0.08, tx, ty, '#f6f1e6');
    B.withKind(glassKind(0.02), () => along(B, x + nx * 0.88 * side, y + ny * 0.88 * side, z + 0.18, LEN - 0.2, 0.025, 0.34, tx, ty, GLASS));
    along(B, x + nx * 0.9 * side + tx * 0.2, y + ny * 0.9 * side + ty * 0.2, z + 0.58, 0.9, 0.02, 0.15, tx, ty, roof);
    // Columns to the pavement and a stair down along it.
    for (const a of [-1.35, 1.35]) B.cyl(x + nx * 1.3 * side + tx * a, y + ny * 1.3 * side + ty * a, 0, 0.07, z + 0.8, '#cfc8bb', 10);
    for (let i = 0; i < 9; i++) {
      const d = 1.7 + i * 0.16, h = z - (i * z) / 9;
      along(B, x + nx * 1.28 * side + tx * d, y + ny * 1.28 * side + ty * d, 0, 0.17, 0.36, h, tx, ty, '#d8cbb3');
    }
    along(B, x + nx * 1.1 * side + tx * 1.55, y + ny * 1.1 * side + ty * 1.55, z - 0.17, 0.4, 0.5, 0.17, tx, ty, '#d8cbb3');
    for (let k = 0; k < 7; k++) t.crowd.stand(x + nx * 0.6 * side + tx * (k * 0.42 - 1.25), y + ny * 0.6 * side + ty * (k * 0.42 - 1.25), -nx * side, -ny * side, z, 'stand', { role: k % 3 ? 'commuter' : 'worker', free: true });
  }
  // The station name board along the roof edge facing the camera, in the city's language.
  if (label) {
    if (Math.abs(tx) > 0.7) B.text('y', x, y + 1.0, z + 0.74, 1.6, 0.2, label, { bg: roof, color: '#fbf7ee', glow: 0.6 });
    else B.text('x', y, x + 1.0, z + 0.74, 1.6, 0.2, label, { bg: roof, color: '#fbf7ee', glow: 0.6 });
  }
  B.withKind(KIND.roof, () => along(B, x, y, z + 0.78, LEN + 0.3, 2.0, 0.06, tx, ty, roof));
  along(B, x, y, z + 0.84, LEN + 0.1, 1.2, 0.08, tx, ty, '#f6f1e6');
  B.withKind(KIND.lamp, () => { for (const a of [-1, 0, 1]) along(B, x + tx * a, y + ty * a, z + 0.72, 0.5, 0.06, 0.03, tx, ty, '#f4dc94'); });
}

// ---- trains ----------------------------------------------------------------------------------
// Trains run the whole route in both directions, stopping at each station.
// At night every other service is cancelled.
export function railTrains(t, rail, { n = 4, perDir = 2, speed = 1.8, dwell = 3.5, body = '#f4f4f2', band = '#2f6fb3' } = {}) {
  const L = 0.98, len = rail.path.len;
  for (const dir of [1, -1]) {
    // Keep left (Indian rule): each direction runs on its own track, offset
    // to the left of its own travel, so passing trains never overlap.
    const track = (dir > 0 ? rail.path : rail.path.reversed()).offset(0.2);
    const stops = rail.stops.map(s => (dir > 0 ? s : len - s)).sort((a, b) => a - b);
    // Timeline: enter, stop at each station, leave.
    const marks = [-0.2, ...stops.map(s => s + (n * L) / 2), len + n * L + 0.2];
    const legs = [];
    let T = 0;
    for (let i = 0; i < marks.length - 1; i++) {
      const d = marks[i + 1] - marks[i], dur = d / speed + 1.2;
      legs.push({ t0: T, t1: T + dur, s0: marks[i], s1: marks[i + 1] }); T += dur;
      if (i < marks.length - 2) { legs.push({ t0: T, t1: T + dwell, s0: marks[i + 1], s1: marks[i + 1] }); T += dwell; }
    }
    const period = T + 6;
    const sAt = tt => {
      for (const g of legs) if (tt < g.t1) { const u = (tt - g.t0) / (g.t1 - g.t0), e = u * u * (3 - 2 * u); return g.s0 + (g.s1 - g.s0) * e; }
      return -1;
    };
    for (let k = 0; k < perDir; k++) {
      const coaches = [];
      for (let i = 0; i < n; i++) { const m = makeCoach(t.ctx.toon, { lead: i === 0 || i === n - 1, band, body }); m.visible = false; t.addObject(m); coaches.push(m); }
      const off = (k / perDir) * period + (dir > 0 ? 0 : period * 0.27);
      t.onUpdate((dt, time) => {
        const tt = time + off, cyc = Math.floor(tt / period), local = tt % period;
        const quiet = view.when[3] > 0.5 && cyc % 2 === 1;
        const s = quiet ? -1 : sAt(local);
        coaches.forEach((m, i) => {
          const cs = s - (i + 0.5) * L;
          const vis = s >= 0 && cs > 0.3 && cs < len - 0.3;
          m.visible = vis;
          if (!vis) return;
          const [x, y, tx, ty] = track.at(cs);
          m.position.set(x * K, rail.z * K, y * K);
          m.rotation.y = Math.atan2(-ty, tx);
        });
      });
    }
  }
}
