// District generators: fill a tile with buildings, props, people and the
// things those people are doing. Every city reuses these for its filler
// districts and around its landmarks. Coordinates are plan units (tile = 8).
//
// Layout rules, from the reference:
//  - few, generous buildings with real gaps between them (breathing space)
//  - tall things at the back (low x, low y), open courts and plazas at the
//    front (high x, high y), so nothing tall hides the life in front of it
//  - people get something to do that fits the place

import * as P from './props.js';
import * as A from './activities.js';
import { rect, ellipse, ribbon, smooth, KIND } from './build.js';
import { PALETTE as C } from './palette.js';
import { DETAIL } from './world.js';
import { PathMover, makeBoat, makeSailboat, randomLook } from './movers.js';

import { PASTELS, ROOFS, AWNINGS, SIGNS } from './palette-sets.js';
import { place } from './assets.js';
export { PASTELS, ROOFS, AWNINGS, SIGNS };
const OFFICE_WALLS = ['#eef0f2', '#f3ece0', '#dfe6ea', '#f1e6d2', '#e6e9ee'];
const GLASSES = ['#6f9ccf', '#8fb3d9', '#5f8fc9', '#7fa6cf'];

const pickR = (r, a) => a[Math.floor(r() * a.length)];
const GAP = 0.62; // between neighbouring buildings
const LOT = { townhouse: [1.65, 2.0], shop: [1.9, 2.5], apartment: [2.3, 2.9], office: [2.2, 2.8], villa: [2.3, 2.8] };

function L(t) {
  const r = t.ctx.r;
  return { B: t.B, W: t.W, crowd: t.crowd, r, z: t.h, ox: t.x, oy: t.y, pick: a => pickR(r, a) };
}

// ---- buildings in rows -------------------------------------------------------------

// Buildings come from the asset catalogue (assets.js).
export function building(t, style, x, y, w, d, o = {}) {
  const { r, z } = L(t);
  place(t, 'building.' + style, x, y, { w, d, ...o });
  if (style !== 'office' && r() < 0.6) t.crowd.stand(x + w * 0.62 + (r() - 0.5) * 0.15, y + d + 0.6, 0, 1, z, 'stand', { role: 'worker' });
}

// Buildings side by side along x (fronts face +y). style: name or () => name.
export function row(t, style, x0, x1, y, d, o = {}) {
  const { r } = L(t);
  let x = x0;
  while (x1 - x > 1.4) {
    const s = typeof style === 'function' ? style() : style, [a, b] = LOT[s];
    const lw = Math.min(x1 - x, a + r() * (b - a));
    building(t, s, x, y, lw - GAP, d, o);
    x += lw;
  }
}

// Buildings stacked along y (a column at the back-left of a tile).
export function column(t, style, y0, y1, x, w, o = {}) {
  const { r } = L(t);
  let y = y0;
  while (y1 - y > 1.4) {
    const s = typeof style === 'function' ? style() : style, [a, b] = LOT[s];
    const ld = Math.min(y1 - y, a + r() * (b - a));
    building(t, s, x, y, w, ld - GAP - 0.25, o);
    y += ld;
  }
}

// ---- edges, courts, crowds -----------------------------------------------------------

// Front pavements: lamps and trees along the two edges facing the camera,
// people walking both ways, a jogger and a dog walker now and then.
export function edging(t, { trees = true } = {}) {
  const { B, r, z, ox, oy, crowd } = L(t);
  const fy = oy + t.d - 0.22, fx = ox + t.w - 0.22;
  for (let u = 0.5; u < t.w - 0.3; u += 1.6) {
    P.lamp(B, ox + u, fy, z);
    if (trees) (t.ctx.tree ?? P.tree)(B, ox + u + 0.8, fy - 0.02, z, 0.95 + r() * 0.2);
  }
  for (let u = 0.5; u < t.d - 1.0; u += 1.6) {
    P.lamp(B, fx, oy + u, z);
    if (trees) (t.ctx.tree ?? P.tree)(B, fx - 0.02, oy + u + 0.8, z, 0.95 + r() * 0.2);
  }
  const ya = fy - 0.36, yb = fy - 0.56, xa = fx - 0.36, xb = fx - 0.56;
  const along = i => (i % 2 ? [[ox + 0.3, ya], [ox + t.w - 0.7, ya]] : [[ox + t.w - 0.7, yb], [ox + 0.3, yb]]);
  const down = i => (i % 2 ? [[xa, oy + 0.3], [xa, oy + t.d - 0.7]] : [[xb, oy + t.d - 0.7], [xb, oy + 0.3]]);
  for (let i = 0; i < 4; i++) crowd.walk(along(i), z, { role: i < 2 ? 'commuter' : 'walker', speed: i < 2 ? 0.42 : undefined });
  for (let i = 0; i < 3; i++) crowd.walk(down(i), z, { role: i === 0 ? 'commuter' : 'walker' });
  // Kids heading to school in the morning, a family out in the evening.
  const sp = 0.3, off = r();
  crowd.walk(along(1), z, { role: 'student', kid: true, speed: sp, offset: off });
  crowd.walk(along(1), z, { role: 'student', kid: true, speed: sp, offset: (off + 0.03) % 1 });
  A.family(t, down(0), z);
  crowd.walk([[ox + 0.3, ya], [ox + t.w - 0.7, ya]], z, { speed: 0.85 });
  if (r() < 0.7) A.dogWalk(t, [[xb, oy + t.d - 0.7], [xb, oy + 0.3]], z);
}

function scatter(r, x0, y0, x1, y1, step, fn) {
  for (let y = y0 + step / 2; y < y1 - step / 2 + 1e-6; y += step)
    for (let x = x0 + step / 2; x < x1 - step / 2 + 1e-6; x += step)
      fn(x + (r() - 0.5) * step * 0.2, y + (r() - 0.5) * step * 0.2);
}

// Fill an open rectangle with a themed mix of props and people.
// theme: 'plaza' | 'market' | 'garden' | 'yard'
export function court(t, x0, y0, x1, y1, theme = 'plaza') {
  const { B, r, z, crowd, pick } = L(t);
  if (theme === 'plaza') B.flat(rect(x0, y0, x1 - x0, y1 - y0), z + 0.004, '#e6dccb', [], KIND.paving);
  if (theme === 'garden' || theme === 'yard') B.flat(rect(x0, y0, x1 - x0, y1 - y0), z + 0.004, '#a9cf86', [], KIND.grass);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (theme === 'plaza' && x1 - x0 > 3 && y1 - y0 > 2.2) {
    B.cyl(cx, cy, z, 0.6, 0.15, '#e3d8c4', 22);
    t.W.flat(ellipse(cx, cy, 0.52, 0.52, 24), z + 0.155, '#000');
    B.cyl(cx, cy, z, 0.07, 0.45, '#efe6d4', 10); B.sphere(cx, cy, z + 0.48, 0.08, '#efe6d4', 12);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + r(); crowd.sit(cx + Math.cos(a) * 0.64, cy + Math.sin(a) * 0.64, Math.cos(a), Math.sin(a), z + 0.15); }
  }
  const nearCentre = (x, y) => theme === 'plaza' && Math.hypot(x - cx, y - cy) < 1.05;
  let catchDone = false;
  scatter(r, x0, y0, x1, y1, theme === 'market' ? 1.5 : 1.25, (x, y) => {
    if (nearCentre(x, y)) return;
    const k = r();
    if (theme === 'market') {
      if (k < 0.6) {
        P.stall(B, x - 0.3, y - 0.2, z, pick(AWNINGS));
        crowd.stand(x, y - 0.36, 0, 1, z, 'stand', { role: 'vendor' });          // behind the counter
        crowd.stand(x - 0.1, y + 0.46, 0, -1, z, 'stand', { role: 'shopper' });
        if (r() < 0.6) crowd.stand(x + 0.22, y + 0.52, -0.3, -1, z, 'stand', { role: 'shopper' });
      } else if (k < 0.75) { P.cart(B, x - 0.2, y - 0.12, z, pick(['#e8c33a', '#5f9c95', '#d9534f'])); crowd.stand(x - 0.32, y, 1, 0, z, 'stand', { role: 'vendor' }); }
      else if (k < 0.9) crowd.cluster(x, y, 3 + Math.floor(r() * 2), z, 0.24, 'nightout');
    } else if (theme === 'plaza') {
      if (k < 0.18) { P.bench(B, x, y, z, 'x'); crowd.sit(x - 0.1, y + 0.02, 0, 1, z + 0.11, r() < 0.3 ? 'read' : 'sit'); if (r() < 0.5) crowd.sit(x + 0.11, y + 0.02, 0, 1, z + 0.11); }
      else if (k < 0.36) { P.umbrellaTable(B, x, y, z, pick(AWNINGS)); crowd.sit(x - 0.24, y, 1, 0, z + 0.1, 'sit', { role: 'diner' }); crowd.sit(x + 0.24, y, -1, 0, z + 0.1, 'sit', { role: 'diner' }); }
      else if (k < 0.48) P.planter(B, x, y, z, 1.4);
      else if (k < 0.55) P.statue(B, x, y, z);
      else if (k < 0.65 && !t.hasChai) { A.chaiStall(t, x, y, z, 3); t.hasChai = true; }
      else if (k < 0.8) crowd.cluster(x, y, 3, z, 0.22, r() < 0.5 ? 'nightout' : 'chatter');
    } else if (theme === 'garden') {
      if (k < 0.3) P.tree(B, x, y, z, 0.95 + r() * 0.3);
      else if (k < 0.42) P.flowerBed(B, r, x - 0.35, y - 0.2, z, 0.7, 0.4);
      else if (k < 0.55) { P.bench(B, x, y, z, 'x'); crowd.sit(x, y + 0.02, 0, 1, z + 0.11, 'read'); }
      else if (k < 0.65) { P.picnic(B, r, x - 0.2, y - 0.18, z, pick(AWNINGS)); crowd.sit(x - 0.05, y + 0.25, 0, -1, z + 0.03); crowd.sit(x + 0.15, y - 0.25, 0, 1, z + 0.03); }
      else if (k < 0.72) P.bush(B, x, y, z, 1.2);
      else if (k < 0.8) crowd.cluster(x, y, 2 + Math.floor(r() * 2), z);
    } else if (theme === 'yard') {
      if (k < 0.22) P.tree(B, x, y, z, 0.95 + r() * 0.25);
      else if (k < 0.36) P.laundry(B, x - 0.35, y, x + 0.35, y, z, r);
      else if (k < 0.48 && !catchDone && x + 1.4 < x1) { A.playCatch(t, x - 0.1, y, x + 1.2, y + 0.2, z); catchDone = true; }
      else if (k < 0.58) { P.bench(B, x, y, z, 'x'); crowd.sit(x, y + 0.02, 0, 1, z + 0.11); }
      else if (k < 0.66) P.bush(B, x, y, z);
      else if (k < 0.8) crowd.cluster(x, y, 3, z, 0.25);
    }
  });
  // People crossing (anyone whose line hits something is dropped at build time).
  const n = Math.round(((x1 - x0) * (y1 - y0)) / 1.4);
  for (let i = 0; i < n; i++) {
    const a = [x0 + 0.15 + r() * (x1 - x0 - 0.3), y0 + 0.15], b = [x0 + 0.15 + r() * (x1 - x0 - 0.3), y1 - 0.15];
    const c = [x0 + 0.15, y0 + 0.15 + r() * (y1 - y0 - 0.3)], d = [x1 - 0.15, y0 + 0.15 + r() * (y1 - y0 - 0.3)];
    crowd.walk(i % 2 ? [a, b] : [c, d], z);
  }
}

// ---- whole-tile districts -----------------------------------------------------------

export function downtown(t) {
  const { ox, oy } = L(t);
  t.B.slab(t.x, t.y, t.w, t.d, t.h, '#ece7dd', '#d9d2c4', 0, KIND.paving);
  row(t, 'office', ox + 0.3, ox + t.w - 0.3, oy + 0.3, 1.8);
  column(t, 'office', oy + 2.75, oy + 5.4, ox + 0.3, 1.7, { h: 2.6 });
  row(t, 'shop', ox + 2.8, ox + t.w - 0.3, oy + 2.75, 1.25);
  court(t, ox + 2.6, oy + 4.75, ox + t.w - 0.75, oy + t.d - 0.85, 'plaza');
  court(t, ox + 0.3, oy + 5.9, ox + 2.4, oy + t.d - 0.85, 'garden');
  edging(t);
}

export function residential(t) {
  const { ox, oy, r } = L(t);
  t.B.slab(t.x, t.y, t.w, t.d, t.h, '#ebe2d2', C.earth);
  row(t, 'apartment', ox + 0.3, ox + t.w - 0.3, oy + 0.3, 1.7);
  column(t, () => (r() < 0.5 ? 'villa' : 'apartment'), oy + 2.6, oy + t.d - 0.8, ox + 0.3, 1.9);
  court(t, ox + 2.4, oy + 2.75, ox + t.w - 0.75, oy + t.d - 0.85, 'yard');
  edging(t, { trees: false });
}

export function oldTown(t) {
  const { ox, oy } = L(t);
  t.B.slab(t.x, t.y, t.w, t.d, t.h, '#ebdfc8', C.earth);
  row(t, 'townhouse', ox + 0.3, ox + t.w - 0.3, oy + 0.3, 1.45);
  row(t, 'townhouse', ox + 2.4, ox + t.w - 0.3, oy + 2.55, 1.45);
  column(t, 'shop', oy + 2.55, oy + t.d - 0.8, ox + 0.3, 1.45);
  court(t, ox + 2.3, oy + 4.95, ox + t.w - 0.75, oy + t.d - 0.85, 'plaza');
  edging(t);
}

export function marketSquare(t, { tower = true } = {}) {
  const { B, ox, oy, z, crowd } = L(t);
  B.slab(t.x, t.y, t.w, t.d, t.h, '#efe3cc', C.earth, 0, KIND.paving);
  if (tower) P.clockTower(B, { x: ox + 0.35, y: oy + 0.35, z, s: 1.05, h: 3.1 });
  row(t, 'shop', ox + (tower ? 1.8 : 0.3), ox + t.w - 0.3, oy + 0.3, 1.45);
  column(t, 'shop', oy + 2.3, oy + t.d - 0.8, ox + 0.3, 1.35);
  const x0 = ox + 2.1, x1 = ox + t.w - 0.75, y0 = oy + 2.55, y1 = oy + t.d - 0.85;
  court(t, x0, y0, x1, y1, 'market');
  for (const y of [y0 + 0.05, (y0 + y1) / 2, y1 - 0.05]) { P.lamp(B, x0, y, z); P.lamp(B, x1, y, z); P.lanterns(B, [x0, y, z + 0.7], [x1, y, z + 0.7], 12, y === y0 + 0.05 ? '#d9534f' : '#e2b64a'); }
  crowd.walk([[x0 + 0.1, y0 - 0.15], [x1 - 0.1, y0 - 0.15], [x1 - 0.1, y1 + 0.1]], z, { role: 'watchman', speed: 0.2 });
  edging(t, { trees: false });
}

export function park(t) {
  const { B, W, r, z, ox, oy, crowd } = L(t);
  B.slab(t.x, t.y, t.w, t.d, t.h, '#a9cf86', C.earth, 0, KIND.grass);
  const X = v => ox + v, Y = v => oy + v;
  const p1 = smooth([[X(0.2), Y(6.8)], [X(2.0), Y(5.2)], [X(3.2), Y(5.0)], [X(4.0), Y(4.2)], [X(7.8), Y(4.4)]], 10);
  const p2 = smooth([[X(3.0), Y(0.2)], [X(3.5), Y(2.2)], [X(2.7), Y(3.6)], [X(3.2), Y(5.0)], [X(3.6), Y(7.8)]], 10);
  B.flat(ribbon(p1, 0.46), z + 0.004, '#eadcbc'); B.flat(ribbon(p2, 0.46), z + 0.005, '#eadcbc');
  // Pond with a toy sailboat.
  B.flat(ellipse(X(5.7), Y(2.0), 1.3, 0.95, 36), z + 0.003, '#d8c9a6');
  W.flat(ellipse(X(5.7), Y(2.0), 1.15, 0.8, 36), z + 0.006, '#000');
  t.add(new PathMover({ path: ellipse(X(5.7), Y(2.0), 0.7, 0.45, 16), z: z + 0.006, mode: 'loop', kind: 'boat', speed: 0.12, offset: 0.3, obj: makeSailboat(t.ctx.toon, { color: '#e88fb4' }) }));
  P.shed(B, { x: X(7.0), y: Y(0.4), z, w: 0.75, d: 0.6, h: 0.5, roof: '#5f9c95', awning: ['#5f9c95', '#f6f1e6'] });
  P.pavilion(B, X(1.4), Y(3.3), z, 0.6, '#d9534f');
  // Tennis, swings, catch.
  P.court(B, X(4.6), Y(5.0), z, 1.5, 2.3); A.tennis(t, X(4.6), Y(5.0), 1.5, 2.3, z + 0.004);
  P.swings(B, X(1.2), Y(1.1), z); A.swingKids(t, X(1.2), Y(1.1), z);
  A.playCatch(t, X(4.2), Y(1.0), X(4.5), Y(2.6), z, '#e88fb4');
  for (const [x, y] of [[0.7, 5.0], [6.7, 7.3]]) P.flowerBed(B, r, X(x), Y(y), z, 0.9, 0.45);
  const trees = [[0.5, 2.3], [2.2, 0.55], [7.5, 2.2], [2.0, 2.4], [0.6, 4.3], [2.3, 4.4], [6.6, 3.7], [7.4, 6.3], [1.4, 7.4], [0.4, 6.1], [4.2, 7.4], [5.4, 4.0]];
  for (const [x, y] of trees) P.tree(B, X(x), Y(y), z, 1.0 + r() * 0.35, r() < 0.3 ? C.leafDark : C.leaf);
  for (let u = 0.3; u < 8; u += 0.85) P.cypress(B, X(u), Y(0.2), z, 1.1 + r() * 0.3);
  for (let u = 1.05; u < 8; u += 0.85) P.cypress(B, X(0.2), Y(u), z, 1.1 + r() * 0.3);
  for (const [x, y] of [[2.6, 6.4], [6.0, 3.3], [3.9, 3.0]]) P.bush(B, X(x), Y(y), z, 1.3);
  for (const [x, y] of [[1.4, 6.2], [5.0, 3.8]]) { P.bench(B, X(x), Y(y), z, 'x'); crowd.sit(X(x - 0.1), Y(y + 0.02), 0, 1, z + 0.11, 'read'); crowd.sit(X(x + 0.1), Y(y + 0.02), 0, 1, z + 0.11); }
  for (const [x, y, c] of [[3.7, 6.3, '#d9534f'], [6.3, 5.6, '#3f7fae'], [0.7, 3.4, '#e2b64a']]) { P.picnic(B, r, X(x), Y(y), z, c); crowd.sit(X(x + 0.12), Y(y + 0.5), 0, -1, z + 0.03); crowd.sit(X(x + 0.3), Y(y - 0.12), 0, 1, z + 0.03); }
  for (let i = 0; i < 4; i++) crowd.walk(i % 2 ? p1 : [...p1].reverse(), z + 0.004);
  for (let i = 0; i < 4; i++) crowd.walk(i % 2 ? p2 : [...p2].reverse(), z + 0.004);
  A.dogWalk(t, p1, z + 0.004); A.dogWalk(t, [...p2].reverse(), z + 0.004);
  // Joggers round the pond.
  crowd.walk(ellipse(X(5.7), Y(2.0), 1.45, 1.1, 24), z, { mode: 'loop', speed: 0.85 });
  crowd.walk(ellipse(X(5.7), Y(2.0), 1.52, 1.17, 24).reverse(), z, { mode: 'loop', speed: 0.8 });
  crowd.cluster(X(1.4), Y(3.3), 4, z + 0.14, 0.28);
  A.yoga(t, X(2.2), Y(6.6), z, 2, 3);
  A.family(t, p1, z + 0.004); A.family(t, [...p2].reverse(), z + 0.004);
  A.chaiStall(t, X(7.2), Y(5.0), z, 3);
}

export function harbour(t) {
  const { B, W, r, z, ox, oy, crowd, pick } = L(t);
  const land = 1.7, low = t.h * 0.55, toon = t.ctx.toon;
  B.slab(ox, oy, t.w, land, t.h, '#d9c3a0', C.earth, 0, KIND.paving);
  B.slab(ox, oy + land, land, t.d - land, t.h, '#d9c3a0', C.earth, 0, KIND.paving);
  B.slab(ox + land, oy + land, t.w - land, t.d - land, low, '#6f9cc0', '#79a6cb');
  W.flat(rect(ox + land, oy + land, t.w - land, t.d - land), low + 0.005, '#000');
  // Waterfront sheds along the back, with gaps.
  for (let x = 0.3; x < t.w - 1.0; x += 1.3) P.shed(B, { x: ox + x, y: oy + 0.22, z, w: 0.95, d: 0.8, h: 0.6 + r() * 0.2, wall: pick(['#f4ede0', '#ebc85c', '#a9d4b3', '#f1e6d2']), roof: pick(['#d9534f', '#5f9c95', '#3f7fae']), awning: [pick(AWNINGS), '#f6f1e6'] });
  // Two wide piers: a walkway on the left, sheds and stalls on the right.
  for (const px of [2.3, 5.1]) {
    const len = t.d - land - 0.3, end = oy + land + len;
    P.pier(B, ox + px, oy + land, low, 1.5, len, t.h - low);
    P.shed(B, { x: ox + px + 0.62, y: oy + land + 1.0, z, w: 0.8, d: 0.7, roof: pick(['#d9534f', '#5f9c95']), wall: pick(['#f4ede0', '#ebc85c']) });
    P.stall(B, ox + px + 0.75, oy + land + 2.5, z, pick(AWNINGS)); crowd.stand(ox + px + 1.05, oy + land + 2.95, 0, -1, z);
    P.umbrellaTable(B, ox + px + 1.05, oy + land + 3.9, z, pick(AWNINGS));
    crowd.sit(ox + px + 0.8, oy + land + 3.9, 1, 0, z + 0.1); crowd.sit(ox + px + 1.3, oy + land + 3.9, -1, 0, z + 0.1);
    for (let i = 0; i < 3; i++) crowd.walk([[ox + px + 0.22 + (i % 2) * 0.16, oy + land + 0.2], [ox + px + 0.22 + (i % 2) * 0.16, end - 0.3]], z);
    A.fishing(t, ox + px + 0.75, end - 0.12, z, 0, 1);
    A.fishing(t, ox + px + 1.25, end - 0.12, z, 0.3, 1);
  }
  t.add(new PathMover({ path: [[ox + 2.0, oy + 3.2], [ox + 2.0, oy + 3.21]], z: low + 0.005, mode: 'idle', kind: 'boat', offset: r(), obj: makeBoat(toon, { color: '#d9534f' }) }));
  t.add(new PathMover({ path: [[ox + 7.15, oy + 3.0], [ox + 7.15, oy + 3.01]], z: low + 0.005, mode: 'idle', kind: 'boat', offset: r(), obj: makeBoat(toon, { color: '#e2b64a' }) }));
  t.add(new PathMover({ path: [[ox + 4.45, oy + t.d - 0.4], [ox + 4.45, oy + land + 0.5]], z: low + 0.005, mode: 'pingpong', kind: 'boat', speed: 0.22, offset: 0.3, obj: makeSailboat(toon) }));
  t.add(new PathMover({ path: [[ox + 7.4, oy + t.d - 0.3], [ox + 7.4, oy + 4.5]], z: low + 0.005, mode: 'pingpong', kind: 'boat', speed: 0.25, offset: 0.7, obj: makeBoat(toon, { color: '#3f7fae' }) }));
  // Promenade on the left strip.
  for (let y = 2.1; y < t.d - 0.3; y += 1.4) { P.lamp(B, ox + land - 0.15, oy + y, z); P.bench(B, ox + land - 0.45, oy + y + 0.65, z, 'y'); crowd.sit(ox + land - 0.4, oy + y + 0.65, 1, 0, z + 0.11); }
  for (let i = 0; i < 4; i++) crowd.walk(i % 2 ? [[ox + 0.55, oy + 1.95], [ox + 0.55, oy + t.d - 0.4]] : [[ox + 0.85, oy + t.d - 0.4], [ox + 0.85, oy + 1.95]], z);
  for (let i = 0; i < 4; i++) crowd.walk(i % 2 ? [[ox + 0.3, oy + 1.32], [ox + t.w - 0.3, oy + 1.32]] : [[ox + t.w - 0.3, oy + 1.52], [ox + 0.3, oy + 1.52]], z);
  A.dogWalk(t, [[ox + 0.7, oy + t.d - 0.4], [ox + 0.7, oy + 1.95]], z);
  // Evening: people line the edge to watch the sunset over the water.
  for (let y = 2.3; y < t.d - 0.4; y += 0.55) crowd.stand(ox + land - 0.18, oy + y + (r() - 0.5) * 0.15, 1, 0.1 * (r() - 0.5), z, 'stand', { role: 'dusk', free: true });
  P.palm(B, ox + 0.3, oy + 2.8, z, 1.0); P.palm(B, ox + 0.3, oy + 5.6, z, 0.95, [-0.03, 0.04]);
  A.chaiStall(t, ox + 2.6, oy + 1.32, z, 3);
}

// Cricket ground: oval outfield, a pitch, stepped stands of fans on the two
// back sides (they jump up when the ball's hit), low arcaded walls in front.
export function stadium(t, { sails = false } = {}) {
  const { B, r, z, ox, oy, crowd } = L(t);
  B.slab(t.x, t.y, t.w, t.d, t.h, '#e6ddd0', '#c8b9a3', 0, KIND.paving);
  const cx = ox + 4.75, cy = oy + 4.75;
  B.flat(ellipse(cx, cy, 2.85, 2.85, 56), z + 0.004, '#c9a27a', [ellipse(cx, cy, 2.6, 2.6, 56)]);
  B.flat(ellipse(cx, cy, 2.6, 2.6, 56), z + 0.004, '#8fc06a', [], KIND.grass);
  for (let i = 0; i < 6; i++) B.flat(ellipse(cx, cy, 2.55 - i * 0.42, 2.55 - i * 0.42, 48), z + 0.005 + i * 0.0004, i % 2 ? '#8fc06a' : '#9acb74', [], KIND.grass);
  B.flat(rect(cx - 0.2, cy - 0.95, 0.4, 1.9), z + 0.008, '#e3cf9f');
  for (const yy of [cy - 0.82, cy + 0.8]) { B.flat(rect(cx - 0.18, yy, 0.36, 0.02), z + 0.009, '#f6f2ea'); for (const dx of [-0.04, 0, 0.04]) B.cyl(cx + dx, yy + 0.01, z, 0.008, 0.14, '#f2e2b8', 5); }
  const excite = { v: 0 };
  // Fans: bright shirts, and most wear team caps, so the stands read as colourful dots.
  const CAPS = ['#3f7fae', '#e8c33a', '#d9534f', '#f6f1e6', '#e88fb4', '#5f9c95'];
  const fan = () => { const l = randomLook(r); if (r() < 0.65) l.hair = pickR(r, CAPS); l.long = false; return l; };
  const steps = 5, sd = 0.28, sh = 0.16;
  for (let s = 0; s < steps; s++) {
    const off = s * sd, hh = (steps - s) * sh;
    B.box(ox + 1.6, oy + 0.3 + off, z, t.w - 1.9, sd, hh, s % 2 ? '#f2efe6' : '#e9e3d6');
    B.box(ox + 0.3 + off, oy + 1.6, z, sd, t.d - 1.9, hh, s % 2 ? '#f2efe6' : '#e9e3d6');
    for (let u = 1.75; u < t.w - 0.35; u += 0.24) crowd.sit(ox + u, oy + 0.3 + off + sd * 0.55, 0, 1, z + hh, 'fan', { excite, look: fan() });
    for (let u = 1.75; u < t.d - 0.35; u += 0.24) crowd.sit(ox + 0.3 + off + sd * 0.55, oy + u, 1, 0, z + hh, 'fan', { excite, look: fan() });
  }
  // Corner: the stands meet in a stepped block (no tower).
  for (let s2 = 0; s2 < steps; s2++) { const off = s2 * sd, hh = (steps - s2) * sh; B.box(ox + 0.3 + off, oy + 0.3 + off, z, 1.3 - off, 1.3 - off, hh, s2 % 2 ? '#f2efe6' : '#e9e3d6'); }
  for (const u of [1.8, 3.6, 5.4, 7.2]) { B.box(ox + u, oy + 0.24, z, 0.05, 0.05, 1.35, '#3a3340'); B.box(ox + 0.24, oy + u, z, 0.05, 0.05, 1.35, '#3a3340'); }
  if (sails) {
    // White tensile "sail" roof sections, like the Wankhede canopy.
    for (let u = 0.25; u < t.w - 0.5; u += 0.95) B.withKind(KIND.roof, () => B.pyramid(ox + u, oy + 0.1, z + 1.35, 0.95, 1.0, 0.32, '#f6f4ee'));
    for (let u = 1.2; u < t.d - 0.5; u += 0.95) B.withKind(KIND.roof, () => B.pyramid(ox + 0.1, oy + u, z + 1.35, 1.0, 0.95, 0.32, '#f6f4ee'));
  } else {
    B.box(ox + 0.18, oy + 0.18, z + 1.35, t.w - 0.43, 0.45, 0.06, '#2f6b4f');
    B.box(ox + 0.18, oy + 1.6, z + 1.35, 0.45, t.d - 1.85, 0.06, '#2f6b4f');
  }
  for (let u = 1.8; u < t.w - 0.3; u += 1.1) { B.box(ox + u, oy + 0.17, z + 1.41, 0.45, 0.02, 0.2, '#f2efe6'); B.box(ox + u + 0.13, oy + 0.16, z + 1.46, 0.18, 0.02, 0.09, '#d9534f'); }
  B.box(ox + 7.7, oy + 1.6, z, 0.18, 6.1, 0.38, '#c86a4c'); B.box(ox + 1.6, oy + 7.7, z, 6.1, 0.18, 0.38, '#c86a4c');
  for (let u = 2.0; u < 7.6; u += 0.6) { B.window('y', ox + u, oy + 7.88, z + 0.16, 0.2, 0.14, { arch: true, frame: false, sill: false }); B.window('x', oy + u, ox + 7.88, z + 0.16, 0.2, 0.14, { arch: true, frame: false, sill: false }); }
  for (const [x, y] of [[1.4, 7.6], [7.6, 1.4], [7.6, 7.6]]) P.floodlight(B, ox + x, oy + y, z, 2.8);
  A.cricket(t, cx, cy, z + 0.006, excite);
  void r;
}
