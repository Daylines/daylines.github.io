// Jaipur's outskirts: floating pieces round the walled city.
//
//   left:          Jal Mahal, the palace in the lake, with boats and a promenade
//   right:         the Nahargarh ridge, its wall snaking over rocky hills
//   top-right:     a stepwell, criss-crossed with flights of steps
//   bottom-right:  a painted gateway, every arch a different colour
//   front:         a desert camp: dunes, tents, a camel caravan, and a
//                  hot-air balloon drifting over it in the morning

import * as THREE from 'three';
import { rect, ellipse, KIND, colorize, prep } from '../../engine/build.js';
import * as P from '../../engine/props.js';
import * as A from '../../engine/activities.js';
import { PathMover, makeBoat, makeCamelCart } from '../../engine/movers.js';
import { Tile } from '../../engine/tiles.js';
import { view, K } from '../../engine/world.js';
import * as J from './assets.js';

const H = 0.4, LOW = 0.22;

export function outskirts(ctx) {
  return [
    stepwellPiece(ctx, 8.2, -10.4),
    nahargarh(ctx, 37.6, 2.0),
    jalMahalLake(ctx, -9.0, 14.0),
    paintedGate(ctx, 37.4, 22.6),
    desertCamp(ctx, 12.0, 39.6),
  ];
}

// ---- Jal Mahal in Man Sagar lake ------------------------------------------------------------
function jalMahalLake(ctx, cx, cy) {
  const RX = 4.2, RY = 3.4;
  const t = new Tile(ctx, { island: { cx, cy, rx: RX, ry: RY }, h: H }), B = t.B, z = H, r = ctx.r;
  B.island(cx, cy, RX, RY, LOW, '#7fb0c0', '#6a9aaa');
  t.W.flat(ellipse(cx, cy, RX, RY, 56), LOW + 0.005, '#000');
  // The promenade along the near shore: a curved strip with lamps and chhatris.
  const prom = [];
  for (let a = 0.15; a <= 1.45; a += 0.05) prom.push([cx + Math.cos(a) * (RX - 0.2), cy + Math.sin(a) * (RY - 0.2)]);
  for (let i = 0; i < prom.length - 1; i++) { const [ax, ay] = prom[i]; B.cyl(ax, ay, 0, 0.42, H, '#e6d2b4', 8); }
  for (let i = 0; i < prom.length; i += 4) P.lamp(B, prom[i][0], prom[i][1], H);
  J.chhatri(B, prom[2][0], prom[2][1], H, 0.9, J.PINK); J.chhatri(B, prom[prom.length - 3][0], prom[prom.length - 3][1], H, 0.9, J.PINK);
  for (let i = 0; i < 8; i++) t.crowd.walk(i % 2 ? prom : [...prom].reverse(), H, { role: i % 3 ? 'walker' : 'dusk' });
  for (let i = 2; i < prom.length - 2; i += 3) t.crowd.sit(prom[i][0], prom[i][1], -Math.cos(0.8), -Math.sin(0.8), H + 0.02, 'sit', { role: 'dusk' });
  // The palace, its lower storeys under water.
  J.jalMahal(B, cx - 1.6, cy - 1.8, LOW);
  // Boats and birds on the lake.
  t.add(new PathMover({ path: ellipse(cx - 0.2, cy - 0.4, 2.7, 2.1, 32), z: LOW + 0.005, mode: 'loop', kind: 'boat', speed: 0.22, offset: 0.1, obj: makeBoat(ctx.toon, { color: '#d9534f' }) }));
  t.add(new PathMover({ path: ellipse(cx - 0.2, cy - 0.4, 3.35, 2.75, 32).reverse(), z: LOW + 0.005, mode: 'loop', kind: 'boat', speed: 0.18, offset: 0.6, obj: makeBoat(ctx.toon, { color: '#e8c33a' }) }));
  A.birds(t, { cx: cx - 0.5, cy: cy - 0.5, z: LOW + 1.0, n: 9, kind: 'gull', R: 2.2 });
  void r;
  return t;
}

// ---- Nahargarh ridge ---------------------------------------------------------------------------
function nahargarh(ctx, x, y) {
  const W = 6.4, D = 6.0;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H, r = ctx.r;
  const ROCK = '#c2a072', SCRUB = '#b5b27a';
  B.slab(x, y, W, D, H, '#d9c49c', '#b99c74', 0, KIND.paving);
  // Rocky hills in rising lumps.
  const hills = [[1.4, 4.6, 1.3, 1.0, 0.5], [2.8, 3.0, 1.7, 1.4, 0.9], [4.6, 1.8, 1.6, 1.3, 1.3], [1.6, 1.4, 1.2, 1.0, 0.7]];
  for (const [hx, hy, rx, ry, h] of hills) {
    B.island(x + hx, y + hy, rx, ry, h, SCRUB, ROCK, z, KIND.grass);
    B.island(x + hx + 0.1, y + hy - 0.1, rx * 0.6, ry * 0.6, h * 0.35, SCRUB, ROCK, z + h, KIND.grass);
    for (let i = 0; i < 3; i++) P.bush(B, x + hx + (r() - 0.5) * rx, y + hy + (r() - 0.5) * ry, z + h * 0.6, 0.8, '#8ea85e');
  }
  // The wall snaking from hill to hill, with bastions where it turns.
  const route = [[0.4, 5.6], [1.4, 4.6], [2.8, 3.0], [4.6, 1.8], [6.0, 0.6]];
  const zAt = (px, py) => { let best = 0; for (const [hx, hy, rx, ry, h] of hills) { const d = ((px - hx) / rx) ** 2 + ((py - hy) / ry) ** 2; if (d < 1) best = Math.max(best, h * (d < 0.36 ? 1.35 : 1)); } return best; };
  for (let i = 0; i < route.length - 1; i++) {
    const [ax, ay] = route[i], [bx, by] = route[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.25);
    for (let k = 0; k <= n; k++) {
      const u = k / n, px = ax + (bx - ax) * u, py = ay + (by - ay) * u, zz = z + zAt(px, py);
      B.box(x + px - 0.13, y + py - 0.13, z, 0.26, 0.26, zz - z + 0.3, J.OCHRE);
      if (k % 2 === 0) B.box(x + px - 0.05, y + py - 0.05, zz + 0.3, 0.1, 0.1, 0.1, J.OCHRE);
    }
    const bz = z + zAt(bx, by);
    B.cyl(x + bx, y + by, z, 0.3, bz - z + 0.42, J.OCHRE_D, 12);
    B.withKind(KIND.lamp, () => B.sphere(x + bx, y + by, bz + 0.5, 0.04, '#ffd27a', 6));
  }
  // The small fort on the top hill, a flag, a lookout.
  const fx = x + 4.1, fy = y + 1.3, fz = z + 1.3 * 1.35;
  B.box(fx - 0.6, fy - 0.5, fz - 0.2, 1.2, 1.0, 0.55, J.OCHRE);
  J.merlons(B, fx - 0.6, fy - 0.5, fz + 0.35, 1.2, 1.0, J.OCHRE_D, { size: 0.08, gap: 0.09 });
  for (let k = 0; k < 3; k++) B.window('y', fx - 0.35 + k * 0.35, fy + 0.5, fz + 0.12, 0.12, 0.2, { arch: true, trim: J.WHITE, mullions: false, sill: false });
  J.chhatri(B, fx + 0.4, fy + 0.3, fz + 0.35, 0.8, J.OCHRE, J.OCHRE);
  B.flag(fx - 0.4, fy - 0.3, fz + 0.35, { h: 0.55, w: 0.25, fh: 0.15, colors: ['#e2732f'] });
  for (let i = 0; i < 3; i++) t.crowd.stand(fx - 0.4 + i * 0.3, fy + 0.62, 0, 1, fz - 0.2, 'stand', { role: 'dusk', free: true });
  A.birds(t, { cx: x + 3.2, cy: y + 2.6, z: z + 1.8, n: 7, kind: 'gull', R: 1.6 });
  return t;
}

// ---- stepwell ------------------------------------------------------------------------------------
function stepwellPiece(ctx, x, y) {
  const W = 4.8, D = 4.6;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H, r = ctx.r;
  const kx = x + 0.8, ky = y + 0.7, kw = 3.2;
  // Ground round the well, cut away where the well sinks in.
  B.slab(x, y, W, ky - y, H, '#e8d6b6', '#cfb48f', 0, KIND.paving);
  B.slab(x, ky + kw, W, y + D - ky - kw, H, '#e8d6b6', '#cfb48f', 0, KIND.paving);
  B.slab(x, ky, kx - x, kw, H, '#e8d6b6', '#cfb48f', 0, KIND.paving);
  B.slab(kx + kw, ky, x + W - kx - kw, kw, H, '#e8d6b6', '#cfb48f', 0, KIND.paving);
  B.slab(kx, ky, kw, kw, 0.06, '#c9a77a', '#c9a77a');
  const { zBottom } = J.stepwell(B, t, kx, ky, z, kw);
  // Chhatris at the corners, people sitting on the steps, a photographer.
  for (const [cx, cy] of [[kx - 0.35, ky - 0.35], [kx + kw + 0.35, ky - 0.35], [kx - 0.35, ky + kw + 0.35], [kx + kw + 0.35, ky + kw + 0.35]]) J.chhatri(B, cx, cy, z, 0.85, '#e2c294', '#f0dcb4');
  for (let i = 0; i < 7; i++) { const lvl = 1 + Math.floor(r() * 4), inset = 0.2 + lvl * 0.2 - 0.1; t.crowd.sit(kx + inset + 0.2 + r() * (kw - inset * 2 - 0.4), ky + kw - inset, 0, -1, z - lvl * 0.12, 'sit', { role: i % 2 ? 'family' : 'dusk' }); }
  t.crowd.stand(kx + kw / 2, ky + kw + 0.5, 0, -1, z, 'wave', { role: 'walker' });
  for (let i = 0; i < 3; i++) t.crowd.walk([[x + 0.3, y + D - 0.3], [x + W - 0.3, y + D - 0.3]], z, { role: 'walker' });
  A.birds(t, { cx: kx + kw / 2, cy: ky + kw / 2, z: zBottom + 0.3, n: 12, kind: 'pigeon', R: 0.6 });
  P.tree(B, x + 0.4, y + D - 0.4, z, 1.0, '#7fa55a'); P.tree(B, x + W - 0.4, y + 0.4, z, 0.9, '#7fa55a');
  return t;
}

// ---- painted gateway --------------------------------------------------------------------------------
// A long gateway pavilion where every arch and column is painted a
// different colour, with chhatris on top: a favourite photo stop.
function paintedGate(ctx, x, y) {
  const W = 4.4, D = 3.4;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H;
  B.slab(x, y, W, D, H, '#ecdcc4', '#d9b9a0', 0, KIND.paving);
  const COLS = ['#d9534f', '#e8c33a', '#2f6fb3', '#5e9a4a', '#e88fb4', '#e2732f', '#7b5ea7'];
  const gx = x + 0.5, gy = y + 0.9, gw = 3.4, gd = 1.2, gh = 1.2;
  // Columns and arches round the hall, each bay a different colour.
  B.box(gx, gy, z, gw, gd, 0.08, '#f6f2ea');
  for (let i = 0; i < 6; i++) {
    const c = COLS[i % COLS.length], px = gx + 0.1 + i * ((gw - 0.2) / 5);
    for (const py of [gy + 0.08, gy + gd - 0.18]) { B.box(px - 0.07, py, z + 0.08, 0.14, 0.14, gh - 0.1, c); B.box(px - 0.09, py - 0.02, z + gh - 0.12, 0.18, 0.18, 0.06, J.WHITE); }
    if (i < 5) {
      const ax = px + (gw - 0.2) / 10, c2 = COLS[(i + 3) % COLS.length];
      B.box(px + 0.07, gy + gd - 0.18, z + gh - 0.35, (gw - 0.2) / 5 - 0.14, 0.14, 0.3, c2);
      B.window('y', ax, gy + gd - 0.04, z + gh - 0.48, (gw - 0.2) / 5 - 0.2, 0.2, { arch: true, frame: false, trim: J.WHITE, glass: c2, sill: false, mullions: false, lightsAt: 0.04 });
    }
  }
  for (let k = 0; k < 2; k++) { const c = COLS[(k + 4) % COLS.length], py = gy + 0.08 + k * (gd - 0.26); void py; B.box(gx + gw - 0.18, gy + 0.22, z + gh - 0.35, 0.14, gd - 0.44, 0.3, c); }
  // Painted ceiling strips, the roof, and chhatris along the top.
  B.box(gx - 0.05, gy - 0.05, z + gh - 0.05, gw + 0.1, gd + 0.1, 0.1, '#f6f2ea');
  for (let i = 0; i < 7; i++) B.box(gx + i * (gw / 7), gy - 0.06, z + gh - 0.02, gw / 7, 0.02, 0.06, COLS[i % COLS.length]);
  J.merlons(B, gx - 0.05, gy - 0.05, z + gh + 0.05, gw + 0.1, gd + 0.1, '#f6f2ea', { size: 0.08, gap: 0.09 });
  for (const dx of [0.35, gw / 2, gw - 0.35]) J.chhatri(B, gx + dx, gy + gd / 2, z + gh + 0.05, dx === gw / 2 ? 1.1 : 0.8, '#f6f2ea', COLS[Math.round(dx * 3) % COLS.length]);
  // People posing for photos in the arches.
  for (let i = 0; i < 5; i++) t.crowd.stand(gx + 0.35 + i * 0.65, gy + gd + 0.45, 0, 1, z, i % 2 ? 'wave' : 'stand', { role: i % 2 ? 'family' : 'walker' });
  for (let i = 0; i < 2; i++) t.crowd.stand(gx + 0.8 + i * 1.6, gy + gd + 1.2, 0, -1, z, 'stand', { role: 'walker' });
  t.crowd.walk([[x + 0.3, y + D - 0.25], [x + W - 0.3, y + D - 0.25]], z);
  for (const [px, py] of [[x + 0.25, y + 0.3], [x + W - 0.25, y + 0.3]]) P.palm(B, px, py, z, 0.95);
  return t;
}

// ---- desert camp --------------------------------------------------------------------------------
function desertCamp(ctx, cx, cy) {
  const RX = 4.4, RY = 3.0;
  const t = new Tile(ctx, { island: { cx, cy, rx: RX, ry: RY }, h: H }), B = t.B, z = H, r = ctx.r;
  const SAND = '#ecd2a0', SAND_S = '#d6b47c';
  B.island(cx, cy, RX, RY, H, SAND, SAND_S);
  // Dunes: soft lumps of sand.
  for (const [dx, dy, rx, ry, h] of [[-2.2, -1.3, 1.4, 0.9, 0.42], [1.9, -1.4, 1.7, 1.0, 0.55], [3.0, 1.7, 0.9, 0.6, 0.28]]) {
    B.push(B.at(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(rx, h, ry), cx + dx, cy + dy, z), SAND);
  }
  // The camp: white tents with coloured trims round a fire, a few charpais.
  const tents = [[-1.8, 1.2, '#d9534f'], [-0.8, 1.5, '#e8c33a'], [0.2, 1.3, '#2f6fb3']];
  for (const [dx, dy, c] of tents) {
    const tx = cx + dx, ty = cy + dy;
    B.box(tx - 0.3, ty - 0.25, z, 0.6, 0.5, 0.32, '#f6f1e6');
    B.gable(tx - 0.3, ty - 0.25, z + 0.32, 0.6, 0.5, 0.25, '#f6f1e6', '#f6f1e6', 'x');
    B.box(tx - 0.31, ty + 0.24, z + 0.25, 0.62, 0.02, 0.05, c);
    B.box(tx - 0.08, ty + 0.25, z, 0.16, 0.01, 0.24, c);
  }
  B.cyl(cx + 1.3, cy + 1.9, z, 0.18, 0.05, '#8a6a45', 10);
  B.withKind(KIND.lamp, () => { B.cone(cx + 1.3, cy + 1.9, z + 0.05, 0.1, 0.18, '#f28c28', 6); });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; t.crowd.sit(cx + 1.3 + Math.cos(a) * 0.5, cy + 1.9 + Math.sin(a) * 0.4, -Math.cos(a), -Math.sin(a), z + 0.03, i === 0 ? 'fan' : 'sit', { role: 'nightout' }); }
  // A musician and a dancer by the fire in the evening.
  t.crowd.stand(cx + 2.0, cy + 2.2, -1, 0, z, 'cheer', { role: 'dusk' });
  // Camel caravan plodding along the dunes.
  // A loop (out along the dunes, back a little nearer), so the caravan never
  // turns round into itself.
  const trail = [[cx - RX + 0.7, cy - 0.05], [cx - 1.0, cy - 0.25], [cx + 0.8, cy - 0.1], [cx + RX - 0.8, cy + 0.0], [cx + RX - 0.45, cy + 0.42], [cx + RX - 1.0, cy + 0.85], [cx + 0.9, cy + 0.75], [cx - 1.0, cy + 0.6], [cx - RX + 0.9, cy + 0.75], [cx - RX + 0.45, cy + 0.35]];   // wide turns at the ends, so the carts never clip each other
  for (let i = 0; i < 3; i++) t.add(new PathMover({ path: trail, z, mode: 'loop', kind: 'dog', speed: 0.16, offset: i * 0.09, obj: makeCamelCart(ctx.toon, { load: [['#d9534f', '#e8c33a', '#f6f1e6'], ['#2f6fb3', '#e88fb4', '#e8c33a'], ['#5e9a4a', '#f28c28', '#f6f1e6']][i] }) }));
  P.palm(B, cx - 2.9, cy + 1.3, z, 0.9); P.bush(B, cx - 3.4, cy + 0.9, z, 0.8, '#9cab64'); P.palm(B, cx + 3.6, cy - 0.2, z, 0.85);
  balloon(t, cx + 1.0, cy - 0.4, z);
  void r;
  return t;
}

// A hot-air balloon in bright stripes, drifting in a slow loop over the dunes,
// out in the morning and early afternoon, packed away by night.
function balloon(t, cx, cy, z) {
  const STRIPES = ['#d9534f', '#e8c33a', '#2f6fb3', '#e8c33a'];
  const parts = [];
  for (let i = 0; i < 8; i++) {
    const g = new THREE.SphereGeometry(0.42, 6, 10, (i / 8) * Math.PI * 2, Math.PI / 4).scale(1, 1.2, 1);
    parts.push(colorize(prep(g), STRIPES[i % 4]));
  }
  const group = new THREE.Group();
  for (const g of parts) group.add(new THREE.Mesh(g, t.ctx.toon));
  const basket = new THREE.Mesh(colorize(prep(new THREE.BoxGeometry(0.16, 0.12, 0.16)), '#8a5a3a'), t.ctx.toon); basket.position.y = -0.72; group.add(basket);
  for (const [dx, dz] of [[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]]) { const rope = new THREE.Mesh(colorize(prep(new THREE.CylinderGeometry(0.004, 0.004, 0.32, 3)), '#3a3436'), t.ctx.toon); rope.position.set(dx, -0.52, dz); group.add(rope); }
  group.scale.setScalar(K * 1.1);
  t.addObject(group);
  t.onUpdate((dt, time) => {
    const out = Math.max(view.when[0], view.when[1] * 0.7);
    group.visible = out > 0.3;
    const a = time * 0.05;
    group.position.set((cx + Math.cos(a) * 1.4) * K, (z + 3.2 + Math.sin(time * 0.4) * 0.15) * K, (cy + Math.sin(a) * 0.9) * K);
    group.rotation.y = a * 0.5;
  });
}
