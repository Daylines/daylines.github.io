// Bengaluru — leaf green. The Garden City: rain trees roof the avenues,
// jacaranda and tabebuia bloom purple and pink, granite halls stand beside
// tiled bungalows and glass towers. Ulsoor Lake runs along the front. Namma
// Metro's purple line runs along the first cross street; the green line
// rides higher, up the middle avenue, crossing over it.
//
//   4 x 3 tiles, back to front:
//     Vidhana Soudha | Cubbon Park + High Court + library | the palace       | tech park
//     MG / Brigade Rd| Church Street (the whole block)    | Commercial St    | Bull Temple
//     Lalbagh        | Malleshwaram + darshini             | Ulsoor lakeside  | Tipu's summer palace
//   front:  Ulsoor Lake
//   extras: outskirts.js: Nandi Hills, Bannerghatta, a flyover, ISKCON on its hill

import * as THREE from 'three';
import { rect, ellipse, KIND } from '../../engine/build.js';
import { toonMaterial, waterMaterial } from '../../engine/toon.js';
import * as P from '../../engine/props.js';
import * as D from '../../engine/districts.js';
import * as A from '../../engine/activities.js';
import { place } from '../../engine/assets.js';
import { PathMover, makeCar, makeCityBus, makeScooter, makeBoat } from '../../engine/movers.js';
import { mulberry32 } from '../../engine/rng.js';
import { Tile, Assembly } from '../../engine/tiles.js';
import { buildRoads } from '../../engine/roads.js';
import { elevatedRail, railTrains } from '../../engine/rail.js';
import { view } from '../../engine/world.js';
import * as BG from './assets.js';
import { outskirts } from './outskirts.js';

const S = 8, G = 3, O = [0, S + G, 2 * (S + G), 3 * (S + G)], H = 0.4, LOW = 0.22;
const SPAN0 = -1.6, SPAN1 = 30.2, SPANX1 = 41.2;
const XB = [S, 2 * S + G, 3 * S + 2 * G], YB = [S, 2 * S + G];
const LAKE0 = 30.2, LAKE1 = 36.6, LX0 = -3.5, LX1 = 44.5;
const mid = b => b + G / 2;
const pick = (rr, a) => a[Math.floor(rr() * a.length)];
const JACARANDA = '#9b7fd4', TABEBUIA = '#e88fb4';

export function buildBengaluru() {
  const r = mulberry32(1537);
  const ctx = { toon: toonMaterial(), water: waterMaterial('#5f9fae'), r, words: { tea: 'ಕಾಫಿ' } };
  // The Garden City's street trees: mostly great rain trees, with jacaranda
  // and tabebuia in bloom, the odd gulmohar.
  ctx.tree = (B, x, y, z, s) => {
    const h = ((Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1 + 1) % 1;
    if (h < 0.5) P.rainTree(B, x, y, z, s); else if (h < 0.68) P.bloomTree(B, x, y, z, s, JACARANDA); else if (h < 0.84) P.bloomTree(B, x, y, z, s, TABEBUIA); else P.gulmohar(B, x, y, z, s);
  };

  const roads = new Tile(ctx, { shadow: false, drop: 2, h: 0 });
  const scooter = box => ({ make: (toon, rr) => makeScooter(toon, { color: pick(rr, ['#d9534f', '#2f6fb3', '#f2efe6', '#3a3436', '#e8c33a', '#5e9a4a']), shirt: pick(rr, ['#2f6fb3', '#d9534f', '#f6f1e6', '#7b5ea7', '#3a3436']), helmet: pick(rr, ['#f6f1e6', '#3a3436', '#d9534f', '#2f6fb3']), box: box ? pick(rr, ['#e2732f', '#2f8f4f', '#e8c33a']) : null, bike: !box && rr() < 0.4 }), half: 0.22, speed: 1.15 });
  roads.traffic = buildRoads(roads, ctx, {
    S, G, span0: SPAN0, span1: SPAN1, spanX1: SPANX1, xBands: XB, yBands: YB, transit: 'none',
    streetNames: { x: ['ಬ್ರಿಗೇಡ್ ರಸ್ತೆ', 'ಕಬ್ಬನ್ ರಸ್ತೆ', 'ರೆಸಿಡೆನ್ಸಿ ರಸ್ತೆ'], y: ['ಮಹಾತ್ಮ ಗಾಂಧಿ ರಸ್ತೆ', 'ಸೇಂಟ್ ಮಾರ್ಕ್ಸ್ ರಸ್ತೆ'] },
    types: ['auto', 'auto', 'scooter', 'scooter', 'scooter', 'delivery', 'cab', 'cab', 'bmtc', 'hatch'],
    vehicles: {
      auto: { make: toon => makeCar(toon, { type: 'rickshaw', rickshaw: '#2f6b4f' }), half: 0.33, speed: 0.95 },
      scooter: scooter(false), delivery: scooter(true),
      cab: { make: (toon, rr) => makeCar(toon, { type: 'sedan', color: pick(rr, ['#f2efe6', '#f2efe6', '#d8dde2', '#9a9298']) }), half: 0.48, speed: 1.05 },
      bmtc: { make: (toon, rr) => makeCityBus(toon, { ...(rr() < 0.5 ? { color: '#2f6fb3', band: '#d8dde2', roof: '#e8ecef' } : { color: '#c8372d', band: '#f2ead8' }), dest: ['ಮೆಜೆಸ್ಟಿಕ್', 'ಶಿವಾಜಿನಗರ', 'ಜಯನಗರ', 'ಮಲ್ಲೇಶ್ವರಂ', 'ಕೋರಮಂಗಲ'][Math.floor(rr() * 5)] }), half: 0.8, speed: 0.8 },
    },
    paint: ['#f2efe6', '#3f7fae', '#9a9298', '#d9534f'],
    // Afternoon: the second cross street crawls and its junctions back up.
    jam: { yBand: YB[1], extra: 6, slow: 0.75 },
  });

  // Namma Metro: the purple line along the first cross street; the green line
  // up the middle avenue, riding higher so it crosses over the purple.
  const inJunction = (x, y) => XB.some(b => x > b - 0.7 && x < b + G + 0.7) && YB.some(b => y > b - 0.7 && y < b + G + 0.7);
  const purple = elevatedRail(roads, [[SPAN0 + 0.3, mid(YB[0])], [SPANX1 - 0.3, mid(YB[0])]], {
    z: 1.75, noPillar: inJunction, roof: '#7b4fa0', label: 'ನಮ್ಮ ಮೆಟ್ರೋ',
    stations: [{ x: 3.2, y: mid(YB[0]) }, { x: 26.0, y: mid(YB[0]) }, { x: 37.1, y: mid(YB[0]) }],
  });
  railTrains(roads, purple, { n: 3, perDir: 2, body: '#dfe3e8', band: '#7b4fa0' });
  const green = elevatedRail(roads, [[mid(XB[1]), SPAN0 + 0.3], [mid(XB[1]), SPAN1 - 1.0]], {
    z: 2.6, noPillar: inJunction, roof: '#2f8f4f', label: 'ನಮ್ಮ ಮೆಟ್ರೋ',
    stations: [{ x: mid(XB[1]), y: 3.2 }, { x: mid(XB[1]), y: 14.9 }, { x: mid(XB[1]), y: 25.9 }],
  });
  railTrains(roads, green, { n: 3, perDir: 2, body: '#dfe3e8', band: '#2f8f4f' });
  A.flyovers(roads, { bounds: [-2, -2, 42, 36], kinds: [{ kind: 'kite', flocks: 4 }, { kind: 'parakeet', flocks: 3, n: 7 }, { kind: 'crow', flocks: 2, n: 6 }, { kind: 'pigeon', flocks: 2, n: 9 }] });

  const grid = [
    [vidhanaTile, cubbonTile, palaceTile, techTile],
    [mgRoadTile, churchStreetTile, commercialTile, bullTempleTile],
    [lalbaghTile, malleshwaramTile, ulsoorTile, tipuTile],
  ];
  const tiles = [];
  grid.forEach((row, j) => row.forEach((fn, i) => { const t = new Tile(ctx, { x: O[i], y: O[j], w: S, d: S, h: H }); fn(t); tiles.push(t); }));
  const lake = ulsoorLake(ctx);
  const extras = outskirts(ctx);

  const order = [roads, ...tiles.sort((a, b) => (a.x + a.y) - (b.x + b.y)), lake, ...extras];
  const objects = order.map(t => t.finish());
  const assembly = new Assembly(order);
  return {
    name: 'Bengaluru', objects, tiles: order,
    update(dt, t) { assembly.update(t); for (const o of order) o.update(dt, t); },
    replay() { assembly.replay(); },
    // Some mornings it drizzles: on and off, never heavy.
    drizzle: t => view.when[0] * Math.max(0, Math.min(1, Math.sin(t * 0.07) * 2.2)) * 0.42,
  };
}

// ---- helpers ----------------------------------------------------------------------------------
function rowOf(t, name, x0, x1, y, d, [a, b], o = {}) {
  const r = t.ctx.r;
  let x = x0;
  while (x1 - x > a * 0.8) { const w = Math.min(x1 - x, a + r() * (b - a)); place(t, name, x, y, { w: w - 0.4, d, ...o }); x += w; }
}
function colOf(t, name, y0, y1, x, w, [a, b], o = {}) {
  const r = t.ctx.r;
  let y = y0;
  while (y1 - y > a * 0.8) { const d = Math.min(y1 - y, a + r() * (b - a)); place(t, name, x, y, { w, d: d - 0.5, ...o }); y += d; }
}
const ground = (t, color = '#e7e2d6', kind = KIND.paving) => t.B.slab(t.x, t.y, t.w, t.d, H, color, '#cfc6b4', 0, kind);
const lawn = t => ground(t, '#a9cf86', KIND.grass);
const path = (t, x, y, w, d) => t.B.flat(rect(x, y, w, d), H + 0.005, '#e3d8c4', [], KIND.paving);

// ---- Vidhana Soudha ----------------------------------------------------------------------------
function vidhanaTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#e3ddd0');
  place(t, 'bengaluru.vidhanaSoudha', ox + 0.3, oy + 0.0);
  B.flat(rect(ox + 0.3, oy + 5.0, 2.8, 2.7), z + 0.005, '#a9cf86', [], KIND.grass);
  B.flat(rect(ox + 4.9, oy + 5.0, 2.8, 2.7), z + 0.005, '#a9cf86', [], KIND.grass);
  B.cyl(ox + 1.7, oy + 6.35, z, 0.55, 0.12, '#d8d0c0', 20); t.W.flat(ellipse(ox + 1.7, oy + 6.35, 0.47, 0.47, 20), z + 0.125, '#000');
  B.cyl(ox + 6.3, oy + 6.35, z, 0.03, 1.4, '#3a3436', 6); B.box(ox + 6.31, oy + 6.35, z + 1.15, 0.4, 0.01, 0.12, '#e2732f'); B.box(ox + 6.31, oy + 6.35, z + 1.03, 0.4, 0.01, 0.12, '#f6f1e6'); B.box(ox + 6.31, oy + 6.35, z + 0.91, 0.4, 0.01, 0.12, '#2f8f4f');
  for (let i = 0; i < 8; i++) crowd.stand(ox + 3.0 + (i % 4) * 0.5, oy + 5.4 + Math.floor(i / 4) * 0.5, 0, -1, z, i % 3 ? 'stand' : 'wave', { role: i % 2 ? 'family' : 'walker' });
  for (let i = 0; i < 8; i++) crowd.walk([[ox + 4.0, oy + 7.8], [ox + 4.0, oy + 5.0]], z, { role: i % 3 ? 'commuter' : 'worker', speed: 0.3 + r() * 0.1 });
  D.edging(t, { trees: true });
}

// ---- Cubbon Park, the High Court and the State Library --------------------------------------------
function cubbonTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  lawn(t);
  place(t, 'bengaluru.highCourt', ox + 0.4, oy + 0.3, { w: 4.6, d: 1.9 });
  place(t, 'bengaluru.stateLibrary', ox + 4.9, oy + 4.8);
  // Winding park paths, bamboo groves, the bandstand, great old trees.
  const loop = [[ox + 0.5, oy + 2.9], [ox + 5.2, oy + 2.9], [ox + 7.4, oy + 3.6], [ox + 7.4, oy + 7.5], [ox + 0.5, oy + 7.5]];
  for (let i = 0; i < loop.length; i++) { const [a, b] = [loop[i], loop[(i + 1) % loop.length]]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < len / 0.3; k++) { const u = k * 0.3 / len; B.flat(ellipse(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0.22, 0.22, 8), z + 0.005, '#e3d8c4', [], KIND.paving); } }
  P.pavilion(B, ox + 2.2, oy + 5.2, z, 0.65, '#2f8f4f');
  for (const [x, y] of [[0.6, 4.2], [0.9, 6.6], [4.0, 4.1], [3.7, 6.7], [6.6, 2.6]]) P.bamboo(B, ox + x, oy + y, z, 1.0);
  for (const [x, y] of [[5.3, 3.5], [1.5, 3.6], [3.0, 7.0]]) P.rainTree(B, ox + x, oy + y, z, 1.15);
  // Morning walkers and joggers on the loop, a yoga class, readers.
  for (let i = 0; i < 10; i++) crowd.walk(i % 2 ? loop : [...loop].reverse(), z, { mode: 'loop', role: i % 3 ? 'walker' : 'jogger', speed: i % 3 ? 0.35 : 0.85, offset: i / 10 });
  A.yoga(t, ox + 2.2, oy + 6.6, z, 1, 3);
  for (const x of [3.6, 5.8]) { P.bench(B, ox + x, oy + 2.75, z, 'x'); crowd.sit(ox + x, oy + 2.77, 0, 1, z + 0.11, 'read', { role: 'reader' }); }
  A.dogWalk(t, [[ox + 0.5, oy + 7.5], [ox + 7.4, oy + 7.5]], z);
}

// ---- the palace on its grounds, with a stage for an evening concert --------------------------------
function palaceTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  lawn(t);
  path(t, ox + 3.5, oy + 3.0, 1.0, 5.0);
  place(t, 'bengaluru.palace', ox + 1.2, oy + 0.4);
  // The concert stage on the grounds: lights, a canopy, the crowd at night.
  const sx = ox + 5.6, sy = oy + 4.4;
  B.box(sx - 0.9, sy - 0.4, z, 1.8, 0.8, 0.2, '#3a3436');
  for (const dx of [-0.85, 0.85]) B.cyl(sx + dx, sy - 0.35, z, 0.03, 1.1, '#3a3436', 6);
  B.box(sx - 0.95, sy - 0.45, z + 1.1, 1.9, 0.9, 0.05, '#3a3436');
  B.withKind(KIND.lamp, () => { for (let i = 0; i < 6; i++) B.sphere(sx - 0.8 + i * 0.32, sy + 0.4, z + 1.05, 0.04, ['#ff6bb3', '#9fd2ff', '#ffd27a'][i % 3], 6); });
  for (let i = 0; i < 3; i++) crowd.stand(sx - 0.5 + i * 0.5, sy - 0.1, 0, 1, z + 0.2, i === 1 ? 'wave' : 'cheer', { role: 'nightout', free: true });
  for (let i = 0; i < 16; i++) crowd.stand(sx - 1.2 + (i % 6) * 0.42, sy + 1.0 + Math.floor(i / 6) * 0.42, 0, -1, z, 'cheer', { role: 'nightout' });
  for (const [x, y] of [[0.5, 4.0], [0.5, 7.3], [2.6, 6.6], [7.4, 7.4]]) P.rainTree(B, ox + x, oy + y, z, 1.1);
  P.flowerBed(B, r, ox + 1.0, oy + 3.6, z, 2.0, 0.7);
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 4.0, oy + 7.8], [ox + 4.0, oy + 3.2]], z, { role: 'family', speed: 0.3 });
}

// ---- the tech park ---------------------------------------------------------------------------------
function techTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#e3e6e2');
  BG.techTower(B, r, { x: ox + 0.4, y: oy + 0.4, z, w: 1.8, d: 1.6, h: 5.2, glass: '#7fa6cf', accent: '#2f8f6f' });
  BG.techTower(B, r, { x: ox + 2.7, y: oy + 0.4, z, w: 2.3, d: 1.7, h: 6.4, glass: '#5f8fc9', accent: '#2f6fb3' });
  BG.techTower(B, r, { x: ox + 5.5, y: oy + 0.4, z, w: 2.0, d: 1.8, h: 4.4, glass: '#8fbfc9', accent: '#e2732f' });
  BG.techTower(B, r, { x: ox + 0.4, y: oy + 2.6, z, w: 1.8, d: 1.8, h: 3.6, glass: '#9fb4c8', accent: '#7b4fa0' });
  // The campus: lawn, a food court with umbrellas, a cab bay.
  B.flat(rect(ox + 2.6, oy + 2.6, 5.0, 2.4), z + 0.005, '#a9cf86', [], KIND.grass);
  for (let i = 0; i < 4; i++) { const x = ox + 3.0 + i * 1.1, y = oy + 3.8; P.umbrellaTable(B, x, y, z, ['#2f8f6f', '#e2732f', '#2f6fb3', '#e8c33a'][i]); crowd.sit(x - 0.24, y, 1, 0, z + 0.1, 'drink', { role: 'diner' }); crowd.sit(x + 0.24, y, -1, 0, z + 0.1, 'sit', { role: 'worker' }); }
  for (let i = 0; i < 5; i++) t.add(new PathMover({ path: [[ox + 0.8 + i * 0.6, oy + 7.2], [ox + 0.8 + i * 0.6, oy + 7.21]], z, mode: 'idle', kind: 'parked', offset: 0, obj: makeCar(t.ctx.toon, { type: 'sedan', color: '#f2efe6' }) }));
  for (let i = 0; i < 14; i++) { const a = [ox + 1.0 + r() * 6, oy + 5.4], b = [ox + 0.5 + r() * 7, oy + 6.6]; crowd.walk(i % 2 ? [a, b] : [b, a], z, { role: i % 3 ? 'commuter' : 'worker', speed: 0.4 }); }
  for (let i = 0; i < 2; i++) crowd.cluster(ox + 4.4 + i * 2.2, oy + 6.0, 3, z, 0.2, 'worker');
  D.edging(t, { trees: true });
}

// ---- MG Road and Brigade Road ---------------------------------------------------------------------
function mgRoadTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  rowOf(t, 'bengaluru.pub', ox + 0.3, ox + 7.7, oy + 0.3, 1.4, [1.9, 2.3], { h: 2.2 });
  place(t, 'bengaluru.stMarks', ox + 0.5, oy + 3.5);
  colOf(t, 'bengaluru.shop', oy + 3.5, oy + 7.8, ox + 5.9, 1.5, [2.0, 2.3], { h: 2.0 });
  for (let i = 0; i < 16; i++) crowd.walk(i % 2 ? [[ox + 3.0, oy + 2.6 + r() * 0.3], [ox + 5.6, oy + 7.6]] : [[ox + 0.3, oy + 2.8 + r() * 0.4], [ox + 7.7, oy + 2.8 + r() * 0.4]], z, { role: r() < 0.6 ? 'nightout' : 'shopper' });
  for (let i = 0; i < 2; i++) crowd.cluster(ox + 3.6 + i * 1.2, oy + 5.6, 3, z, 0.22, 'nightout');
  P.lanterns(B, [ox + 0.3, oy + 2.4, z + 1.1], [ox + 7.7, oy + 2.4, z + 1.1], 18, '#ffd27a', 0.22, z);
  D.edging(t, { trees: true });
}

// ---- Church Street: a pedestrian lane of bookshops, pubs and cafés ----------------------------------
// The whole block is the street: a pebbled lane runs through it under zigzag
// string lights, between a gateway arch at each end. Along the back, the
// fronts: an old bookshop, a pub with a balcony, a street-art wall over a
// coffee counter, the old café. A busker plays to a ring of listeners,
// bicycles lean by the planters, low shops face the road in front.
function churchStreetTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#ddd2bd');
  const L0 = oy + 2.0, L1 = oy + 5.35, FRONT = oy + 1.9;
  // Pebbles in staggered rows on a darker bed.
  B.flat(rect(ox + 0.05, L0, 7.9, L1 - L0), z + 0.005, '#b3a488', [], KIND.paving);
  const STONES = ['#d8ccb4', '#cdbfa4', '#e2d8c4', '#c7b89c', '#d3c3a8'];
  for (let j = 0, yy = L0 + 0.03; yy < L1 - 0.12; j++, yy += 0.17)
    for (let xx = ox + 0.08 + (j % 2) * 0.12; xx < ox + 7.82; xx += 0.24) B.flat(rect(xx, yy, Math.min(0.2, ox + 7.92 - xx), 0.13), z + 0.01, STONES[Math.floor(r() * STONES.length)], [], KIND.paving);
  // The fronts along the back of the lane.
  place(t, 'bengaluru.bookshop', ox + 0.3, oy + 0.3, { w: 1.9, d: 1.6, h: 2.0 });
  place(t, 'bengaluru.balconyPub', ox + 2.4, oy + 0.3, { w: 2.0, d: 1.6, h: 2.4 });
  place(t, 'bengaluru.muralHouse', ox + 4.6, oy + 0.3, { w: 1.3, d: 1.6, h: 2.7 });
  place(t, 'bengaluru.oldCafe', ox + 6.1, oy + 0.3, { w: 1.0, d: 1.6, h: 1.45 });
  // Low shops in front, facing the road, so the lane stays in view.
  rowOf(t, 'bengaluru.shop', ox + 0.3, ox + 7.7, oy + 5.95, 1.25, [1.9, 2.4], { h: 1.0 });
  // Gateway arches at both ends of the lane.
  BG.streetArch(B, ox + 0.45, L0 + 0.15, L1 - 0.15, z, 'ಚರ್ಚ್ ಸ್ಟ್ರೀಟ್');
  BG.streetArch(B, ox + 6.95, L0 + 0.15, L1 - 0.15, z, 'ಚರ್ಚ್ ಸ್ಟ್ರೀಟ್');
  // Zigzag string lights: from the fronts to poles along the far side and back.
  const POLE_Y = L1 + 0.12, zs = [];
  for (let k = 0, x = ox + 0.9; x < ox + 6.8; k++, x += 1.05) zs.push([x, k % 2 ? POLE_Y : FRONT + 0.06, z + (k % 2 ? 1.12 : 0.98)]);
  zs.forEach(([x, y, zz]) => { if (y === POLE_Y) { B.cyl(x, y, z, 0.022, zz - z + 0.06, '#3a3340', 6); B.sphere(x, y, zz + 0.07, 0.03, '#3a3340', 6); } });
  for (let k = 0; k < zs.length - 1; k++) P.lanterns(B, zs[k], zs[k + 1], 7, k % 2 ? '#ffd27a' : '#ffe8b0', 0.14);
  // Planters between the poles; bicycles leaning by them.
  for (let x = ox + 1.4; x < ox + 6.6; x += 1.05) P.planter(B, x, POLE_Y, z, 0.9);
  for (let i = 0; i < 6; i++) P.bicycle(B, ox + 4.75 + i * 0.22, L1 - 0.32, z, ['#2f6fb3', '#c8372d', '#3a3436', '#e8c33a', '#5e9a4a', '#f6f1e6'][i], 'y');
  // Café tables in front of the bookshop and the old café; drinkers on the pub balcony.
  for (const x of [ox + 1.5, ox + 6.2, ox + 6.75]) { P.umbrellaTable(B, x, oy + 2.75, z, ['#2f6b4f', '#c8372d', '#f6f1e6'][Math.floor(r() * 3)]); crowd.sit(x - 0.24, oy + 2.75, 1, 0, z + 0.1, 'drink', { role: 'diner' }); crowd.sit(x + 0.24, oy + 2.75, -1, 0, z + 0.1, r() < 0.5 ? 'read' : 'drink', { role: 'chatter' }); }
  const BZ = z + (BG.BALCONY.z + 0.05) * 1.35, BY = FRONT + BG.BALCONY.depth * 1.35 * 0.45;
  for (let i = 0; i < 4; i++) crowd.stand(ox + 2.75 + i * 0.42, BY, 0, 1, BZ, i % 2 ? 'drink' : 'stand', { role: 'nightout', free: true });
  // A busker out in front of the pub, playing to a ring of listeners.
  const bx = ox + 3.1, by = oy + 2.62;
  crowd.stand(bx, by, 0, 1, z, 'strum', { role: 'shopper', free: true });
  B.push(B.at(new THREE.SphereGeometry(0.06, 10, 8).scale(1, 1.2, 0.45), bx + 0.02, by + 0.08, z + 0.17), '#b5651d');
  B.push(B.at(new THREE.BoxGeometry(0.2, 0.025, 0.02).rotateZ(0.5), bx - 0.1, by + 0.08, z + 0.24), '#5a3a2a');
  B.box(bx - 0.17, by + 0.3, z, 0.34, 0.14, 0.04, '#3a3340'); B.box(bx - 0.15, by + 0.32, z + 0.01, 0.3, 0.1, 0.035, '#c8372d');   // open case
  for (let i = 0; i < 7; i++) { const a = Math.PI * (0.15 + (i / 6) * 0.7); crowd.stand(bx + Math.cos(a) * 0.7, by + 0.25 + Math.sin(a) * 0.55, -Math.cos(a), -Math.sin(a), z, i % 3 ? 'stand' : 'cheer', { role: i % 2 ? 'nightout' : 'shopper', free: true }); }
  // People strolling the lane both ways.
  for (let i = 0; i < 12; i++) { const y = oy + (i % 2 ? 3.75 : 4.4) + r() * 0.15; crowd.walk(i % 2 ? [[ox + 0.3, y], [ox + 7.6, y]] : [[ox + 7.6, y], [ox + 0.3, y]], z, { role: pick(r, ['nightout', 'walker', 'shopper', 'family']) }); }
  D.edging(t, { trees: true });
}

// ---- Commercial Street bazaar ----------------------------------------------------------------------
function commercialTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  rowOf(t, 'bengaluru.shop', ox + 0.3, ox + 7.7, oy + 0.3, 1.4, [1.8, 2.2], { h: 2.2 });
  colOf(t, 'bengaluru.shop', oy + 2.4, oy + 7.8, ox + 6.0, 1.5, [1.8, 2.2], { h: 2.0 });
  const cols = ['#2f6fb3', '#e2732f', '#d9534f', '#5e9a4a', '#e8c33a', '#7b5ea7'];
  for (let i = 0; i < 6; i++) { const x = ox + 0.7 + i * 0.85, y = oy + 3.0; P.hawker(B, r, x, y, z, cols[i]); crowd.stand(x, y - 0.26, 0, 1, z, 'stand', { role: 'vendor' }); if (r() < 0.7) crowd.stand(x + 0.1, y + 0.45, 0, -1, z, 'stand', { role: 'shopper' }); }
  for (let i = 0; i < 16; i++) crowd.walk(i % 2 ? [[ox + 0.3, oy + 4.0 + r() * 3.4], [ox + 5.6, oy + 4.0 + r() * 3.4]] : [[ox + 5.6, oy + 2.4 + r() * 0.3], [ox + 0.3, oy + 2.4 + r() * 0.3]], z, { role: 'shopper' });
  A.chaiStall(t, ox + 1.0, oy + 6.8, z, 3);
  D.edging(t, { trees: false });
}

// ---- the Bull Temple and the peanut fair ------------------------------------------------------------
function bullTempleTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#e3d9c6');
  // The temple on its rocky rise, steps up to it.
  B.island(ox + 2.6, oy + 1.8, 2.4, 1.8, 0.3, '#c9c0ae', '#a9a49a', z, KIND.paving);
  for (let i = 0; i < 4; i++) B.box(ox + 1.9, oy + 3.6 + i * 0.15, z, 1.4, 0.15, 0.3 - i * 0.075, '#d8cbb3');
  place(t, 'bengaluru.bullTemple', ox + 1.0, oy + 0.4, { z: z + 0.3 });
  // The peanut fair: heaps of groundnuts on mats, sellers, crowds.
  for (let i = 0; i < 8; i++) {
    const x = ox + 0.7 + (i % 4) * 1.15, y = oy + 4.9 + Math.floor(i / 4) * 1.4;
    B.flat(rect(x - 0.3, y - 0.22, 0.6, 0.44), z + 0.005, ['#c8372d', '#2f6fb3', '#e8c33a', '#5e9a4a'][i % 4]);
    B.dome(x, y, z + 0.006, 0.24, 0.16, '#b98a5a');
    crowd.stand(x, y - 0.4, 0, 1, z, 'crouch', { role: 'vendor' });
    if (r() < 0.8) crowd.stand(x + 0.12, y + 0.42, 0, -1, z, 'stand', { role: r() < 0.5 ? 'shopper' : 'devotee' });
  }
  for (let i = 0; i < 10; i++) crowd.walk([[ox + 2.6, oy + 7.8], [ox + 2.6, oy + 4.3]], z, { role: 'devotee', speed: 0.25, offset: i / 10 });
  P.rainTree(B, ox + 6.6, oy + 1.4, z, 1.2); P.bloomTree(B, ox + 7.2, oy + 3.6, z, 1.0, TABEBUIA);
  A.birds(t, { cx: ox + 6.0, cy: oy + 3.0, z, n: 14, kind: 'pigeon', R: 0.6 });
  D.edging(t, { trees: false });
}

// ---- Lalbagh ----------------------------------------------------------------------------------------
function lalbaghTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  lawn(t);
  place(t, 'bengaluru.glasshouse', ox + 1.4, oy + 0.4);
  path(t, ox + 0.3, oy + 3.1, 7.4, 0.5);
  for (const [x, y, w, d] of [[0.4, 3.8, 2.0, 0.6], [5.6, 3.8, 2.0, 0.6]]) P.flowerBed(B, r, ox + x, oy + y, z, w, d);
  // The Lalbagh lake and the Kempegowda tower on its rock.
  B.box(ox + 0.4, oy + 4.8, z, 3.6, 2.6, 0.06, '#d8cfbf'); t.W.flat(rect(ox + 0.48, oy + 4.88, 3.44, 2.44), z + 0.062, '#000');
  t.add(new PathMover({ path: ellipse(ox + 2.2, oy + 6.1, 1.2, 0.8, 20), z: z + 0.06, mode: 'loop', kind: 'boat', speed: 0.12, offset: 0.3, obj: makeBoat(t.ctx.toon, { color: '#e2732f' }) }));
  place(t, 'bengaluru.kempegowdaTower', ox + 5.4, oy + 5.2);
  for (const [x, y] of [[7.4, 0.6], [0.4, 0.6], [4.6, 7.4], [7.4, 7.4]]) P.rainTree(B, ox + x, oy + y, z, 1.15);
  for (const [x, y] of [[4.6, 4.6], [0.5, 7.5]]) P.bloomTree(B, ox + x, oy + y, z, 1.0, JACARANDA);
  for (let i = 0; i < 10; i++) crowd.walk(i % 2 ? [[ox + 0.4, oy + 3.35], [ox + 7.6, oy + 3.35]] : [[ox + 7.6, oy + 3.35], [ox + 0.4, oy + 3.35]], z, { role: i % 3 ? 'walker' : 'jogger', speed: i % 3 ? 0.35 : 0.85 });
  for (let i = 0; i < 6; i++) crowd.sit(ox + 4.4 + (i % 3) * 0.4, oy + 6.4 + Math.floor(i / 3) * 0.3, -1, 0, z + 0.03, 'sit', { role: 'family' });
  A.birds(t, { cx: ox + 2.2, cy: oy + 6.0, z: z + 0.06, n: 8, kind: 'gull', R: 1.0 });
}

// ---- Malleshwaram: tiled houses, the darshini, jasmine sellers ---------------------------------------
function malleshwaramTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#e6dfcf');
  rowOf(t, 'bengaluru.tiledHouse', ox + 0.3, ox + 7.7, oy + 0.3, 1.2, [1.8, 2.2], { h: 0.8 });
  rowOf(t, 'bengaluru.tiledHouse', ox + 0.3, ox + 4.6, oy + 3.0, 1.2, [1.8, 2.2], { h: 0.8 });
  place(t, 'bengaluru.darshini', ox + 5.2, oy + 3.0);
  // The darshini crowd: filter coffee at the standing tables, morning and evening.
  for (const [dx, dy] of [[0.4, 0.75], [1.2, 0.75], [1.9, 0.75]]) for (let k = 0; k < 3; k++) { const a = k * 2.1; crowd.stand(ox + 5.2 + dx + Math.cos(a) * 0.22, oy + 4.3 + dy + Math.sin(a) * 0.22, -Math.cos(a), -Math.sin(a), z, 'drink', { role: 'chai' }); }
  for (let i = 0; i < 4; i++) crowd.stand(ox + 5.5 + i * 0.4, oy + 4.55, 0, -1, z, 'stand', { role: 'chai' });
  // Jasmine and flower sellers along the lane, a cow, schoolkids.
  for (let i = 0; i < 3; i++) { const x = ox + 0.8 + i * 1.3, y = oy + 6.4; B.flat(rect(x - 0.25, y - 0.15, 0.5, 0.3), z + 0.006, '#2f6b4f'); for (let k = 0; k < 6; k++) B.ico(x - 0.18 + k * 0.07, y, z + 0.03, 0.035, k % 2 ? '#f6f1e6' : '#f28c28'); crowd.stand(x, y - 0.3, 0, 1, z, 'crouch', { role: 'vendor' }); }
  for (let i = 0; i < 10; i++) crowd.walk(i % 2 ? [[ox + 0.3, oy + 2.0 + r() * 0.5], [ox + 7.7, oy + 2.0 + r() * 0.5]] : [[ox + 7.7, oy + 7.2 + r() * 0.4], [ox + 0.3, oy + 7.2 + r() * 0.4]], z, { role: i % 3 ? 'walker' : 'student', kid: i % 3 === 0 });
  D.edging(t, { trees: true });
}

// ---- the Ulsoor lakeside -----------------------------------------------------------------------------
function ulsoorTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  lawn(t);
  path(t, ox + 0.3, oy + 6.6, 7.4, 1.0);
  // A boat club pavilion, a playground, ice-cream carts, the lake walk.
  B.box(ox + 0.6, oy + 4.4, z, 2.2, 1.4, 0.8, '#f2efe6'); B.gable(ox + 0.6, oy + 4.4, z + 0.8, 2.2, 1.4, 0.4, '#2f6b4f', '#f2efe6', 'x');
  for (let i = 0; i < 4; i++) B.window('y', ox + 0.85 + i * 0.55, oy + 5.8, z + 0.42, 0.16, 0.3, { trim: '#f6f1e6', mullions: false });
  P.slide(B, ox + 4.4, oy + 4.6, z, '#e8c33a'); P.swings(B, ox + 5.6, oy + 4.6, z); A.swingKids(t, ox + 5.6, oy + 4.6, z);
  for (const x of [3.6, 6.4]) { P.cart(B, ox + x, oy + 6.4, z, '#e88fb4'); crowd.stand(ox + x, oy + 6.1, 0, 1, z, 'stand', { role: 'vendor' }); }
  for (let i = 0; i < 12; i++) crowd.walk(i % 2 ? [[ox + 0.3, oy + 7.1], [ox + 7.7, oy + 7.1]] : [[ox + 7.7, oy + 7.3], [ox + 0.3, oy + 7.3]], z, { role: i % 3 ? 'family' : 'jogger', speed: i % 3 ? 0.3 : 0.8 });
  for (const [x, y] of [[0.6, 0.6], [3.0, 1.4], [5.4, 0.8], [7.4, 2.2], [2.0, 3.0]]) (r() < 0.5 ? P.rainTree(B, ox + x, oy + y, z, 1.1) : P.bloomTree(B, ox + x, oy + y, z, 1.0, r() < 0.5 ? JACARANDA : TABEBUIA));
  D.edging(t, { trees: false });
}

// ---- Tipu's summer palace ------------------------------------------------------------------------------
function tipuTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  lawn(t);
  place(t, 'bengaluru.summerPalace', ox + 2.0, oy + 0.6);
  path(t, ox + 3.6, oy + 3.4, 0.8, 4.6);
  for (const y of [4.4, 6.0]) { B.cyl(ox + 4.0, oy + y, z, 0.4, 0.1, '#d8cbb3', 16); t.W.flat(ellipse(ox + 4.0, oy + y, 0.33, 0.33, 16), z + 0.105, '#000'); }
  for (const [x, y] of [[1.0, 4.6], [7.0, 4.6], [1.0, 6.8], [7.0, 6.8]]) P.flowerBed(B, r, ox + x - 0.5, oy + y - 0.25, z, 1.0, 0.5);
  for (const [x, y] of [[0.6, 1.0], [7.4, 1.0], [0.6, 3.2], [7.4, 3.2]]) P.rainTree(B, ox + x, oy + y, z, 1.05);
  for (let i = 0; i < 4; i++) crowd.cluster(ox + 1.6 + i * 1.6, oy + 3.9 + (i % 2) * 2.6, 3, z, 0.2, i % 2 ? 'family' : 'walker');
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 4.0, oy + 7.8], [ox + 4.0, oy + 3.5]], z, { role: 'walker', speed: 0.3 });
  D.edging(t, { trees: true });
}

// ---- Ulsoor Lake along the front ----------------------------------------------------------------------
function ulsoorLake(ctx) {
  const t = new Tile(ctx, { x: LX0, y: LAKE0, w: LX1 - LX0, d: LAKE1 - LAKE0, h: H, shadow: false }), B = t.B, z = H, r = ctx.r;
  const W0 = LAKE0 + 0.45;
  B.slab(LX0, LAKE0, LX1 - LX0, W0 - LAKE0, H, '#e3d8c4', '#c9bfae', 0, KIND.paving);
  B.slab(LX0, W0, LX1 - LX0, LAKE1 - W0, LOW, '#7aa8b0', '#6a98a0');
  t.W.flat(rect(LX0, W0, LX1 - LX0, LAKE1 - W0), LOW + 0.005, '#000');
  for (let x = LX0 + 0.2; x < LX1; x += 0.12) if (!(x > 24.0 && x < 27.0)) B.cyl(x, W0 - 0.06, z, 0.008, 0.16, '#3a3436', 4);
  for (let x = LX0 + 0.6; x < LX1; x += 2.2) P.lamp(B, x, W0 - 0.2, z);
  // Kensington ghat: steps down into the lake, with people sitting on them.
  for (let i = 0; i < 6; i++) B.box(24.0, W0 + i * 0.14, 0, 3.0, 0.14, H - (i + 1) * 0.035, i % 2 ? '#d8cfbf' : '#cfc5b3');
  for (let i = 0; i < 5; i++) t.crowd.sit(24.3 + i * 0.55, W0 + 0.07 + (i % 3) * 0.14, 0, 1, H - (1 + (i % 3)) * 0.035, 'sit', { role: i % 2 ? 'dusk' : 'family' });
  // Islands with trees, pedal boats on their own loops, a jetty.
  for (const [cx, cy, rx, ry] of [[8.0, 33.9, 1.4, 0.8], [33.0, 34.2, 1.6, 0.9]]) {
    B.island(cx, cy, rx, ry, H, '#9fbf7a', '#8a7a5a', 0, KIND.grass);
    P.rainTree(B, cx - 0.4, cy, H, 1.0); P.bloomTree(B, cx + 0.5, cy + 0.1, H, 0.9, JACARANDA);
  }
  P.pier(B, 15.0, W0, LOW, 0.6, 1.4, H - LOW);
  [[18.0, 33.0, 2.4, 0.7, '#e2732f'], [21.0, 35.3, 3.0, 0.6, '#2f6fb3'], [2.5, 35.4, 3.0, 0.6, '#e8c33a'], [40.0, 33.4, 2.4, 0.8, '#d9534f']].forEach(([cx, cy, rx, ry, c], i) =>
    t.add(new PathMover({ path: ellipse(cx, cy, rx, ry, 24), z: LOW + 0.005, mode: 'loop', kind: 'boat', speed: 0.15, offset: i * 0.27, obj: makeBoat(ctx.toon, { color: c }) })));
  for (let i = 0; i < 12; i++) t.crowd.walk(i % 2 ? [[LX0 + 0.3, LAKE0 + 0.22], [LX1 - 0.3, LAKE0 + 0.22]] : [[LX1 - 0.3, LAKE0 + 0.28], [LX0 + 0.3, LAKE0 + 0.28]], z, { role: i % 3 ? 'walker' : 'jogger', speed: i % 3 ? 0.35 : 0.85 });
  A.birds(t, { cx: 12, cy: 34.5, z: LOW, n: 8, kind: 'gull', R: 2.0 });
  A.birds(t, { cx: 30, cy: 33.8, z: LOW, n: 6, kind: 'gull', R: 1.6 });
  void r;
  return t;
}
