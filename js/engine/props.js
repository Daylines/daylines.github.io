// Reusable buildings, street furniture and nature, shared by every city.
// Landmarks live in each city's own module; these fill in around them.
// All coordinates are world: x, y on the ground, z up. The camera sees the
// +y and +x faces, so that's where the detail goes.

import * as THREE from 'three';
import { PALETTE as C } from './palette.js';
import { TRIM, IRON, GLASS, colorize, KIND, glassKind, faceted } from './build.js';
import { rgbOf, shade } from './color.js';
import { mulberry32 } from './rng.js';

// Keep a geometry's own colours: non-indexed, position + normal + color only.
function prepKeep(g) {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k);
  return n;
}

const pickBy = (r, a) => a[Math.floor(r() * a.length)];

// ---- nature -------------------------------------------------------------------

// Lumpy, organic canopy blob: an icosphere pushed in and out by smooth noise,
// shaded darker underneath (vertex colour), faceted like cut paper.
function blobGeo(rad, seed, color, squash = 0.92) {
  const g = new THREE.IcosahedronGeometry(rad, rad > 0.24 ? 2 : 1);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 9 + seed) * Math.cos(v.y * 8 - seed * 1.7) * Math.sin(v.z * 10 + seed * 0.6);
    v.multiplyScalar(1 + n * 0.16 + Math.sin(v.y * 14 + seed) * 0.04);
    p.setXYZ(i, v.x, v.y * squash, v.z);
  }
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  const [r0, g0, b0] = rgbOf(color), dark = rgbOf(shade(color, -0.28)).map(c => c / 255), lite = [r0 / 255, g0 / 255, b0 / 255];
  const a = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.max(0, 0.5 - p.getY(i) / rad * 0.9));
    for (let k = 0; k < 3; k++) a[i * 4 + k] = lite[k] + (dark[k] - lite[k]) * t;
    a[i * 4 + 3] = KIND.leaf;   // canopies sway in the wind
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 4));
  return g;
}

function pushBlob(B, x, y, z, rad, seed, color, squash) {
  const g = blobGeo(rad, seed, color, squash);
  B.parts.push(prepKeep(B.at(g, x, y, z)));
}

// Leafy tree: a taller trunk with a fork, and a clump of 3–5 lumpy blobs.
export function tree(B, x, y, z, s = 1, color = C.leaf) {
  const seed = (x * 12.9898 + y * 78.233) % 100;
  const r = mulberry32(Math.floor(seed * 1000) + 7);
  const th = (0.55 + r() * 0.2) * s;
  B.cyl(x, y, z, 0.055 * s, th, C.trunk, 7, 0.038 * s);
  B.push(B.at(new THREE.CylinderGeometry(0.018 * s, 0.026 * s, 0.22 * s, 5).rotateZ(0.6), x + 0.06 * s, y, z + th * 0.8), C.trunk);
  const top = z + th + 0.18 * s, n = 3 + Math.floor(r() * 3);
  pushBlob(B, x, y, top, 0.3 * s, seed, color, 0.9);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r(), d = (0.16 + r() * 0.1) * s;
    pushBlob(B, x + Math.cos(a) * d, y + Math.sin(a) * d, top + (r() - 0.6) * 0.18 * s, (0.17 + r() * 0.08) * s, seed + i * 3.1, color, 0.9);
  }
  pushBlob(B, x + 0.02 * s, y - 0.02 * s, top + 0.2 * s, 0.17 * s, seed + 9, shade(color, 0.08), 0.9);
}

// Tall, slim cypress made of stacked soft blobs.
export function cypress(B, x, y, z, s = 1) {
  const seed = (x * 7.13 + y * 3.71) % 100;
  B.cyl(x, y, z, 0.035 * s, 0.14 * s, C.trunk, 6);
  pushBlob(B, x, y, z + 0.42 * s, 0.17 * s, seed, C.leafDark, 2.1);
  pushBlob(B, x, y, z + 0.82 * s, 0.12 * s, seed + 2, C.leafDark, 2.2);
}

export function bush(B, x, y, z, s = 1, color = '#7fae5c') {
  const seed = (x * 5.3 + y * 9.1) % 100;
  pushBlob(B, x, y, z + 0.08 * s, 0.14 * s, seed, color, 0.7);
  pushBlob(B, x + 0.12 * s, y + 0.05 * s, z + 0.06 * s, 0.1 * s, seed + 4, color, 0.7);
}

// Palm: a tall curving trunk and drooping, tapering fronds.
export function palm(B, x, y, z, s = 1, lean = [0.06, 0.03]) {
  let px = x, py = y, pz = z;
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const h = 0.24 * s, k = i / segs;
    B.cyl(px, py, pz, 0.05 * s * (1 - k * 0.35), h + 0.01, i % 2 ? '#8a6a45' : '#9a7a52', 7, 0.05 * s * (1 - (k + 1 / segs) * 0.35));
    px += lean[0] * s * k * 1.4; py += lean[1] * s * k * 1.4; pz += h;
  }
  const L = 0.62 * s;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3 + (i % 2) * 0.15, lift = 0.25 - (i % 3) * 0.08;
    B.parts.push(prepKeep(B.at(frond(L, 0.13 * s, lift, a, i % 2 ? C.leaf : '#5a8c40'), px, py, pz)));
  }
  B.sphere(px, py, pz - 0.03, 0.06 * s, '#6b4a2a', 8);
}

function frond(L, W, lift, ang, color) {
  const n = 7, pos = [];
  const P = t => [L * t, (lift * t - 0.75 * t * t) * L, 0];
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    const w0 = W * Math.sin(Math.PI * Math.min(1, t0 * 1.2 + 0.08)) * (1 - t0 * 0.6), w1 = W * Math.sin(Math.PI * Math.min(1, t1 * 1.2 + 0.08)) * (1 - t1 * 0.6);
    const [ax, ay] = P(t0), [bx, by] = P(t1);
    const q = [[ax, ay - w0 * 0.15, -w0 / 2], [bx, by - w1 * 0.15, -w1 / 2], [bx, by + 0.01, 0], [ax, ay + 0.01, 0], [ax, ay - w0 * 0.15, w0 / 2], [bx, by - w1 * 0.15, w1 / 2]];
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [3, 2, 5], [3, 5, 4]]) pos.push(...q[a], ...q[b], ...q[c]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g.rotateY(ang);
  return colorize(g, color, KIND.leaf);
}

export function flowerBed(B, r, x, y, z, w, d, colors = ['#e88fb4', '#b48fd9', '#f2f0f5', '#d9534f']) {
  B.box(x, y, z, w, d, 0.06, '#7fae5c');
  const n = Math.round(w * d * 26);
  for (let i = 0; i < n; i++) B.ico(x + 0.05 + r() * (w - 0.1), y + 0.05 + r() * (d - 0.1), z + 0.1, 0.045 + r() * 0.025, pickBy(r, colors), 1);
}

export function hedge(B, x, y, z, w, d, h = 0.16) {
  B.box(x, y, z, w, d, h, C.leafDark);
}

// ---- street furniture -----------------------------------------------------------

export function lamp(B, x, y, z) {
  B.cyl(x, y, z, 0.03, 0.05, IRON, 6);
  B.cyl(x, y, z, 0.016, 0.66, IRON, 6);
  B.cyl(x, y, z + 0.64, 0.04, 0.03, IRON, 8);
  B.withKind(KIND.lamp, () => B.sphere(x, y, z + 0.7, 0.05, '#f4dc94', 10));
  B.lights.push([x, y, z + 0.7]);
}

export function bench(B, x, y, z, axis = 'x') {
  const L = 0.42, W = 0.13;
  if (axis === 'x') {
    B.box(x - L / 2, y - W / 2, z + 0.08, L, W, 0.03, C.trunk);
    B.box(x - L / 2, y - W / 2, z + 0.11, L, 0.03, 0.12, C.trunk);
    B.box(x - L / 2 + 0.02, y - W / 2, z, 0.03, W, 0.08, IRON);
    B.box(x + L / 2 - 0.05, y - W / 2, z, 0.03, W, 0.08, IRON);
  } else {
    B.box(x - W / 2, y - L / 2, z + 0.08, W, L, 0.03, C.trunk);
    B.box(x - W / 2, y - L / 2, z + 0.11, 0.03, L, 0.12, C.trunk);
    B.box(x - W / 2, y - L / 2 + 0.02, z, W, 0.03, 0.08, IRON);
    B.box(x - W / 2, y + L / 2 - 0.05, z, W, 0.03, 0.08, IRON);
  }
}

export function stall(B, x, y, z, stripe = C.terracotta, goods = ['#e7c05a', '#d9534f', '#7fae5c']) {
  const w = 0.62, d = 0.42;
  B.box(x, y, z, w, d, 0.2, C.trunk);
  for (let i = 0; i < 3; i++) B.box(x + 0.05 + i * 0.18, y + 0.06, z + 0.2, 0.15, d - 0.12, 0.06, goods[i % goods.length]);
  for (const [px, py] of [[x, y], [x + w - 0.03, y], [x, y + d - 0.03], [x + w - 0.03, y + d - 0.03]]) B.box(px, py, z, 0.03, 0.03, 0.48, IRON);
  const n = 6;
  for (let i = 0; i < n; i++) B.box(x - 0.04 + (i * (w + 0.08)) / n, y - 0.06, z + 0.48, (w + 0.08) / n, d + 0.12, 0.035, i % 2 ? TRIM : stripe);
  for (let i = 0; i < n; i++) B.box(x - 0.04 + (i * (w + 0.08)) / n, y + d + 0.04, z + 0.41, (w + 0.08) / n, 0.02, 0.07, i % 2 ? TRIM : stripe);
}

export function flagpole(B, x, y, z, color = C.terracotta, h = 0.95) {
  B.cyl(x, y, z, 0.05, 0.06, '#d8cbb3', 8);
  B.flag(x, y, z, { h: h - 0.03, w: 0.32, fh: 0.2, colors: [color] });   // flutters (sketchy.js)
  B.sphere(x, y, z + h + 0.02, 0.025, '#e2b64a', 6);
}

// Paper lanterns strung between two points, sagging in the middle.
// Strung between a and b ([x, y, z]). Pass `ground` (the z of the ground
// below) to stand each end on a slim pole, so the string never floats.
export function lanterns(B, a, b, n = 7, color = '#d9534f', sag = 0.22, ground = null) {
  if (ground !== null) for (const p of [a, b]) { B.cyl(p[0], p[1], ground, 0.022, p[2] - ground + 0.06, IRON, 6); B.sphere(p[0], p[1], p[2] + 0.07, 0.03, IRON, 6); }
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    const z = a[2] + (b[2] - a[2]) * t - Math.sin(t * Math.PI) * sag;
    B.push(B.at(new THREE.SphereGeometry(0.05, 8, 6).scale(1, 1.25, 1), x, y, z - 0.06), color, KIND.lamp);
    // The string they hang from.
    if (prev) {
      const dx = x - prev[0], dy = y - prev[1], dz = z - prev[2], len = Math.hypot(dx, dy, dz);
      const g = new THREE.CylinderGeometry(0.006, 0.006, len, 3);
      g.rotateX(Math.PI / 2); g.lookAt(new THREE.Vector3(dx, dz, dy));
      (B.noShadow ?? B).push(B.at(g, (x + prev[0]) / 2, (y + prev[1]) / 2, (z + prev[2]) / 2), '#3a3340', 1);
    }
    prev = [x, y, z];
    B.lights.push([x, y, z]);
  }
}

export function waterTank(B, x, y, z, s = 1, color = '#b07d55', lid = '#8a5e3c') {
  for (const [dx, dy] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) B.cyl(x + dx * s, y + dy * s, z, 0.015, 0.2 * s, IRON, 5);
  B.cyl(x, y, z + 0.2 * s, 0.18 * s, 0.26 * s, color, 12);
  B.cone(x, y, z + 0.46 * s, 0.2 * s, 0.12 * s, lid, 12);
}

// Black plastic rooftop tank (the kind on every Mumbai roof).
export function blackTank(B, x, y, z, s = 1) {
  B.cyl(x, y, z, 0.16 * s, 0.24 * s, '#2f2b2c', 14);
  for (let k = 1; k < 4; k++) B.cyl(x, y, z + k * 0.06 * s, 0.165 * s, 0.012, '#3d3839', 14);
  B.dome(x, y, z + 0.24 * s, 0.16 * s, 0.05 * s, '#2f2b2c');
  B.cyl(x, y, z + 0.28 * s, 0.05 * s, 0.03, '#3d3839', 10);
}

export function fence(B, x0, y0, x1, y1, z, color = TRIM) {
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / 0.12));
  for (let i = 0; i <= n; i++) { const t = i / n; B.box(x0 + (x1 - x0) * t - 0.012, y0 + (y1 - y0) * t - 0.012, z, 0.024, 0.024, 0.14, color); }
  const along = Math.abs(x1 - x0) > Math.abs(y1 - y0);
  B.box(Math.min(x0, x1), Math.min(y0, y1) - 0.01, z + 0.1, along ? len : 0.02, along ? 0.02 : len, 0.02, color);
}

export function court(B, x, y, z, w = 1.5, d = 2.4) {
  B.flat([[x, y], [x + w, y], [x + w, y + d], [x, y + d]], z + 0.004, '#5f8fc9');
  const L = '#f6f1e6', t = 0.035;
  for (const [a, b, c, e] of [[x + 0.1, y + 0.1, w - 0.2, t], [x + 0.1, y + d - 0.1 - t, w - 0.2, t], [x + 0.1, y + 0.1, t, d - 0.2], [x + w - 0.1 - t, y + 0.1, t, d - 0.2], [x + w / 2 - t / 2, y + 0.4, t, d - 0.8]]) {
    B.flat([[a, b], [a + c, b], [a + c, b + e], [a, b + e]], z + 0.008, L);
  }
  B.box(x, y + d / 2 - 0.01, z, w, 0.02, 0.14, '#f2efe6');
}

export function slide(B, x, y, z, color = '#d9534f') {
  B.box(x, y, z, 0.25, 0.25, 0.4, '#e7c05a');
  B.box(x - 0.02, y - 0.02, z + 0.4, 0.29, 0.29, 0.04, color);
  B.gable(x - 0.02, y - 0.02, z + 0.44, 0.29, 0.29, 0.18, color, '#e7c05a', 'x', 0.02);
  B.push(B.at(new THREE.BoxGeometry(0.72, 0.03, 0.17).rotateZ(-0.55), x + 0.55, y + 0.125, z + 0.2), color);
}

export function swings(B, x, y, z) {
  for (const dx of [0, 0.7]) { B.box(x + dx, y, z, 0.03, 0.03, 0.5, IRON); B.box(x + dx, y + 0.3, z, 0.03, 0.03, 0.5, IRON); }
  B.box(x, y, z + 0.5, 0.73, 0.03, 0.03, IRON);
  B.box(x, y + 0.3, z + 0.5, 0.73, 0.03, 0.03, IRON);
  for (const sx of [0.2, 0.5]) { B.box(x + sx, y + 0.12, z + 0.16, 0.08, 0.08, 0.02, '#d9534f'); B.box(x + sx + 0.035, y + 0.155, z + 0.18, 0.01, 0.01, 0.33, IRON); }
}

// ---- buildings --------------------------------------------------------------------

// Fairy lights strung round a roof edge (they glow at night).
export function roofLights(B, x, y, z, w, d, color = '#ffd27a') {
  const pts = [[x, y + d], [x + w, y + d], [x + w, y]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(3, Math.round(Math.hypot(bx - ax, by - ay) / 0.16));
    for (let k = 0; k <= n; k++) { const t = k / n; B.withKind(KIND.lamp, () => B.sphere(ax + (bx - ax) * t, ay + (by - ay) * t, z + 0.1 - Math.sin(t * Math.PI) * 0.05, 0.022, color, 6)); }
  }
}

// A roof garden: planters, shrubs, a small tree, a parasol.
export function roofGarden(B, r, x, y, z, w, d) {
  B.box(x + 0.08, y + d - 0.22, z, w - 0.16, 0.14, 0.08, '#c86a4c');
  for (let u = x + 0.15; u < x + w - 0.15; u += 0.18) B.ico(u, y + d - 0.15, z + 0.13, 0.07, r() < 0.3 ? '#e88fb4' : C.leaf);
  if (w > 0.9 && d > 0.9) { B.cyl(x + 0.3, y + 0.3, z, 0.02, 0.28, C.trunk, 5); B.ico(x + 0.3, y + 0.3, z + 0.36, 0.14, C.leaf); }
  if (w > 1.1) umbrellaTable(B, x + w * 0.65, y + d * 0.45, z, ['#d9534f', '#3f7fae', '#e2b64a'][Math.floor(r() * 3)]);
}

// Narrow row house: pilasters, bay window, hooded windows with flower boxes
// and shutters, a stoop with planters, a cornice with dentils, the gable to
// the street with a round attic window, a chimney with pots.
export function townhouse(B, { x, y, z, w, d, h, wall, roof = '#8a8f99', trim = TRIM, shutters, hood = 'tri' }) {
  B.box(x, y, z, w, d, h, wall);
  B.pilasters(x, y, z, w, d, h, trim);
  B.band(x, y, z + 0.46, w, d, trim, 0.04, 0.025);
  B.cornice(x, y, z + h - 0.08, w, d, trim);
  const floors = Math.max(1, Math.floor((h - 0.55) / 0.45));
  const bw = w * 0.44, bx = x + w * 0.5, bd = 0.2;
  B.box(bx, y + d, z + 0.5, bw, bd, h - 0.64, wall);
  B.box(bx - 0.03, y + d - 0.01, z + h - 0.14, bw + 0.06, bd + 0.05, 0.05, trim);
  for (let f = 0; f < floors; f++) {
    const zc = z + 0.5 + ((f + 0.5) * (h - 0.64)) / floors;
    B.window('y', bx + bw / 2, y + d + bd, zc, bw * 0.55, 0.24, { trim, box: f === 0 });
    B.window('y', x + w * 0.24, y + d, zc, 0.15, 0.24, { trim, shutters, hood, box: true });
  }
  B.window('y', bx + bw / 2, y + d + bd, z + 0.25, bw * 0.5, 0.18, { trim, hood: 'flat' });
  B.door('y', x + w * 0.24, y + d, z, { trim, doorColor: roof });
  for (const dx of [-0.19, 0.19]) planter(B, x + w * 0.24 + dx, y + d + 0.2, z, 0.55);
  B.windows(x, y, z, w, d, h, { faces: ['x'], ground: 0.5, rowH: 0.45, colW: 0.42, trim, shutters, hood, box: true });
  const rh = w * 0.42;
  B.gable(x, y, z + h, w, d, rh, roof, wall, 'y');
  B.disc('y', x + w / 2, y + d, z + h + rh * 0.38, 0.085, trim);
  B.withKind(glassKind(0.5), () => B.disc('y', x + w / 2, y + d + 0.01, z + h + rh * 0.38, 0.06, GLASS));
  B.box(x + w * 0.7, y + d * 0.3, z + h + rh * 0.35, 0.13, 0.13, rh * 0.85, C.brick);
  B.box(x + w * 0.7 - 0.02, y + d * 0.3 - 0.02, z + h + rh * 1.2, 0.17, 0.17, 0.04, trim);
  for (const dx of [0.03, 0.08]) B.cyl(x + w * 0.7 + dx, y + d * 0.3 + 0.065, z + h + rh * 1.24, 0.018, 0.06, '#c86a4c', 6);
  B.sphere(x + w / 2, y + d + 0.07, z + h + rh + 0.03, 0.03, '#e2b64a', 6);
}

// Shop: shopfront with mullions, striped awning, blank sign with brackets,
// potted plants at the door; above, hooded windows with flower boxes, a
// balcony, a dentilled cornice; on the roof a tank, garden or fairy lights.
export function shop(B, r, { x, y, z, w, d, h, wall, awning = '#d9534f', sign = '#3f7fae', tank = false, balconies = true, trim = TRIM }) {
  B.box(x, y, z, w, d, h, wall);
  B.pilasters(x, y, z, w, d, h, trim, 0.06);
  B.box(x + 0.08, y + d - 0.005, z + 0.02, w - 0.16, 0.035, 0.34, trim);
  B.withKind(glassKind(0.02 + r() * 0.1), () => B.box(x + 0.11, y + d, z + 0.04, w - 0.22, 0.04, 0.29, GLASS));
  for (let u = x + 0.11 + 0.28; u < x + w - 0.2; u += 0.28) B.box(u, y + d + 0.01, z + 0.04, 0.025, 0.04, 0.29, trim);
  B.awning('y', x + 0.05, x + w - 0.05, y + d, z + 0.46, 0.3, [awning, TRIM]);
  B.sign('y', x + w / 2, y + d, z + 0.49, Math.min(1.1, w * 0.62), 0.12, sign);
  for (const u of [x + 0.12, x + w - 0.16]) { B.box(u, y + d + 0.01, z + 0.52, 0.03, 0.08, 0.02, IRON); }
  planter(B, x + 0.1, y + d + 0.42, z, 0.6); planter(B, x + w - 0.1, y + d + 0.42, z, 0.6);
  B.windows(x, y, z, w, d, 0.6, { faces: ['x'], ground: 0.1, rowH: 0.45, colW: 0.4, trim, hood: 'flat' });
  B.band(x, y, z + 0.64, w, d, trim, 0.035, 0.02);
  const arch = r() < 0.4;
  B.windows(x, y, z + 0.67, w, d, h - 0.75, { ground: 0.06, rowH: 0.45, colW: 0.38, ww: 0.14, wh: 0.24, trim, arch, hood: arch ? 'arch' : (r() < 0.5 ? 'tri' : 'flat'), box: r() < 0.6, shutters: r() < 0.35 ? '#5f9c95' : undefined });
  if (balconies && h > 1.3) B.balcony('y', x + w * 0.2, x + w * 0.8, y + d, z + 0.72 + 0.45 * Math.floor((h - 1.2) / 0.45), trim);
  B.cornice(x, y, z + h - 0.08, w, d, trim);
  B.box(x, y, z + h + 0.02, w, 0.06, 0.08, wall); B.box(x, y, z + h + 0.02, 0.06, d, 0.08, wall);
  B.box(x, y + d - 0.06, z + h + 0.02, w, 0.06, 0.08, wall); B.box(x + w - 0.06, y, z + h + 0.02, 0.06, d, 0.08, wall);
  const k = r();
  if (tank) waterTank(B, x + w * 0.35, y + d * 0.4, z + h);
  else if (k < 0.45) roofGarden(B, r, x + 0.06, y + 0.06, z + h + 0.02, w - 0.12, d - 0.12);
  else roofClutter(B, r, x + 0.06, y + 0.06, z + h, w - 0.12, d - 0.12, 3);
  if (r() < 0.5) roofLights(B, x, y, z + h + 0.08, w, d);
}

// Office tower: lobby canopy, ribbon windows with mullions (lit at night),
// set-back crown with a lit band, roof plant, mast.
export function office(B, { x, y, z, w, d, h, wall = '#eef0f2', glass = '#6f9ccf', crown = true }, r) {
  B.box(x, y, z, w, d, h, wall);
  B.withKind(glassKind(0.05), () => B.box(x + 0.06, y + d - 0.005, z + 0.04, w - 0.12, 0.04, 0.34, GLASS));
  B.box(x + w * 0.25, y + d, z + 0.38, w * 0.5, 0.28, 0.035, TRIM);
  for (const u of [x + w * 0.27, x + w * 0.73 - 0.03]) B.box(u, y + d + 0.24, z, 0.03, 0.03, 0.38, IRON);
  let row = 0;
  for (let zb = z + 0.48; zb < z + h - 0.3; zb += 0.34, row++) {
    const lit = (u) => glassKind(((Math.sin(u * 31.7 + row * 7.1) * 43758.5) % 1 + 1) % 1);
    B.withKind(lit(x + y), () => B.box(x + 0.06, y + d - 0.005, zb, w - 0.12, 0.035, 0.19, glass));
    B.withKind(lit(x - y + 3), () => B.box(x + w - 0.005, y + 0.06, zb, 0.035, d - 0.12, 0.19, glass));
    for (let u = x + 0.3; u < x + w - 0.1; u += 0.3) B.box(u, y + d + 0.02, zb, 0.02, 0.02, 0.19, wall);
    for (let u = y + 0.3; u < y + d - 0.1; u += 0.3) B.box(x + w + 0.02, u, zb, 0.02, 0.02, 0.19, wall);
    B.lights.push([x + w / 2, y + d + 0.05, zb + 0.1], [x + w + 0.05, y + d / 2, zb + 0.1]);
  }
  if (crown) {
    B.band(x, y, z + h - 0.04, w, d, wall, 0.06, 0.04);
    B.box(x + w * 0.2, y + d * 0.2, z + h, w * 0.6, d * 0.6, 0.3, wall);
    B.withKind(KIND.lamp, () => B.box(x + w * 0.2 + 0.05, y + d * 0.8 - 0.005, z + h + 0.08, w * 0.6 - 0.1, 0.03, 0.08, '#f4dc94'));
    B.withKind(KIND.lamp, () => B.box(x + w * 0.8 - 0.005, y + d * 0.2 + 0.05, z + h + 0.08, 0.03, d * 0.6 - 0.1, 0.08, '#f4dc94'));
    B.cyl(x + w * 0.5, y + d * 0.5, z + h + 0.3, 0.025, 0.55, IRON, 6);
    B.withKind(KIND.lamp, () => B.sphere(x + w * 0.5, y + d * 0.5, z + h + 0.86, 0.035, '#d9534f', 6));
    if (r) roofClutter(B, r, x + 0.08, y + 0.08, z + h + 0.06, w * 0.2, d - 0.16, 2);
  }
}

// Apartment block: pilasters, hooded windows, flower boxes, side balconies
// with plants, cornice, water tank and a roof garden.
export function apartment(B, r, { x, y, z, w, d, h, wall, trim = TRIM }) {
  B.box(x, y, z, w, d, h, wall);
  B.pilasters(x, y, z, w, d, h, trim);
  const hood = r() < 0.5 ? 'flat' : 'tri';
  B.windows(x, y, z, w, d, h, { rowH: 0.45, colW: 0.36, door: true, doorAt: 0.5, trim, hood, box: r() < 0.5, shutters: r() < 0.5 ? '#5f9c95' : undefined });
  for (let zb = z + 0.46; zb < z + h - 0.4; zb += 0.9) {
    B.band(x, y, zb, w, d, trim, 0.03, 0.02);
    B.balcony('x', y + d * 0.25, y + d * 0.75, x + w, zb + 0.03, trim);
    B.ico(x + w + 0.1, y + d * 0.3, zb + 0.12, 0.06, r() < 0.5 ? '#e88fb4' : C.leaf);
  }
  planter(B, x + w * 0.5 - 0.22, y + d + 0.2, z, 0.6); planter(B, x + w * 0.5 + 0.22, y + d + 0.2, z, 0.6);
  B.cornice(x, y, z + h - 0.08, w, d, trim);
  waterTank(B, x + w * 0.65, y + d * 0.3, z + h + 0.02, 0.9);
  roofGarden(B, r, x + 0.08, y + d * 0.45, z + h + 0.02, w * 0.5, d * 0.5);
}

// Villa: two storeys under a hip roof, a pillared veranda across the front
// with a balcony on top, hooded windows and shutters, garden planters.
export function villa(B, r, { x, y, z, w, d, h, wall, roof = '#c86a4c', trim = TRIM }) {
  const vd = 0.42; // veranda depth, inside the footprint
  B.box(x, y, z, w, d - vd, h, wall);
  B.pilasters(x, y, z, w, d - vd, h, trim);
  B.band(x, y, z + h * 0.5, w, d - vd, trim, 0.04, 0.03);
  B.windows(x, y, z, w, d - vd, h, { faces: ['x'], rowH: h / 2, colW: 0.45, ww: 0.16, wh: 0.26, trim, hood: 'arch', arch: true, shutters: '#5f9c95', box: true });
  for (const f of [0, 1]) for (const u of [0.22, 0.78]) B.window('y', x + w * u, y + d - vd, z + h * (0.25 + 0.5 * f), 0.16, 0.26, { trim, hood: f ? 'tri' : 'flat', shutters: '#5f9c95', box: f === 1 });
  B.door('y', x + w * 0.5, y + d - vd, z, { trim, doorColor: '#7a4a36' });
  // Veranda: floor, columns, roof that doubles as a balcony.
  B.box(x - 0.04, y + d - vd, z, w + 0.08, vd, 0.06, '#e3d8c4');
  for (let i = 0; i < 5; i++) B.cyl(x + 0.08 + (i * (w - 0.16)) / 4, y + d - 0.07, z + 0.06, 0.035, h * 0.5 - 0.1, trim, 10);
  B.box(x - 0.04, y + d - vd, z + h * 0.5 - 0.04, w + 0.08, vd + 0.04, 0.05, trim);
  for (let u = x; u < x + w; u += 0.075) B.box(u, y + d + 0.01, z + h * 0.5 + 0.01, 0.014, 0.014, 0.12, trim);
  B.box(x - 0.04, y + d + 0.005, z + h * 0.5 + 0.13, w + 0.08, 0.025, 0.02, trim);
  B.cornice(x, y, z + h - 0.06, w, d - vd, trim);
  B.withKind(KIND.roof, () => B.pyramid(x - 0.1, y - 0.1, z + h + 0.03, w + 0.2, d - vd + 0.2, Math.min(w, d) * 0.35, roof));
  B.box(x + w * 0.7, y + 0.2, z + h + 0.1, 0.13, 0.13, Math.min(w, d) * 0.38, C.brick);
  for (const u of [0.15, 0.85]) planter(B, x + w * u, y + d + 0.18, z, 0.7);
  B.sphere(x + w / 2, y + (d - vd) / 2, z + h + 0.03 + Math.min(w, d) * 0.35, 0.035, '#e2b64a', 6);
}

// Square clock tower: arched windows, clock faces, open belfry, pyramid roof.
export function clockTower(B, { x, y, z, s = 0.9, h = 2.6, wall = '#f3ece0', roof = '#5f9c95', trim = TRIM }) {
  B.box(x - 0.06, y - 0.06, z, s + 0.12, s + 0.12, 0.3, '#e3d8c4');
  B.box(x, y, z, s, s, h, wall);
  for (const zz of [0.3, h * 0.45, h - 0.75]) B.band(x, y, z + zz, s, s, trim, 0.04, 0.03);
  B.window('y', x + s / 2, y + s, z + h * 0.3, 0.16, 0.3, { arch: true, trim });
  B.window('x', y + s / 2, x + s, z + h * 0.3, 0.16, 0.3, { arch: true, trim });
  B.clock('y', x + s / 2, y + s, z + h - 0.42, s * 0.28);
  B.clock('x', y + s / 2, x + s, z + h - 0.42, s * 0.28);
  // Belfry: posts with dark openings between.
  const bz = z + h;
  B.box(x + 0.08, y + 0.08, bz, s - 0.16, s - 0.16, 0.42, '#3a3340');
  for (const [px, py] of [[x, y], [x + s - 0.1, y], [x, y + s - 0.1], [x + s - 0.1, y + s - 0.1]]) B.box(px, py, bz, 0.1, 0.1, 0.42, wall);
  B.band(x, y, bz + 0.42, s, s, trim, 0.06, 0.05);
  B.pyramid(x - 0.04, y - 0.04, bz + 0.48, s + 0.08, s + 0.08, 0.6, roof);
  B.cyl(x + s / 2, y + s / 2, bz + 1.08, 0.015, 0.25, IRON, 6);
  B.box(x + s / 2, y + s / 2 - 0.01, bz + 1.2, 0.2, 0.02, 0.12, '#d9534f');
}

export function lighthouse(B, x, y, z) {
  B.cyl(x, y, z, 0.42, 0.12, '#e3d8c4', 14);
  B.cyl(x, y, z + 0.12, 0.3, 1.7, TRIM, 14, 0.21);
  B.cyl(x, y, z + 0.55, 0.285, 0.24, '#d9534f', 14, 0.265);
  B.cyl(x, y, z + 1.15, 0.25, 0.24, '#d9534f', 14, 0.23);
  B.window('y', x, y + 0.27, z + 0.9, 0.08, 0.16, { arch: true });
  B.cyl(x, y, z + 1.82, 0.3, 0.05, IRON, 14);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; B.box(x + Math.cos(a) * 0.27 - 0.01, y + Math.sin(a) * 0.27 - 0.01, z + 1.87, 0.02, 0.02, 0.12, IRON); }
  B.withKind(KIND.lamp, () => B.cyl(x, y, z + 1.87, 0.17, 0.24, '#f4dc94', 10));
  B.cone(x, y, z + 2.11, 0.24, 0.24, '#d9534f', 12);
  B.sphere(x, y, z + 2.37, 0.04, IRON, 6);
  B.lights.push([x, y, z + 2]);
}

// Round open pavilion: steps, columns, dome.
export function pavilion(B, x, y, z, r = 0.6, roof = '#5f9c95') {
  B.cyl(x, y, z, r + 0.12, 0.08, '#e3d8c4', 18);
  B.cyl(x, y, z + 0.08, r + 0.02, 0.06, '#efe6d4', 18);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; B.cyl(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, z + 0.14, 0.04, 0.62, TRIM, 8); }
  B.cyl(x, y, z + 0.76, r + 0.04, 0.1, TRIM, 18);
  B.dome(x, y, z + 0.86, r, r * 0.75, roof);
  B.sphere(x, y, z + 0.88 + r * 0.75, 0.05, '#e2b64a', 6);
}

export function pier(B, x, y, z, w, d, deckZ = 0.28) {
  B.box(x, y, z + deckZ - 0.05, w, d, 0.05, '#c9a476');
  for (let u = x + 0.05; u < x + w; u += 0.5) for (const v of [y + 0.03, y + d - 0.07]) B.cyl(u, v, z, 0.035, deckZ + 0.08, '#8a6a45', 6);
}

// ---- more detail ------------------------------------------------------------------

// Roof clutter: AC units, vents, aerials, skylights, potted plants.
export function roofClutter(B, r, x, y, z, w, d, n = 3) {
  for (let i = 0; i < n; i++) {
    const px = x + 0.15 + r() * Math.max(0.01, w - 0.45), py = y + 0.15 + r() * Math.max(0.01, d - 0.45), k = r();
    if (k < 0.3) { B.box(px, py, z, 0.2, 0.15, 0.13, '#cfcac2'); B.disc('y', px + 0.1, py + 0.15, z + 0.065, 0.045, '#9a948c', 0.01); }
    else if (k < 0.5) { B.cyl(px, py, z, 0.04, 0.16, '#b9b3aa', 8); B.cyl(px, py, z + 0.16, 0.06, 0.03, '#9a948c', 8); }
    else if (k < 0.65) { B.cyl(px, py, z, 0.012, 0.42, IRON, 4); B.box(px - 0.1, py - 0.006, z + 0.34, 0.2, 0.012, 0.012, IRON); B.box(px - 0.06, py - 0.006, z + 0.26, 0.12, 0.012, 0.012, IRON); }
    else if (k < 0.8) { B.box(px, py, z, 0.26, 0.2, 0.06, TRIM); B.box(px + 0.03, py + 0.03, z + 0.06, 0.2, 0.14, 0.03, '#8fb3d9'); }
    else { B.box(px, py, z, 0.12, 0.12, 0.08, C.terracotta); B.ico(px + 0.06, py + 0.06, z + 0.13, 0.08, C.leaf); }
  }
}

// An arc of columns carrying a beam (rotundas, colonnades).
export function colonnade(B, cx, cy, z, R, a0, a1, n, h = 0.75, color = TRIM) {
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
    B.box(x - 0.07, y - 0.07, z, 0.14, 0.14, 0.06, '#e3d8c4');
    B.cyl(x, y, z + 0.06, 0.045, h, color, 8);
    B.box(x - 0.065, y - 0.065, z + 0.06 + h, 0.13, 0.13, 0.04, color);
    if (prev) {
      const dx = x - prev[0], dy = y - prev[1], len = Math.hypot(dx, dy);
      B.push(B.at(new THREE.BoxGeometry(len + 0.1, 0.1, 0.14).rotateY(Math.atan2(-dy, dx)), (x + prev[0]) / 2, (y + prev[1]) / 2, z + 0.15 + h), color);
    }
    prev = [x, y];
  }
}

// Red-and-white lattice radio mast.
export function latticeTower(B, x, y, z, h = 3.2) {
  const levels = 9;
  for (let i = 0; i < levels; i++) {
    const t0 = i / levels, t1 = (i + 1) / levels, s0 = 0.6 * (1 - t0 * 0.8), s1 = 0.6 * (1 - t1 * 0.8);
    const z0 = z + h * t0, z1 = z + h * t1, col = i % 2 ? TRIM : '#d9534f';
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      B.push(B.at(new THREE.CylinderGeometry(0.018, 0.022, z1 - z0, 4), x + dx * (s0 + s1) / 4, y + dy * (s0 + s1) / 4, (z0 + z1) / 2), col);
    }
    B.box(x - s1 / 2, y - s1 / 2, z1 - 0.02, s1, 0.025, 0.025, col);
    B.box(x - s1 / 2, y + s1 / 2 - 0.025, z1 - 0.02, s1, 0.025, 0.025, col);
    B.box(x - s1 / 2, y - s1 / 2, z1 - 0.02, 0.025, s1, 0.025, col);
    B.box(x + s1 / 2 - 0.025, y - s1 / 2, z1 - 0.02, 0.025, s1, 0.025, col);
  }
  B.cyl(x, y, z + h, 0.02, 0.6, '#d9534f', 5);
  B.sphere(x, y, z + h + 0.62, 0.04, '#d9534f', 6);
}

export function floodlight(B, x, y, z, h = 2.4) {
  B.cyl(x, y, z, 0.035, h, IRON, 6);
  B.box(x - 0.2, y - 0.04, z + h, 0.4, 0.08, 0.26, IRON);
  B.withKind(KIND.lamp, () => { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) B.box(x - 0.17 + i * 0.12, y + 0.035, z + h + 0.03 + j * 0.11, 0.1, 0.015, 0.09, '#f4dc94'); });
  B.lights.push([x, y, z + h + 0.13]);
}

export function picnic(B, r, x, y, z, a = '#d9534f', b = TRIM) {
  for (let i = 0; i < 4; i++) B.flat([[x + i * 0.11, y], [x + i * 0.11 + 0.11, y], [x + i * 0.11 + 0.11, y + 0.36], [x + i * 0.11, y + 0.36]], z + 0.006, i % 2 ? b : a);
  B.box(x + 0.3, y + 0.05, z, 0.1, 0.08, 0.07, '#b07d55');
}

export function laundry(B, x0, y0, x1, y1, z, r) {
  B.cyl(x0, y0, z, 0.012, 0.42, IRON, 4); B.cyl(x1, y1, z, 0.012, 0.42, IRON, 4);
  const n = 6, cols = ['#d9534f', '#3f7fae', TRIM, '#e8c33a', '#5f9c95', '#e88fb4'];
  for (let i = 1; i < n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    const along = Math.abs(x1 - x0) > Math.abs(y1 - y0);
    B.box(x - (along ? 0.05 : 0.004), y - (along ? 0.004 : 0.05), z + 0.26 - (r() * 0.06), along ? 0.1 : 0.008, along ? 0.008 : 0.1, 0.12, cols[i % cols.length]);
  }
}

// Little shed / kiosk with an awning: piers, parks, markets.
export function shed(B, { x, y, z, w = 0.8, d = 0.7, h = 0.55, wall = TRIM, roof = '#d9534f', awning = ['#d9534f', TRIM], axis = 'x' }) {
  B.box(x, y, z, w, d, h, wall);
  B.box(x + 0.1, y + d - 0.005, z + 0.18, w - 0.2, 0.04, 0.24, GLASS);
  B.window('x', y + d / 2, x + w, z + h * 0.55, 0.14, 0.18);
  B.awning('y', x + 0.04, x + w - 0.04, y + d, z + h - 0.04, 0.22, awning, 0.09);
  B.gable(x, y, z + h, w, d, 0.28, roof, wall, axis);
}

export function umbrellaTable(B, x, y, z, color = '#d9534f') {
  B.cyl(x, y, z, 0.1, 0.16, TRIM, 10);
  B.cyl(x, y, z, 0.012, 0.5, IRON, 4);
  B.cone(x, y, z + 0.42, 0.3, 0.12, color, 8);
}

// A bicycle standing on its wheels, along x or y.
export function bicycle(B, x, y, z, color = '#2f6fb3', axis = 'x') {
  const R = 0.075, L = 0.12, rot = axis === 'x' ? 0 : Math.PI / 2;
  const put = (g, d, h, c) => { g.rotateY(rot); B.push(B.at(g, axis === 'x' ? x + d : x, axis === 'x' ? y : y - d, z + h), c); };
  for (const d of [-L, L]) put(new THREE.TorusGeometry(R, 0.011, 4, 14), d, R, '#2f2b2c');
  put(new THREE.BoxGeometry(L * 1.7, 0.016, 0.016), 0.01, R + 0.07, color);                                  // top tube
  put(new THREE.BoxGeometry(L * 1.6, 0.016, 0.016).rotateZ(-0.55), 0.0, R + 0.03, color);                    // down tube
  put(new THREE.BoxGeometry(0.014, 0.1, 0.014), -L * 0.55, R + 0.06, color);                                 // seat post
  put(new THREE.BoxGeometry(0.06, 0.018, 0.035), -L * 0.55, R + 0.115, '#2f2b2c');                           // saddle
  put(new THREE.BoxGeometry(0.014, 0.12, 0.014), L * 0.85, R + 0.07, color);                                 // fork
  put(new THREE.BoxGeometry(0.016, 0.016, 0.13), L * 0.85, R + 0.13, '#2f2b2c');                             // handlebar
}

export function statue(B, x, y, z) {
  B.box(x - 0.16, y - 0.16, z, 0.32, 0.32, 0.3, '#e3d8c4');
  B.cyl(x, y, z + 0.3, 0.06, 0.22, '#7f9a8c', 8);
  B.sphere(x, y, z + 0.58, 0.06, '#7f9a8c', 8);
}

export function planter(B, x, y, z, s = 1) {
  B.box(x - 0.14 * s, y - 0.14 * s, z, 0.28 * s, 0.28 * s, 0.14 * s, '#c86a4c');
  B.ico(x, y, z + 0.22 * s, 0.15 * s, C.leaf);
}

export function cart(B, x, y, z, color = '#e8c33a') {
  B.box(x, y, z + 0.08, 0.42, 0.24, 0.18, color);
  B.cyl(x + 0.08, y + 0.24, z, 0.06, 0.02, '#2b2527', 8); B.cyl(x + 0.34, y + 0.24, z, 0.06, 0.02, '#2b2527', 8);
  B.cyl(x + 0.21, y + 0.12, z + 0.26, 0.01, 0.3, IRON, 4);
  B.cone(x + 0.21, y + 0.12, z + 0.52, 0.26, 0.1, '#d9534f', 8);
}


// ---- Mumbai street life (usable by any city) ---------------------------------------------

// A sagging cable between two points (plan [x, y, z]).
export function cable(B, a, b, sag = 0.12, color = '#2f2b2c', n = 6) {
  let prev = a;
  for (let i = 1; i <= n; i++) {
    const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - Math.sin(t * Math.PI) * sag];
    const dx = p[0] - prev[0], dy = p[1] - prev[1], dz = p[2] - prev[2], len = Math.hypot(dx, dy, dz);
    const g = new THREE.CylinderGeometry(0.005, 0.005, len, 3);
    g.rotateX(Math.PI / 2); g.lookAt(new THREE.Vector3(dx, dz, dy));
    (B.noShadow ?? B).push(B.at(g, (p[0] + prev[0]) / 2, (p[1] + prev[1]) / 2, (p[2] + prev[2]) / 2), color, 1);
    prev = p;
  }
}

// Festive bunting: a string of little triangular flags.
export function bunting(B, a, b, sag = 0.15, cols = ['#d9534f', '#e8c33a', '#3f7fae', '#5e9a4a', '#e88fb4', '#f28c28']) {
  cable(B, a, b, sag, '#6b5a48');
  const n = Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.16));
  const along = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
  for (let i = 1; i < n; i++) {
    const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t - Math.sin(t * Math.PI) * sag;
    const g = new THREE.ConeGeometry(0.045, 0.09, 3).rotateZ(Math.PI).scale(1, 1, 0.15);
    if (!along) g.rotateY(Math.PI / 2);
    B.push(B.at(g, x, y, z - 0.05), cols[i % cols.length]);
  }
}

// Pavement hawker: a big square umbrella over a table of goods.
export function hawker(B, r, x, y, z, color = '#2f6fb3') {
  B.box(x - 0.2, y - 0.14, z, 0.4, 0.28, 0.16, '#b07d55');
  const goods = ['#f29a3a', '#9ccf5a', '#d9534f', '#e8c33a', '#f6f1e6'];
  for (let i = 0; i < 6; i++) B.sphere(x - 0.14 + (i % 3) * 0.14, y - 0.06 + Math.floor(i / 3) * 0.12, z + 0.19, 0.04, goods[Math.floor(r() * goods.length)], 6);
  B.cyl(x + 0.18, y + 0.12, z, 0.01, 0.62, IRON, 4);
  B.push(B.at(faceted(new THREE.ConeGeometry(0.42, 0.12, 4)).rotateY(Math.PI / 4), x + 0.05, y + 0.02, z + 0.62), color);
}

// Gulmohar: a low spreading umbrella canopy covered in flame-red blossom.
export function gulmohar(B, x, y, z, s = 1) {
  const seed = (x * 3.1 + y * 7.7) % 100, r = mulberry32(Math.floor(seed * 997) + 3);
  const th = 0.5 * s;
  B.cyl(x, y, z, 0.06 * s, th, '#6b4a2a', 7, 0.045 * s);
  for (const a of [0.4, 2.5, 4.4]) B.push(B.at(new THREE.CylinderGeometry(0.02 * s, 0.035 * s, 0.32 * s, 5).rotateZ(0.9).rotateY(a), x + Math.cos(a) * 0.1 * s, y - Math.sin(a) * 0.1 * s, z + th + 0.08 * s), '#6b4a2a');
  const top = z + th + 0.2 * s;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + r(), d = i ? 0.26 * s : 0; pushBlob(B, x + Math.cos(a) * d, y + Math.sin(a) * d, top + (i ? -0.03 : 0.04) * s, (i ? 0.2 : 0.26) * s, seed + i, '#5e8f3e', 0.55); }
  B.withKind(KIND.leaf, () => { for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = r() * 0.42 * s; B.ico(x + Math.cos(a) * d, y + Math.sin(a) * d, top + 0.1 * s + r() * 0.06 * s, (0.04 + r() * 0.03) * s, r() < 0.7 ? '#e5482f' : '#f28c28', 1); } });
}

// Banyan: thick trunk, a wide dark canopy and aerial roots hanging down.
export function banyan(B, x, y, z, s = 1) {
  const seed = (x * 5.7 + y * 2.3) % 100, r = mulberry32(Math.floor(seed * 991) + 5);
  B.cyl(x, y, z, 0.11 * s, 0.6 * s, '#7a5a3f', 9, 0.08 * s);
  const top = z + 0.62 * s;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + r(), d = i ? 0.38 * s : 0; pushBlob(B, x + Math.cos(a) * d, y + Math.sin(a) * d, top + 0.1 * s, (i ? 0.26 : 0.34) * s, seed + i * 2, '#3f6a34', 0.7); }
  for (let i = 0; i < 14; i++) { const a = r() * 6.283, d = (0.2 + r() * 0.45) * s, l = (0.25 + r() * 0.35) * s; B.cyl(x + Math.cos(a) * d, y + Math.sin(a) * d, top - l, 0.008 * s, l, '#8a6a4a', 3); }
}

// Rain tree: a tall trunk forking into a very wide, flat umbrella canopy that
// arches out over the road (Bengaluru's avenues are roofed with them).
export function rainTree(B, x, y, z, s = 1) {
  const seed = (x * 3.17 + y * 5.71) % 100, r = mulberry32(Math.floor(seed * 997) + 3);
  const th = (0.95 + r() * 0.25) * s;
  B.cyl(x, y, z, 0.07 * s, th, C.trunk, 8, 0.05 * s);
  for (const a of [0.3, 2.4, 4.3]) B.push(B.at(new THREE.CylinderGeometry(0.02 * s, 0.035 * s, 0.45 * s, 5).rotateZ(1.0).rotateY(a), x + Math.cos(a) * 0.15 * s, y - Math.sin(a) * 0.15 * s, z + th + 0.05 * s), C.trunk);
  const top = z + th + 0.22 * s;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283 + r(), d = i ? (0.42 + r() * 0.12) * s : 0;
    pushBlob(B, x + Math.cos(a) * d, y + Math.sin(a) * d, top + (i ? -0.04 : 0.06) * s, (i ? 0.3 : 0.38) * s, seed + i * 1.7, i % 2 ? '#5e8f45' : '#6f9e50', 0.45);
  }
}

// A flowering tree: a leafy crown dotted (and topped) with blossom —
// purple jacaranda or pink tabebuia.
export function bloomTree(B, x, y, z, s = 1, bloom = '#9b7fd4') {
  const seed = (x * 9.31 + y * 2.17) % 100, r = mulberry32(Math.floor(seed * 991) + 5);
  const th = (0.6 + r() * 0.2) * s;
  B.cyl(x, y, z, 0.05 * s, th, C.trunk, 7, 0.035 * s);
  const top = z + th + 0.15 * s;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283 + r(), d = i ? 0.2 * s : 0;
    pushBlob(B, x + Math.cos(a) * d, y + Math.sin(a) * d, top + (i ? -0.02 : 0.08) * s, (i ? 0.2 : 0.26) * s, seed + i * 2.3, i % 2 ? bloom : shade(bloom, -0.08), 0.75);
  }
  pushBlob(B, x - 0.08 * s, y + 0.06 * s, top - 0.06 * s, 0.16 * s, seed + 11, '#6f9e50', 0.75);
  B.withKind(KIND.leaf, () => { for (let i = 0; i < 18; i++) { const a = r() * 6.283, d = r() * 0.3 * s; B.ico(x + Math.cos(a) * d, y + Math.sin(a) * d, top + 0.14 * s + r() * 0.06 * s, (0.035 + r() * 0.025) * s, shade(bloom, 0.12), 1); } });
}

// A clump of bamboo: slim green canes with leafy tufts.
export function bamboo(B, x, y, z, s = 1) {
  const seed = (x * 4.1 + y * 6.7) % 100, r = mulberry32(Math.floor(seed * 983) + 9);
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.283, d = r() * 0.16 * s, h = (1.0 + r() * 0.6) * s;
    B.push(B.at(new THREE.CylinderGeometry(0.014 * s, 0.018 * s, h, 5).rotateZ((r() - 0.5) * 0.25).rotateX((r() - 0.5) * 0.25), x + Math.cos(a) * d, y + Math.sin(a) * d, z + h / 2), '#8aa84e');
  }
  for (let i = 0; i < 4; i++) pushBlob(B, x + (r() - 0.5) * 0.3 * s, y + (r() - 0.5) * 0.3 * s, z + (1.1 + r() * 0.5) * s, (0.14 + r() * 0.06) * s, seed + i, '#7fae5c', 1.3);
}
