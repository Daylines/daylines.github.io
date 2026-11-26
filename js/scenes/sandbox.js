// Engine test scene, laid out like the reference: a 3 x 3 grid of district
// tiles on paper, wide roads with pavements, tram rails and traffic between
// them, and four extras floating at the corners. Generic on purpose; it
// exercises the kit. Mumbai replaces it in step 3.
//
//        downtown   harbour     old town
//        park       CIVIC HALL  market square
//        housing    stadium     bazaar
//   extras: garden rotunda (top-left), lagoon (top-right),
//           radio hill (bottom-left), skyline (bottom-right)

import { rect, ellipse, KIND } from '../engine/build.js';
import { toonMaterial, waterMaterial } from '../engine/toon.js';
import * as P from '../engine/props.js';
import * as D from '../engine/districts.js';
import { PathMover, makeCar, makeTram, makeBoat, makeSailboat, CAR_HALF } from '../engine/movers.js';
import { PALETTE as C } from '../engine/palette.js';
import { mulberry32 } from '../engine/rng.js';
import { Tile, Assembly } from '../engine/tiles.js';
import { buildRoads } from '../engine/roads.js';

const S = 8, G = 3, O = [0, S + G, 2 * (S + G)], H = 0.4;
const SPAN0 = -1.6, SPAN1 = 2 * (S + G) + S + 1.6;

export function buildSandbox() {
  const r = mulberry32(2026);
  const ctx = { toon: toonMaterial(), water: waterMaterial(), r };
  const tile = (x, y) => new Tile(ctx, { x, y, w: S, d: S, h: H });

  const roads = new Tile(ctx, { shadow: false, drop: 2, h: 0 });
  buildRoads(roads, ctx, { S, G, span0: SPAN0, span1: SPAN1, transit: 'tram' });

  const grid = [
    [D.downtown, D.harbour, D.oldTown],
    [D.park, civicHall, D.marketSquare],
    [D.residential, D.stadium, t => D.marketSquare(t, { tower: false })],
  ];
  // grid[j][i]: j = row along world y, i = column along world x.
  const tiles = [];
  grid.forEach((rowFns, j) => rowFns.forEach((fn, i) => { const t = tile(O[i], O[j]); fn(t); tiles.push(t); }));

  const extras = [gardenIsland(ctx, -5.5, 12), lagoon(ctx, 12, -5.5), radioHill(ctx, 19.5, 36.5), skyline(ctx, 36, 15.5)];

  const order = [roads, ...tiles.sort((a, b) => (a.x + a.y) - (b.x + b.y)), ...extras];
  const objects = order.map(t => t.finish());
  const assembly = new Assembly(order);
  return {
    objects,
    tiles: order,
    update(dt, t) { assembly.update(t); for (const o of order) o.update(dt, t); },
    replay() { assembly.replay(); },
  };
}

// ---- the landmark of the test city ------------------------------------------------

function civicHall(t) {
  const B = t.B, r = t.ctx.r, z = t.h, ox = t.x, oy = t.y, crowd = t.crowd;
  B.slab(t.x, t.y, t.w, t.d, t.h, '#efe9dd', '#d9d2c4', 0, KIND.paving);
  for (const [x, y, w, d] of [[0.4, 5.3, 2.6, 2.2], [5.0, 5.3, 2.6, 2.2], [6.1, 0.5, 1.5, 4.3]]) {
    B.flat(rect(ox + x, oy + y, w, d), z + 0.004, '#a9cf86', [], KIND.grass);
    P.hedge(B, ox + x, oy + y, z, w, 0.1, 0.14); P.hedge(B, ox + x, oy + y, z, 0.1, d, 0.14);
  }
  const bx = ox + 0.9, by = oy + 0.7, bw = 4.9, bd = 3.4, W = '#f3ece0', TR = '#e5dccb';
  B.box(bx - 0.1, by - 0.1, z, bw + 0.2, bd + 0.2, 0.14, '#e3d8c4');
  B.box(bx, by, z + 0.14, bw, bd, 1.3, W);
  B.band(bx, by, z + 0.66, bw, bd, '#e9e0cf', 0.05, 0.03);
  B.windows(bx, by, z + 0.14, bw, bd, 0.52, { ground: 0.08, rowH: 0.42, colW: 0.38, ww: 0.13, wh: 0.22 });
  B.windows(bx, by, z + 0.71, bw, bd, 0.73, { ground: 0.06, rowH: 0.55, colW: 0.38, ww: 0.15, wh: 0.32, arch: true });
  B.band(bx, by, z + 1.44, bw, bd, TR, 0.1, 0.08);
  for (const [px, py] of [[bx - 0.15, by - 0.15], [bx + bw - 0.9, by - 0.15], [bx - 0.15, by + bd - 0.9], [bx + bw - 0.9, by + bd - 0.9]]) {
    B.box(px, py, z + 0.14, 1.05, 1.05, 1.55, W);
    B.window('y', px + 0.52, py + 1.05, z + 1.0, 0.18, 0.36, { arch: true });
    B.window('x', py + 0.52, px + 1.05, z + 1.0, 0.18, 0.36, { arch: true });
    B.window('y', px + 0.52, py + 1.05, z + 0.45, 0.16, 0.2);
    B.band(px, py, z + 1.69, 1.05, 1.05, TR, 0.08, 0.05);
    B.box(px + 0.1, py + 0.1, z + 1.77, 0.85, 0.85, 0.12, W);
    B.dome(px + 0.525, py + 0.525, z + 1.89, 0.36, 0.3, '#9cc3e3');
    B.ribs(px + 0.525, py + 0.525, z + 1.89, 0.36, 0.3, '#e2b64a', 8);
  }
  const cx = bx + bw / 2, cy = by + bd / 2;
  B.box(cx - 1.15, cy - 1.0, z + 1.54, 2.3, 2.0, 0.38, W);
  B.windows(cx - 1.15, cy - 1.0, z + 1.54, 2.3, 2.0, 0.38, { ground: 0.06, rowH: 0.3, colW: 0.34, ww: 0.12, wh: 0.17, sill: false });
  B.band(cx - 1.15, cy - 1.0, z + 1.9, 2.3, 2.0, TR, 0.05, 0.04);
  B.cyl(cx, cy, z + 1.95, 0.95, 0.42, W, 28);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; B.cyl(cx + Math.cos(a) * 0.98, cy + Math.sin(a) * 0.98, z + 1.95, 0.04, 0.42, '#fbf7ee', 8); }
  B.cyl(cx, cy, z + 2.37, 1.02, 0.07, TR, 28);
  B.dome(cx, cy, z + 2.44, 0.92, 0.9, '#9cc3e3');
  B.ribs(cx, cy, z + 2.44, 0.92, 0.9, '#e2b64a', 16);
  B.cyl(cx, cy, z + 3.3, 0.17, 0.24, W, 12);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; B.cyl(cx + Math.cos(a) * 0.18, cy + Math.sin(a) * 0.18, z + 3.3, 0.02, 0.24, '#fbf7ee', 6); }
  B.dome(cx, cy, z + 3.54, 0.19, 0.16, '#e2b64a');
  B.sphere(cx, cy, z + 3.74, 0.05, '#e2b64a', 6);
  const px = cx - 1.3, pw = 2.6, pf = by + bd;
  B.box(px - 0.05, pf, z + 0.14, pw + 0.1, 0.65, 0.08, '#e9e0cf');
  for (let i = 0; i < 6; i++) B.cyl(px + 0.15 + (i * (pw - 0.3)) / 5, pf + 0.48, z + 0.22, 0.075, 1.0, '#fbf7ee', 12);
  B.box(px - 0.05, pf, z + 1.22, pw + 0.1, 0.65, 0.16, W);
  B.gable(px - 0.05, pf, z + 1.38, pw + 0.1, 0.65, 0.38, TR, '#f6f1e6', 'x', 0.04);
  B.disc('y', px + pw / 2, pf + 0.65, z + 1.3, 0.07, '#e2b64a');
  for (let i = 0; i < 4; i++) B.box(px + 0.1 - i * 0.12, pf + 0.65 + i * 0.15, z, pw - 0.2 + i * 0.24, 0.16, 0.18 - i * 0.045, '#e9e0cf');
  P.flagpole(B, ox + 3.0, oy + 5.4, z, '#d9534f', 1.3); P.flagpole(B, ox + 4.95, oy + 5.4, z, '#3f7fae', 1.3);
  for (const [fx, fy] of [[1.7, 6.4], [6.3, 6.4]]) {
    B.cyl(ox + fx, oy + fy, z, 0.5, 0.14, '#e3d8c4', 18);
    t.W.flat(ellipse(ox + fx, oy + fy, 0.43, 0.43, 22), z + 0.145, '#000');
    B.cyl(ox + fx, oy + fy, z, 0.05, 0.42, '#efe6d4', 8); B.sphere(ox + fx, oy + fy, z + 0.45, 0.07, '#efe6d4');
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.4; crowd.sit(ox + fx + Math.cos(a) * 0.56, oy + fy + Math.sin(a) * 0.56, Math.cos(a), Math.sin(a), z + 0.14); }
  }
  for (const [x, y] of [[6.8, 1.0], [6.8, 2.4], [6.8, 3.8]]) P.tree(B, ox + x, oy + y, z, 0.9);
  P.flowerBed(B, r, ox + 6.2, oy + 4.2, z, 1.2, 0.5); P.flowerBed(B, r, ox + 0.6, oy + 4.6, z, 1.4, 0.4);
  // A wedding on the steps with a cheering crowd; people coming and going.
  crowd.stand(ox + 3.9, oy + 4.62, 0, 1, z + 0.18);
  crowd.stand(ox + 4.1, oy + 4.62, 0, 1, z + 0.18, 'stand', { shirt: '#f6f1e6', skin: '#a86f4e', hair: '#2b2122', legs: '#f6f1e6' });
  for (const [x, y] of [[3.4, 5.2], [3.7, 5.35], [4.3, 5.3], [4.6, 5.15], [3.2, 5.45], [4.85, 5.45]]) crowd.stand(ox + x, oy + y, 0, -1, z, r() < 0.6 ? 'cheer' : 'stand');
  for (let i = 0; i < 8; i++) crowd.walk(i % 2 ? [[ox + 3.6 + r() * 0.8, oy + 7.7], [ox + 3.6 + r() * 0.8, oy + 5.6]] : [[ox + 0.4, oy + 4.9 + r() * 0.3], [ox + 7.6, oy + 4.9 + r() * 0.3]], z);
  D.edging(t, { trees: false });
}

// ---- extras --------------------------------------------------------------------------

function gardenIsland(ctx, cx, cy) {
  const isl = { cx, cy, rx: 2.6, ry: 2.2 }, t = new Tile(ctx, { island: isl, h: H }), B = t.B, z = H;
  B.island(cx, cy, isl.rx, isl.ry, H, '#a9cf86', C.earth, 0, KIND.grass);
  B.flat(ellipse(cx + 1.0, cy + 1.0, 1.0, 0.65), z + 0.003, '#d8c9a6');
  t.W.flat(ellipse(cx + 1.0, cy + 1.0, 0.85, 0.52), z + 0.006, '#000');
  B.cyl(cx - 0.5, cy - 0.4, z, 0.95, 0.1, '#e3d8c4', 24);
  P.colonnade(B, cx - 0.5, cy - 0.4, z + 0.1, 0.75, 0, Math.PI * 2, 10, 0.8, '#efe6d4');
  B.cyl(cx - 0.5, cy - 0.4, z + 1.05, 0.82, 0.12, '#efe6d4', 24);
  B.dome(cx - 0.5, cy - 0.4, z + 1.17, 0.76, 0.62, '#d9654a');
  B.sphere(cx - 0.5, cy - 0.4, z + 1.82, 0.06, '#e2b64a');
  P.colonnade(B, cx - 0.5, cy - 0.4, z, 1.75, -0.4, 1.9, 9, 0.6, '#efe6d4');
  for (const [x, y, s] of [[1.6, -0.8, 0.9], [0.6, -1.6, 0.85], [-2.0, 0.8, 0.9], [1.8, 0.2, 0.8]]) P.tree(B, cx + x, cy + y, z, s);
  for (let i = 0; i < 3; i++) t.crowd.walk(ellipse(cx - 0.5, cy - 0.4, 1.3, 1.25, 18), z, { mode: 'loop' });
  t.crowd.cluster(cx - 0.5, cy - 0.4, 3, z + 0.1, 0.3);
  t.crowd.stand(cx + 1.0, cy + 1.7, 0, -1, z); t.crowd.stand(cx + 1.6, cy + 1.4, -1, -0.5, z);
  return t;
}

function lagoon(ctx, cx, cy) {
  const isl = { cx, cy, rx: 3.0, ry: 2.3 }, t = new Tile(ctx, { island: isl, h: H }), B = t.B, z = H;
  B.island(cx, cy, isl.rx, isl.ry, 0.22, '#6f9cc0', '#79a6cb');
  t.W.flat(ellipse(cx, cy, isl.rx, isl.ry, 40), 0.225, '#000');
  B.island(cx + 0.5, cy - 0.2, 1.4, 1.05, H, '#a9cf86', C.earth, 0, KIND.grass);
  P.shed(B, { x: cx - 0.2, y: cy - 0.9, z, w: 1.2, d: 0.7, h: 0.55, wall: '#f4ede0', roof: '#d9534f' });
  B.cyl(cx + 1.3, cy - 0.6, z, 0.17, 0.75, '#f6f1e6', 10); B.cone(cx + 1.3, cy - 0.6, z + 0.75, 0.2, 0.2, '#d9534f', 10);
  B.box(cx + 0.9, cy + 0.15, z, 0.4, 0.4, 0.3, '#d9534f');
  P.palm(B, cx + 1.4, cy + 0.4, z, 0.75); P.palm(B, cx - 0.4, cy + 0.3, z, 0.7, [-0.04, 0.03]);
  P.pier(B, cx - 1.6, cy - 0.15, 0.22, 0.75, 0.32, H - 0.22);
  t.crowd.walk([[cx - 0.4, cy - 0.05], [cx + 1.0, cy - 0.05]], z); t.crowd.stand(cx - 1.4, cy, -1, 0.2, z);
  t.add(new PathMover({ path: ellipse(cx + 0.3, cy - 0.1, 2.35, 1.8, 24), z: 0.225, mode: 'loop', kind: 'boat', speed: 0.35, offset: 0.2, obj: makeSailboat(ctx.toon) }));
  t.add(new PathMover({ path: ellipse(cx + 0.3, cy - 0.1, 2.35, 1.8, 24).reverse(), z: 0.225, mode: 'loop', kind: 'boat', speed: 0.28, offset: 0.65, obj: makeBoat(ctx.toon, { color: '#e2b64a' }) }));
  return t;
}

function radioHill(ctx, cx, cy) {
  const isl = { cx, cy, rx: 2.3, ry: 2.0 }, t = new Tile(ctx, { island: isl, h: H }), B = t.B, z = H, r = ctx.r;
  B.island(cx, cy, isl.rx, isl.ry, H, '#a9cf86', C.earth, 0, KIND.grass);
  B.island(cx - 0.3, cy - 0.3, 1.3, 1.1, 0.35, '#a9cf86', C.earth, z, KIND.grass);
  P.latticeTower(B, cx - 0.3, cy - 0.3, z + 0.35, 3.4);
  for (const [x, y, c] of [[1.0, 0.9, '#f4ede0'], [1.6, 0.0, '#e88fb4'], [-0.4, 1.4, '#f4ede0'], [0.6, 1.5, '#9cc2e3']]) {
    B.box(cx + x - 0.2, cy + y - 0.2, z, 0.4, 0.36, 0.3, c);
    B.window('y', cx + x, cy + y + 0.16, z + 0.16, 0.1, 0.1);
    B.gable(cx + x - 0.2, cy + y - 0.2, z + 0.3, 0.4, 0.36, 0.18, '#8a8f99', c, 'y');
  }
  for (const [x, y] of [[-1.6, 0.4], [-1.2, -1.2], [1.4, -1.0]]) P.tree(B, cx + x, cy + y, z, 0.8 + r() * 0.2);
  t.crowd.walk([[cx + 1.6, cy + 1.2], [cx - 0.9, cy + 1.2]], z);
  return t;
}

function skyline(ctx, x, y) {
  const t = new Tile(ctx, { x, y, w: 4, d: 4, h: H }), B = t.B, z = H, r = ctx.r;
  B.slab(x, y, 4, 4, H, '#ece7dd', '#d9d2c4', 0, KIND.paving);
  P.office(B, { x: x + 0.2, y: y + 0.2, z, w: 1.2, d: 1.2, h: 4.2, wall: '#e6e9ee', glass: '#8fb3d9' }, r);
  P.office(B, { x: x + 2.6, y: y + 0.2, z, w: 1.2, d: 1.2, h: 3.2, wall: '#f3ece0', glass: '#6f9ccf' }, r);
  P.office(B, { x: x + 0.2, y: y + 2.4, z, w: 1.1, d: 1.3, h: 2.6, wall: '#dfe6ea', glass: '#7fa6cf' }, r);
  B.box(x + 1.55, y + 1.55, z, 1.0, 1.0, 0.4, '#efe6d4');
  B.pyramid(x + 1.6, y + 1.6, z + 0.4, 0.9, 0.9, 4.6, '#f4f1ea');
  P.office(B, { x: x + 2.7, y: y + 2.6, z, w: 1.1, d: 1.1, h: 1.8, wall: '#f1e6d2', glass: '#5f8fc9' }, r);
  P.tree(B, x + 1.8, y + 3.4, z, 0.8); P.tree(B, x + 3.5, y + 1.8, z, 0.8);
  t.crowd.walk([[x + 0.3, y + 3.8], [x + 3.8, y + 3.8]], z); t.crowd.walk([[x + 3.8, y + 0.3], [x + 3.8, y + 3.6]], z);
  return t;
}
