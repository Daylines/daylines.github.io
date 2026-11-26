// Jaipur — pink sandstone. The walled Pink City is laid out on a grid, so
// the 3x3 tiles sit inside a crenellated pink wall with gates where the
// roads leave. The fort rises on its hill at the back.
//
//            Amer fort on its hill | City Palace          | Jantar Mantar
//            Haveli lane           | Hawa Mahal           | Albert Hall + garden
//            Johari bazaar         | Badi Chaupar square  | Marble temple garden
//   wall:    pink ramparts, bastions, gates (the big one front-left)
//   extras:  outskirts.js: Jal Mahal, Nahargarh ridge, stepwell, painted gate,
//            desert camp with a hot-air balloon

import * as THREE from 'three';
import { rect, ellipse, KIND } from '../../engine/build.js';
import { toonMaterial, waterMaterial } from '../../engine/toon.js';
import * as P from '../../engine/props.js';
import * as D from '../../engine/districts.js';
import * as A from '../../engine/activities.js';
import { place } from '../../engine/assets.js';
import { PathMover, makeCamelCart, makeElephant, makeCow, makeCar } from '../../engine/movers.js';
import { mulberry32 } from '../../engine/rng.js';
import { Tile, Assembly } from '../../engine/tiles.js';
import { buildRoads } from '../../engine/roads.js';
import { view } from '../../engine/world.js';
import * as J from './assets.js';
import { outskirts } from './outskirts.js';

const S = 8, G = 3, O = [0, S + G, 2 * (S + G)], H = 0.4;
const SPAN0 = -1.6, SPAN1 = 30.2, BANDS = [S, 2 * S + G];
const LAKE = '#5f9fb5';
const GROUND = '#ecd9c0', GROUND_S = '#d9b9a0';

export function buildJaipur() {
  const r = mulberry32(1727);
  const ctx = { toon: toonMaterial(), water: waterMaterial(LAKE), r, words: { tea: 'चाय' } };
  // Street trees: neem and the odd palm, gulmohar in the gardens.
  ctx.tree = (B, x, y, z, s) => {
    const h = ((Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1 + 1) % 1;
    if (h < 0.55) P.tree(B, x, y, z, s * 1.05, '#7fa55a'); else if (h < 0.8) P.gulmohar(B, x, y, z, s); else P.palm(B, x, y, z, s);
  };

  const roads = new Tile(ctx, { shadow: false, drop: 2, h: 0 });
  const camel = { make: (toon, rr) => makeCamelCart(toon, { load: [['#d9534f', '#e8c33a', '#f6f1e6'], ['#2f6fb3', '#e88fb4', '#e8c33a'], ['#5e9a4a', '#f28c28', '#f6f1e6']][Math.floor(rr() * 3)], turban: ['#e8a23a', '#d9534f', '#e88fb4'][Math.floor(rr() * 3)] }), half: 0.72, speed: 0.45 };
  buildRoads(roads, ctx, {
    S, G, span0: SPAN0, span1: SPAN1, transit: 'none',
    streetNames: { x: ['जौहरी बाज़ार', 'चौड़ा रास्ता'], y: ['त्रिपोलिया बाज़ार', 'एम. आई. रोड'] },
    pave: '#eadccb', road: '#75706a',   // dusty asphalt
    types: ['rickshaw', 'rickshaw', 'rickshaw', 'camel', 'sedan', 'hatch', 'van', 'taxi'],
    paint: ['#f2efe6', '#d9534f', '#3f7fae', '#e8c33a', '#9a9298', '#5f9c95'],
    rickshaw: '#2f6b4f', vehicles: { camel },
  });

  // Flocks crossing the sky over the whole city.
  A.flyovers(roads, { bounds: [-2, -2, 31, 31], kinds: [{ kind: 'pigeon', flocks: 3, n: 9 }, { kind: 'parakeet', flocks: 2, n: 7 }, { kind: 'kite', flocks: 4 }] });
  const grid = [
    [fortTile, cityPalaceTile, jantarMantarTile],
    [haveliTile, hawaMahalTile, albertHallTile],
    [bazaarTile, chauparTile, templeTile],
  ];
  const tiles = [];
  grid.forEach((row, j) => row.forEach((fn, i) => { const t = new Tile(ctx, { x: O[i], y: O[j], w: S, d: S, h: H }); fn(t); tiles.push(t); }));
  const wall = cityWalls(ctx);
  const extras = outskirts(ctx);

  const order = [roads, ...tiles.sort((a, b) => (a.x + a.y) - (b.x + b.y)), wall, ...extras];
  const objects = order.map(t => t.finish());
  const assembly = new Assembly(order);
  return {
    name: 'Jaipur', objects, tiles: order,
    update(dt, t) { assembly.update(t); for (const o of order) o.update(dt, t); },
    replay() { assembly.replay(); },
  };
}

// ---- helpers ----------------------------------------------------------------------------------
function rowOf(t, name, x0, x1, y, d, [a, b], o = {}) {
  const r = t.ctx.r;
  let x = x0;
  while (x1 - x > a * 0.8) {
    const w = Math.min(x1 - x, a + r() * (b - a));
    place(t, name, x, y, { w: w - 0.45, d, ...o });
    x += w;
  }
}
function colOf(t, name, y0, y1, x, w, [a, b], o = {}) {
  const r = t.ctx.r;
  let y = y0;
  while (y1 - y > a * 0.8) {
    const d = Math.min(y1 - y, a + r() * (b - a));
    place(t, name, x, y, { w, d: d - 0.55, ...o });
    y += d;
  }
}
const ground = (t, color = GROUND, kind = KIND.paving) => t.B.slab(t.x, t.y, t.w, t.d, H, color, GROUND_S, 0, kind);
// Visible only by day (elephants, the balloon...): fades its scale with night.
const byDay = o => () => { const n = view.when[3]; o.visible = n < 0.6; };
// A street cow standing about, or ambling a few steps.
function cow(t, x, y, dir = 1, walk = 0) {
  const path = walk ? [[x, y], [x + walk * dir, y]] : [[x, y], [x + 0.01 * dir, y]];
  t.add(new PathMover({ path, z: t.h, mode: walk ? 'pingpong' : 'idle', kind: 'car', speed: 0.05, offset: t.ctx.r(), obj: makeCow(t.ctx.toon, t.ctx.r() < 0.3 ? '#d8cfc2' : '#f1ece2') }));
}

// ---- Amer fort on its hill, with Maota lake below ----------------------------------------------
function fortTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#e3cfa6');
  const walk = J.amerFort(B, r, ox, oy, z);
  // Maota lake at the foot of the hill, with the saffron garden on its island.
  const lx = ox + 0.3, ly = oy + 6.35, lw = 3.9, ld = 1.4;
  B.box(lx - 0.08, ly - 0.08, z, lw + 0.16, ld + 0.16, 0.06, '#d8c3a0');
  t.W.flat(rect(lx, ly, lw, ld), z + 0.065, '#000');
  B.box(lx + 1.3, ly + 0.3, z, 1.2, 0.8, 0.12, '#e3cfa6');
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) B.flat(rect(lx + 1.38 + i * 0.37, ly + 0.38 + j * 0.34, 0.3, 0.28), z + 0.122, (i + j) % 2 ? '#a9cf86' : '#e8b04a', [], KIND.grass);
  // Elephants carrying riders along the rampart walk, by day: one plods up
  // and back (turning round at the ends, so only one walks the path), the
  // other waits for its riders at the mounting block by the gate.
  const walker = t.add(new PathMover({ path: walk.slice(0, 3), z: z + 0.55, mode: 'pingpong', kind: 'dog', speed: 0.13, offset: 0.2, obj: makeElephant(t.ctx.toon, { cloth: '#c8372d' }) }));
  const [ex, ey] = walk[3];
  const waiting = t.add(new PathMover({ path: [[ex, ey], [ex - 0.01, ey]], z: z + 0.55, mode: 'idle', kind: 'dog', offset: 0.5, obj: makeElephant(t.ctx.toon, { cloth: '#2f6fb3' }) }));
  for (const m of [walker, waiting]) t.onUpdate(byDay(m.obj));
  // Visitors on the palace terrace and down by the lake.
  for (let i = 0; i < 6; i++) crowd.stand(ox + 1.9 + i * 0.6, oy + 3.45, 0, 1, z + 1.7, 'stand', { role: i % 2 ? 'walker' : 'family', free: true });
  for (let i = 0; i < 5; i++) crowd.sit(ox + 0.5 + i * 0.8, oy + 7.92, 0, -1, z + 0.06, 'sit', { role: 'dusk' });
  for (let i = 0; i < 4; i++) crowd.walk([[ox + 4.6, oy + 7.85], [ox + 7.7, oy + 7.85]], z, { role: 'walker' });
  P.palm(B, ox + 7.4, oy + 7.1, z, 1.0); P.tree(B, ox + 5.2, oy + 7.2, z, 1.0, '#7fa55a');
  A.birds(t, { cx: ox + 4, cy: oy + 2.5, z: z + 1.7, n: 8, kind: 'pigeon', R: 1.6 });
}

// ---- City Palace -------------------------------------------------------------------------------
function cityPalaceTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#efe2cc');
  // Courtyard paving: a cream field with a pink border grid.
  for (let i = 0; i < 4; i++) B.flat(rect(ox + 0.3 + i * 1.95, oy + 2.4, 0.05, 2.6), z + 0.005, '#e0a08a');
  place(t, 'jaipur.cityPalace', ox + 0.4, oy + 0.3);
  place(t, 'jaipur.receptionHall', ox + 4.6, oy + 2.6, { w: 1.7 });
  colOf(t, 'jaipur.shophouse', oy + 0.3, oy + 2.3, ox + 5.6, 2.1, [1.9, 2.1], { h: 1.6, wall: J.PINK_D });
  // The giant silver urns in the courtyard.
  for (const dx of [0, 0.7]) { const ux = ox + 2.0 + dx, uy = oy + 3.2; B.cyl(ux, uy, z, 0.18, 0.06, '#d8cbb3', 10); B.sphere(ux, uy, z + 0.3, 0.26, '#c9ccd2', 14); B.cyl(ux, uy, z + 0.52, 0.1, 0.14, '#c9ccd2', 10); B.cyl(ux, uy, z + 0.64, 0.14, 0.03, '#c9ccd2', 10); }
  // Charbagh garden in front, with a fountain.
  B.flat(rect(ox + 0.5, oy + 5.3, 7.0, 2.4), z + 0.004, '#a9cf86', [], KIND.grass);
  B.flat(rect(ox + 0.5, oy + 6.4, 7.0, 0.22), z + 0.006, '#e8dcc6', [], KIND.paving);
  B.flat(rect(ox + 3.9, oy + 5.3, 0.22, 2.4), z + 0.006, '#e8dcc6', [], KIND.paving);
  B.cyl(ox + 4.0, oy + 6.5, z, 0.45, 0.1, '#e8dcc6', 20); t.W.flat(ellipse(ox + 4.0, oy + 6.5, 0.38, 0.38, 20), z + 0.105, '#000');
  B.cyl(ox + 4.0, oy + 6.5, z + 0.1, 0.04, 0.25, '#e8dcc6', 8);
  for (const [x, y] of [[1.2, 5.8], [6.8, 5.8], [1.2, 7.3], [6.8, 7.3]]) P.cypress(B, ox + x, oy + y, z, 1.0);
  // Guards in red turbans at the gate, visitors in the court.
  for (const dx of [0, 0.5]) { const g = crowd.stand(ox + 1.6 + dx, oy + 2.35, 0, 1, z, 'stand', { role: 'watchman' }); void g; }
  for (let i = 0; i < 4; i++) crowd.cluster(ox + 1.3 + r() * 5.0, oy + 3.6 + r() * 1.2, 3, z, 0.22, 'chatter');
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 0.4, oy + 4.95], [ox + 7.6, oy + 4.95]], z, { role: i % 2 ? 'walker' : 'family' });
  A.birds(t, { cx: ox + 2.4, cy: oy + 4.0, z, n: 10, kind: 'pigeon', R: 0.6 });
  D.edging(t, { trees: false });
}

// ---- Jantar Mantar ----------------------------------------------------------------------------
function jantarMantarTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#eadbc0');
  for (const [x, y, w, d] of [[0.3, 3.3, 3.6, 1.3], [4.4, 4.9, 3.3, 2.8], [0.3, 6.6, 3.6, 1.1]]) B.flat(rect(ox + x, oy + y, w, d), z + 0.004, '#b7cf8f', [], KIND.grass);
  J.samratYantra(B, ox + 0.5, oy + 1.5, z, 3.6, 2.5);
  J.jaiPrakash(B, ox + 5.7, oy + 1.4, z, 0.85);
  J.jaiPrakash(B, ox + 5.7, oy + 3.4, z, 0.85);
  J.ramYantra(B, ox + 1.2, oy + 5.4, z, 0.6);
  J.ramYantra(B, ox + 2.9, oy + 5.4, z, 0.6);
  J.samratYantra(B, ox + 4.8, oy + 6.0, z, 1.3, 0.9);
  J.samratYantra(B, ox + 6.2, oy + 6.9, z, 1.1, 0.7);
  // Tour groups following a guide, a few sketching.
  for (let i = 0; i < 3; i++) {
    const gx = ox + [2.2, 6.6, 4.3][i], gy = oy + [3.0, 2.4, 4.6][i];
    crowd.stand(gx, gy, 0, -1, z, 'wave', { role: 'worker' });
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI + 0.3; crowd.stand(gx + Math.cos(a) * 0.45, gy + Math.sin(a) * 0.4, -Math.cos(a), -Math.sin(a), z, 'stand', { role: k % 2 ? 'walker' : 'family' }); }
  }
  for (let i = 0; i < 3; i++) crowd.sit(ox + 0.8 + i * 1.2, oy + 7.55, 0, -1, z + 0.03, 'read', { role: 'reader' });
  for (let i = 0; i < 5; i++) crowd.walk([[ox + 0.4, oy + 4.75 + r() * 0.1], [ox + 4.2, oy + 4.75 + r() * 0.1]], z, { role: 'walker' });
  D.edging(t, { trees: true });
}

// ---- haveli lane ---------------------------------------------------------------------------------
function haveliTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  const h1 = J.haveli(B, r, { x: ox + 0.3, y: oy + 0.3, z, w: 4.2, d: 3.6, h: 1.5, wall: '#e9c27a', accent: '#2f6fb3' });
  const h2 = J.haveli(B, r, { x: ox + 4.9, y: oy + 0.3, z, w: 2.8, d: 3.6, h: 1.3, wall: '#e8a58f', accent: '#5e9a4a' });
  rowOf(t, 'jaipur.shophouse', ox + 0.3, ox + 7.7, oy + 5.3, 1.5, [2.2, 2.7], { h: 1.6 });
  // Life in the courts and on the roofs: a nap on the charpai, kites at dusk.
  for (const h of [h1, h2]) {
    const [x0, y0, x1, y1] = h.court;
    crowd.sit((x0 + x1) / 2 + 0.55, (y0 + y1) / 2, 0, 1, H + 0.15, 'sit', { role: 'sitter' });
    crowd.stand(x0 + 0.3, y1 - 0.3, 1, 0, H, 'stand', { role: 'chatter' });
  }
  A.kites(t, [[ox + 1.2, oy + 0.9, h1.roof], [ox + 3.4, oy + 1.2, h1.roof], [ox + 5.6, oy + 0.9, h2.roof], [ox + 7.0, oy + 3.4, h2.roof]], z, { role: 'dusk', kid: false });
  P.laundry(B, ox + 0.5, oy + 4.5, ox + 3.5, oy + 4.5, z, r);
  cow(t, ox + 5.2, oy + 4.6, 1); cow(t, ox + 2.2, oy + 4.8, -1, 0.8);
  A.chaiStall(t, ox + 6.6, oy + 4.6, z, 3);
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 0.3, oy + 4.2 + r() * 0.8], [ox + 7.7, oy + 4.2 + r() * 0.8]], z, { role: r() < 0.5 ? 'walker' : 'shopper' });
  D.edging(t, { trees: false });
}

// ---- Hawa Mahal on the bazaar street ----------------------------------------------------------
function hawaMahalTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  // Behind: the palace courtyard, shophouses round it, a fountain and pigeons.
  rowOf(t, 'jaipur.shophouse', ox + 0.3, ox + 7.7, oy + 0.3, 1.4, [2.2, 2.7], { h: 1.9 });
  B.flat(rect(ox + 0.5, oy + 2.3, 7.0, 3.2), z + 0.004, '#e8dcc6', [], KIND.paving);
  B.cyl(ox + 4.0, oy + 3.9, z, 0.5, 0.12, '#e3d0b6', 20); t.W.flat(ellipse(ox + 4.0, oy + 3.9, 0.42, 0.42, 20), z + 0.125, '#000');
  A.birds(t, { cx: ox + 2.4, cy: oy + 4.2, z, n: 16, kind: 'pigeon', R: 0.7 });
  for (let i = 0; i < 3; i++) crowd.cluster(ox + 5.4 + r() * 1.6, oy + 3.0 + r() * 1.8, 3, z, 0.22, 'chatter');
  // The Palace of Winds on the street front.
  J.hawaMahal(B, ox + 1.3, oy + 5.55, z);
  // On the pavement in front: tourists taking photos, a lassi cart, a camel.
  for (let i = 0; i < 6; i++) crowd.stand(ox + 1.6 + i * 0.85, oy + 7.65, r() - 0.5, -1, z, i % 3 ? 'stand' : 'wave', { role: i % 2 ? 'family' : 'walker' });
  P.cart(B, ox + 0.6, oy + 7.3, z, '#e8c33a'); crowd.stand(ox + 0.6, oy + 7.0, 0, 1, z, 'stand', { role: 'vendor' });
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 0.3, oy + 7.3], [ox + 7.7, oy + 7.3]], z, { role: r() < 0.5 ? 'shopper' : 'walker' });
}

// ---- Albert Hall in its garden ----------------------------------------------------------------
function albertHallTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#a9cf86', KIND.grass);
  B.flat(rect(ox, oy + 4.3, t.w, 3.7), z + 0.004, '#e8dcc6', [], KIND.paving);
  B.flat(rect(ox + 3.6, oy, 0.8, 4.3), z + 0.005, '#e8dcc6', [], KIND.paving);
  place(t, 'jaipur.museum', ox + 1.5, oy + 2.0);
  // Feeding the pigeons on the square before the museum: a famous sight.
  A.birds(t, { cx: ox + 4.0, cy: oy + 5.6, z, n: 34, kind: 'pigeon', R: 1.1 });
  for (const [dx, dy] of [[-1.3, -0.2], [1.3, 0.3], [0.2, 1.3]]) crowd.stand(ox + 4.0 + dx, oy + 5.6 + dy, -dx, -dy, z, 'stand', { role: 'devotee' });
  B.cyl(ox + 1.6, oy + 6.6, z, 0.5, 0.1, '#e3d0b6', 20); t.W.flat(ellipse(ox + 1.6, oy + 6.6, 0.42, 0.42, 20), z + 0.105, '#000'); B.cyl(ox + 1.6, oy + 6.6, z + 0.1, 0.05, 0.3, '#e3d0b6', 8);
  for (const [x, y] of [[0.5, 0.6], [7.5, 0.6], [0.5, 3.6], [7.5, 3.6]]) P.palm(B, ox + x, oy + y, z, 1.05);
  for (const x of [0.6, 7.4]) P.tree(B, ox + x, oy + 2.1, z, 1.0, '#7fa55a');
  for (let i = 0; i < 4; i++) crowd.cluster(ox + 5.4 + r() * 2.0, oy + 4.8 + r() * 2.6, 3, z, 0.22, 'family');
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 4.0, oy + 0.3], [ox + 4.0, oy + 7.6]], z, { role: 'walker' });
  P.cart(B, ox + 6.8, oy + 7.4, z, '#e88fb4'); crowd.stand(ox + 6.8, oy + 7.1, 0, 1, z, 'stand', { role: 'vendor' });
  D.edging(t, { trees: false });
}

// ---- Johari bazaar --------------------------------------------------------------------------------
function bazaarTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  rowOf(t, 'jaipur.shophouse', ox + 0.3, ox + 7.7, oy + 0.3, 1.5, [2.0, 2.5], { h: 2.0 });
  colOf(t, 'jaipur.shophouse', oy + 4.4, oy + 7.8, ox + 5.9, 1.6, [1.6, 1.8], { h: 1.8 });
  // The lane: stalls of cloth, bangles, blue pottery and mojaris under canopies.
  const kinds = ['cloth', 'bangles', 'pottery', 'mojari', 'cloth', 'bangles'];
  kinds.forEach((k, i) => {
    const x = ox + 0.7 + i * 1.15, y = oy + 2.85;
    place(t, `jaipur.stall.${k}`, x - 0.35, y - 0.22);
    crowd.stand(x, y - 0.35, 0, 1, z, 'stand', { role: 'vendor' });
    if (r() < 0.75) crowd.stand(x + 0.08, y + 0.48, 0, -1, z, 'stand', { role: 'shopper' });
  });
  J.sweetCounter(B, ox + 1.2, oy + 5.0, z); crowd.stand(ox + 1.2, oy + 4.72, 0, 1, z, 'stand', { role: 'vendor' });
  A.eaters(t, ox + 1.2, oy + 5.3, z, [], 3, 'nightout');
  A.chaiStall(t, ox + 3.6, oy + 6.6, z, 3);
  // Lanterns strung across the lane glow at night.
  for (const yy of [2.25, 3.75]) P.lanterns(B, [ox + 0.3, oy + yy, z + 0.95], [ox + 7.7, oy + yy, z + 0.95], 16, yy < 3 ? '#e2732f' : '#e8c33a', 0.22, z);
  for (let i = 0; i < 12; i++) crowd.walk(i % 2 ? [[ox + 0.3, oy + 3.4 + r() * 0.6], [ox + 7.7, oy + 3.4 + r() * 0.6]] : [[ox + 7.7, oy + 3.4 + r() * 0.6], [ox + 0.3, oy + 3.4 + r() * 0.6]], z, { role: r() < 0.6 ? 'shopper' : 'walker' });
  cow(t, ox + 4.6, oy + 5.4, -1); cow(t, ox + 2.4, oy + 7.2, 1, 1.0);
  D.edging(t, { trees: false });
}

// ---- Badi Chaupar: the market square --------------------------------------------------------------
function chauparTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  colOf(t, 'jaipur.shophouse', oy + 0.4, oy + 7.8, ox + 6.0, 1.6, [2.2, 2.6], { h: 1.9 });
  // The square: a raised round platform with the old water tank and pigeons.
  const cx = ox + 2.9, cy = oy + 3.0;
  B.cyl(cx, cy, z, 1.3, 0.16, '#e3cfb2', 32);
  B.cyl(cx, cy, z + 0.16, 0.9, 0.1, '#d9b9a0', 28);
  t.W.flat(ellipse(cx, cy, 0.82, 0.82, 28), z + 0.265, '#000');
  B.cyl(cx, cy, z + 0.26, 0.08, 0.35, '#f6f2ea', 8); J.chhatri(B, cx, cy, z + 0.61, 0.6, J.PINK);
  A.birds(t, { cx: cx + 1.6, cy: cy + 1.7, z, n: 28, kind: 'pigeon', R: 0.9 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; crowd.sit(cx + Math.cos(a) * 1.3, cy + Math.sin(a) * 1.3, Math.cos(a), Math.sin(a), z + 0.16, 'sit', { role: i % 2 ? 'chatter' : 'sitter' }); }
  // A small temple at the corner, flower sellers, a traffic policeman's stand.
  place(t, 'jaipur.temple', ox + 0.4, oy + 5.2, { });
  for (const x of [3.5, 4.3]) { place(t, 'jaipur.stall.cloth', ox + x - 0.35, oy + 6.1); crowd.stand(ox + x, oy + 5.85, 0, 1, z, 'stand', { role: 'vendor' }); }
  B.cyl(ox + 4.9, oy + 0.9, z, 0.22, 0.2, '#f6f2ea', 12); B.cyl(ox + 4.9, oy + 0.9, z + 0.2, 0.02, 0.55, '#3a3436', 4); B.cone(ox + 4.9, oy + 0.9, z + 0.7, 0.3, 0.12, '#d9534f', 10);
  crowd.stand(ox + 4.9, oy + 0.9, 0, 1, z + 0.2, 'wave', { role: 'worker', free: true });
  for (let i = 0; i < 10; i++) crowd.walk([[ox + 0.3 + r() * 0.5, oy + 0.3 + r() * 7], [ox + 5.6, oy + 0.3 + r() * 7]], z, { role: r() < 0.5 ? 'shopper' : 'walker' });
  cow(t, ox + 1.2, oy + 1.2, 1);
  D.edging(t, { trees: false });
}

// ---- the marble temple in its garden ------------------------------------------------------------
function templeTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#a9cf86', KIND.grass);
  // A raised terrace with steps, the temple on it.
  B.box(ox + 1.6, oy + 0.6, z, 4.8, 4.0, 0.3, '#ece4d6');
  for (let i = 0; i < 4; i++) B.box(ox + 3.2, oy + 4.6 + i * 0.16, z, 1.6, 0.16, 0.3 - i * 0.075, '#ece4d6');
  place(t, 'jaipur.temple', ox + 2.7, oy + 1.0, { z: z + 0.3 });
  B.flat(rect(ox + 3.6, oy + 5.2, 0.8, 2.8), z + 0.005, '#e8dcc6', [], KIND.paving);
  for (const [x, y] of [[0.8, 5.6], [7.2, 5.6], [0.8, 7.3], [7.2, 7.3]]) P.flowerBed(B, r, ox + x - 0.4, oy + y - 0.2, z, 0.8, 0.4);
  for (const [x, y] of [[0.6, 1.0], [7.4, 1.0], [0.6, 3.5], [7.4, 3.5]]) P.tree(B, ox + x, oy + y, z, 1.05, '#6f9e50');
  // Devotees climbing the steps and sitting on the lawn.
  const q = [[ox + 4.0, oy + 7.8], [ox + 4.0, oy + 4.6], [ox + 4.0, oy + 4.2]];
  for (let i = 0; i < 10; i++) crowd.walk(i % 2 ? q : [...q].reverse(), z, { role: 'devotee', speed: 0.22, offset: i / 10 });
  for (let i = 0; i < 6; i++) crowd.sit(ox + 1.0 + r() * 2.0, oy + 5.6 + r() * 2.0, 1, 0, z + 0.03, 'sit', { role: 'family' });
  for (let i = 0; i < 4; i++) crowd.sit(ox + 2.2 + i * 1.1, oy + 4.45, 0, 1, z + 0.3, 'sit', { role: 'devotee' });
  D.edging(t, { trees: false });
}

// ---- the city wall, its bastions and gates -----------------------------------------------------
function cityWalls(ctx) {
  const t = new Tile(ctx, { x: SPAN0 - 0.6, y: SPAN0 - 0.6, w: SPAN1 - SPAN0 + 1.2, d: SPAN1 - SPAN0 + 1.2, shadow: false, h: 0, drop: 5 }), B = t.B;
  const lo = SPAN0 - 0.37, hi = SPAN1 + 0.05, T = 0.32;
  // Along each edge, break the wall where the roads leave and put a gate in.
  const gaps = BANDS.map(b => [b - 0.15, b + G + 0.15]);
  const runs = (a, b) => { const out = []; let s = a; for (const [g0, g1] of gaps) { out.push([s, g0]); s = g1; } out.push([s, b]); return out; };
  for (const [a, b] of runs(lo, hi + T)) { J.cityWall(B, a, hi, b, hi + T, 0); J.cityWall(B, a, lo, b, lo + T, 0); }
  for (const [a, b] of runs(lo, hi + T)) { J.cityWall(B, hi, a, hi + T, b, 0); J.cityWall(B, lo, a, lo + T, b, 0); }
  BANDS.forEach((b, i) => {
    J.cityGate(B, b - 0.15, hi - 0.14, 0, { span: G - 0.6, depth: 0.6, axis: 'x', big: i === 0 });
    J.cityGate(B, hi - 0.14, b - 0.15, 0, { span: G - 0.6, depth: 0.6, axis: 'y', big: i === 1 });
    J.cityGate(B, b - 0.15, lo - 0.14, 0, { span: G - 0.6, depth: 0.6, axis: 'x' });
    J.cityGate(B, lo - 0.14, b - 0.15, 0, { span: G - 0.6, depth: 0.6, axis: 'y' });
  });
  for (const [x, y] of [[lo + T / 2, lo + T / 2], [hi + T / 2, lo + T / 2], [lo + T / 2, hi + T / 2], [hi + T / 2, hi + T / 2]]) J.bastion(B, x, y, 0, 0.62, 1.05);
  // Lamps on the gates and along the wall: the walls glow at night.
  for (let s = lo + 1.2; s < hi; s += 2.4) if (!gaps.some(([g0, g1]) => s > g0 - 0.3 && s < g1 + 0.3)) {
    B.withKind(KIND.lamp, () => { B.sphere(s, hi + T + 0.02, 0.55, 0.04, '#ffd27a', 6); B.sphere(hi + T + 0.02, s, 0.55, 0.04, '#ffd27a', 6); });
  }
  void makeCar; void THREE;
  return t;
}
