// Kolkata — taxi yellow. The city sits on the east bank of the Hooghly: the
// river runs along the front, and the Howrah Bridge carries the road at the
// front-left straight across it to Howrah Station on the far bank. Further
// downstream the cable-stayed Vidyasagar Setu crosses to the botanical garden.
// Blue-and-cream trams run under their wires; the taxis are yellow Ambassadors.
//
//   4 x 3 tiles, back to front:
//     Writers' Building | New Market   | College Street  | Burrabazar + Nakhoda Masjid
//     Maidan            | Victoria     | St Paul's       | Park Street + the old cemetery
//     Prinsep Ghat      | para + pandal| Kumartuli       | Kalighat temple + Adi Ganga
//   river:   the Strand, ghat steps, noukas, a ferry, Howrah Bridge, Vidyasagar Setu
//   extras:  outskirts.js: Howrah Station, Dakshineswar, the botanical garden's
//            great banyan, the Sundarbans, Eden Gardens

import * as THREE from 'three';
import { rect, ellipse, KIND, colorize, prep } from '../../engine/build.js';
import { toonMaterial, waterMaterial } from '../../engine/toon.js';
import * as P from '../../engine/props.js';
import * as D from '../../engine/districts.js';
import * as A from '../../engine/activities.js';
import { place } from '../../engine/assets.js';
import { PathMover, makeCar, makeBus, makeCityBus, makeThela, makeHandRickshaw, makeNouka, makeBuggy, makeBoat } from '../../engine/movers.js';
import { mulberry32 } from '../../engine/rng.js';
import { Tile, Assembly } from '../../engine/tiles.js';
import { buildRoads } from '../../engine/roads.js';
import { K, view } from '../../engine/world.js';
import * as KO from './assets.js';
import * as M from '../mumbai/assets.js';
import { outskirts } from './outskirts.js';
import { elevatedRail, railTrains } from '../../engine/rail.js';

const S = 8, G = 3, O = [0, S + G, 2 * (S + G), 3 * (S + G)], H = 0.4, LOW = 0.22;
const SPAN0 = -1.6, SPAN1 = 41.2, SPANX1 = 41.2;
const XB = [S, 2 * S + G, 3 * S + 2 * G], YB = [S, 2 * S + G, 3 * S + 2 * G];
const RIVER0 = 41.2, RIVER1 = 49.0, RX0 = -4.0, RX1 = 46.0;
const BRIDGE = { x0: XB[0], x1: XB[0] + G, deckZ: 0.72 };
const SETU = { x0: XB[2], x1: XB[2] + G, deckZ: 0.72 };          // at the end of the third avenue
const TRAM_STOPS = [3.2, 13.5, 24.5, 35.6];                       // mid-block on the tram streets
const mid = b => b + G / 2;
const RIVER = '#6f98a3';

export function buildKolkata() {
  const r = mulberry32(1690);
  const ctx = { toon: toonMaterial(), water: waterMaterial(RIVER), r, words: { tea: 'চা' } };
  ctx.tree = (B, x, y, z, s) => {
    const h = ((Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1 + 1) % 1;
    if (h < 0.45) P.tree(B, x, y, z, s * 1.05, '#6f9e50'); else if (h < 0.75) P.gulmohar(B, x, y, z, s); else P.palm(B, x, y, z, s);
  };

  const roads = new Tile(ctx, { shadow: false, drop: 2, h: 0 });
  const amb = (color) => ({ make: toon => makeCar(toon, { type: 'ambassador', color }), half: 0.49, speed: 1.05 });
  roads.traffic = buildRoads(roads, ctx, {
    S, G, span0: SPAN0, span1: SPAN1, spanX1: SPANX1, xBands: XB, yBands: YB, transit: 'tram', tramStops: TRAM_STOPS, tramLabel: 'ট্রাম',
    streetNames: { x: ['চৌরঙ্গী রোড', 'কলেজ স্ট্রিট', 'রাসবিহারী অ্যাভিনিউ'], y: ['পার্ক স্ট্রিট', 'বিধান সরণি', 'শেক্সপিয়র সরণি'] },
    // The first and third avenues ramp up and carry on over the two bridges.
    bridges: [BRIDGE, SETU].map(b => ({ band: b.x0, deckZ: b.deckZ, ramp: [RIVER0 - 4.0, RIVER0], to: RIVER1 })),
    trams: [{ color: '#3f6fa8', band: '#f2ead8' }, { color: '#f2ead8', band: '#3f6fa8' }],
    types: ['taxi', 'taxi', 'taxi', 'taxi', 'taxi', 'gov', 'rick', 'bus', 'thela', 'sedan', 'hatch'],
    paint: ['#f2efe6', '#d9534f', '#3f7fae', '#9a9298', '#5f9c95'],
    vehicles: {
      taxi: amb(KO.TAXI), gov: amb('#f6f3ec'),
      rick: { make: (toon, rr) => makeHandRickshaw(toon, { rider: rr() < 0.6 }), half: 0.36, speed: 0.38 },
      thela: { make: (toon, rr) => makeThela(toon, { load: rr() < 0.5 ? ['#e8dcc0', '#d8c3a0', '#c9b48e'] : ['#c86a4c', '#e8c33a', '#5e9a4a'] }), half: 0.4, speed: 0.32 },
      bus: { make: (toon, rr) => makeCityBus(toon, { ...[{ color: '#3f7fae', band: '#e8c33a' }, { color: '#e8c33a', band: '#c8372d' }, { color: '#f2ead8', band: '#2f6b4f' }][Math.floor(rr() * 3)], dest: ['হাওড়া', 'এসপ্ল্যানেড', 'শ্যামবাজার', 'গড়িয়া', 'বেহালা'][Math.floor(rr() * 5)] }), half: 0.8, speed: 0.8 },
    },
  });

  // The metro: up the second avenue, across the top of the city, down the
  // third, on a viaduct over the medians (the cross streets carry trams).
  const inJunction = (x, y) => XB.some(b => x > b - 0.7 && x < b + G + 0.7) && YB.some(b => y > b - 0.7 && y < b + G + 0.7);
  const END = 38.4;   // both arms end at a terminus a block short of the river
  const metro = elevatedRail(roads, [[mid(XB[1]), END], [mid(XB[1]), SPAN0 + 0.75], [mid(XB[2]), SPAN0 + 0.75], [mid(XB[2]), END]], {
    z: 1.75, R: 1.5, noPillar: (x, y) => inJunction(x, y) || y > RIVER0 - 4.3, roof: '#6a4fa0', label: 'মেট্রো',   // no piers on the bridge ramps
    stations: [{ x: mid(XB[1]), y: 36.6 }, { x: mid(XB[1]), y: 14.9 }, { x: mid(XB[1]), y: 3.2 }, { x: mid(XB[2]), y: 14.9 }, { x: mid(XB[2]), y: 36.6 }],
  });
  for (const x of [mid(XB[1]), mid(XB[2])]) roads.B.box(x - 0.4, END - 0.05, 1.75, 0.8, 0.25, 0.25, '#6a4fa0');   // buffer stops
  railTrains(roads, metro, { n: 4, perDir: 2, body: '#dfe3e8', band: '#6a4fa0' });

  // Flocks crossing the sky over the whole city.
  A.flyovers(roads, { bounds: [-2, -2, 42, 46], kinds: [{ kind: 'crow', flocks: 3, n: 7 }, { kind: 'pigeon', flocks: 2, n: 9 }, { kind: 'gull', flocks: 1, n: 6 }, { kind: 'kite', flocks: 4 }] });
  const grid = [
    [libraryTile, museumTile, edenTile, marblePalaceTile],
    [writersTile, newMarketTile, collegeStreetTile, burrabazarTile],
    [maidanTile, victoriaTile, stPaulsTile, parkStreetTile],
    [prinsepTile, paraTile, kumartuliTile, kalighatTile],
  ];
  const tiles = [];
  grid.forEach((row, j) => row.forEach((fn, i) => { const t = new Tile(ctx, { x: O[i], y: O[j], w: S, d: S, h: H }); fn(t); tiles.push(t); }));
  const river = hooghly(ctx);
  const extras = outskirts(ctx);

  const order = [roads, ...tiles.sort((a, b) => (a.x + a.y) - (b.x + b.y)), river, ...extras];
  const objects = order.map(t => t.finish());
  const assembly = new Assembly(order);
  return {
    name: 'Kolkata', objects, tiles: order,
    update(dt, t) { assembly.update(t); for (const o of order) o.update(dt, t); },
    replay() { assembly.replay(); },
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
const ground = (t, color = '#e9e1d2', kind = KIND.paving) => t.B.slab(t.x, t.y, t.w, t.d, H, color, '#d2c8b6', 0, kind);

// Football on the Maidan: two goals, a ball skipping about, players chasing it.
function football(t, cx, cy, z, { w = 3.6, d = 2.2, n = 8 } = {}) {
  const { B, crowd } = t, r = t.ctx.r;
  for (const s of [-1, 1]) {
    const gx = cx + (s * w) / 2;
    for (const dy of [-0.3, 0.3]) B.cyl(gx, cy + dy, z, 0.015, 0.28, '#f6f2ea', 5);
    B.box(gx - 0.01, cy - 0.3, z + 0.27, 0.02, 0.6, 0.02, '#f6f2ea');
  }
  B.flat(rect(cx - 0.01, cy - d / 2, 0.02, d), z + 0.006, '#f6f2ea');
  const ball = new THREE.Mesh(colorize(prep(new THREE.SphereGeometry(0.04, 10, 8)), '#f6f2ea'), t.ctx.toon);
  t.addObject(ball);
  const ballAt = time => [cx + Math.sin(time * 0.55) * w * 0.38 + Math.sin(time * 1.7) * 0.25, cy + Math.cos(time * 0.8) * d * 0.32];
  const players = [];
  for (let i = 0; i < n; i++) {
    const home = [cx + (i % 2 ? 1 : -1) * (0.3 + r() * w * 0.4), cy + (r() - 0.5) * d * 0.8];
    const p = crowd.walk([home, [home[0] + (r() - 0.5) * 0.8, home[1] + (r() - 0.5) * 0.6]], z, { role: 'player', speed: 0.7 + r() * 0.3 });
    players.push(p);
  }
  t.onUpdate((dt, time) => {
    const [bx, by] = ballAt(time), on = view.when[3] < 0.5;
    ball.visible = on;
    ball.position.set(bx * K, (z + 0.04 + Math.abs(Math.sin(time * 4)) * 0.08) * K, by * K);
  });
  return players;
}

// ---- the National Library in its grounds ------------------------------------------------------------
function libraryTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#a9cf86', KIND.grass);
  place(t, 'kolkata.library', ox + 0.4, oy + 0.4);
  // The long drive up to the portico, lawns either side, readers under the trees.
  B.flat(rect(ox + 3.5, oy + 3.4, 1.0, 4.6), z + 0.005, '#e3d8c4', [], KIND.paving);
  B.flat(ellipse(ox + 4.0, oy + 5.4, 1.2, 0.8, 28), z + 0.006, '#e3d8c4', [], KIND.paving);
  B.cyl(ox + 4.0, oy + 5.4, z, 0.5, 0.12, '#e8dcc6', 20); t.W.flat(ellipse(ox + 4.0, oy + 5.4, 0.42, 0.42, 20), z + 0.125, '#000');
  for (const [x, y] of [[0.8, 4.0], [2.2, 6.8], [6.0, 6.8], [7.2, 4.0], [0.8, 7.2], [7.2, 7.2]]) P.tree(B, ox + x, oy + y, z, 1.2, '#5e8f45');
  for (const [x, y] of [[1.6, 5.0], [6.4, 5.2], [1.4, 6.0], [6.6, 6.0]]) { crowd.sit(ox + x, oy + y, 1, 0, z + 0.03, 'read', { role: 'reader' }); crowd.sit(ox + x + 0.25, oy + y + 0.1, -0.5, 0, z + 0.03, 'read', { role: 'student' }); }
  for (let i = 0; i < 8; i++) crowd.walk([[ox + 3.8 + (i % 2) * 0.4, oy + 7.8], [ox + 3.8 + (i % 2) * 0.4, oy + 3.5]], z, { role: i % 3 ? 'student' : 'reader', speed: 0.3 });
  void r;
}

// ---- the Indian Museum --------------------------------------------------------------------------------
function museumTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  place(t, 'kolkata.indianMuseum', ox + 0.6, oy + 0.4);
  B.flat(rect(ox + 0.3, oy + 4.3, 7.4, 3.4), z + 0.005, '#efe6d4', [], KIND.paving);
  for (const x of [1.0, 7.0]) P.tree(B, ox + x, oy + 5.0, z, 1.1, '#6f9e50');
  // School groups and visitors on the forecourt, a jhalmuri cart.
  for (let i = 0; i < 3; i++) { const gx = ox + 2.0 + i * 2.0, gy = oy + 5.6; crowd.stand(gx, gy - 0.5, 0, 1, z, 'wave', { role: 'worker' }); for (let k = 0; k < 6; k++) crowd.stand(gx - 0.5 + (k % 3) * 0.5, gy + Math.floor(k / 3) * 0.4, 0, -1, z, 'stand', { role: 'student', kid: true }); }
  for (let i = 0; i < 8; i++) crowd.walk([[ox + 0.3, oy + 7.3 + r() * 0.3], [ox + 7.7, oy + 7.3 + r() * 0.3]], z, { role: i % 2 ? 'walker' : 'family' });
  P.hawker(B, r, ox + 7.0, oy + 7.0, z, '#e2732f'); crowd.stand(ox + 7.0, oy + 6.75, 0, 1, z, 'stand', { role: 'vendor' });
  KO.pillarBox(B, ox + 0.5, oy + 7.6, z);
  D.edging(t, { trees: false });
}

// ---- Eden Gardens, with the Burmese pagoda in its grounds ------------------------------------------------
function edenTile(t) {
  D.stadium(t, {});
  KO.pagoda(t.B, t.x + 0.75, t.y + 7.2, H);
}

// ---- the Marble Palace and its statue garden ---------------------------------------------------------------
function marblePalaceTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#a9cf86', KIND.grass);
  place(t, 'kolkata.marblePalace', ox + 1.4, oy + 0.4);
  B.flat(rect(ox + 0.4, oy + 3.6, 7.2, 4.0), z + 0.004, '#efe9dd', [], KIND.paving);
  B.cyl(ox + 4.0, oy + 5.4, z, 0.7, 0.14, '#e8e4dc', 24); t.W.flat(ellipse(ox + 4.0, oy + 5.4, 0.6, 0.6, 24), z + 0.145, '#000');
  B.cyl(ox + 4.0, oy + 5.4, z + 0.14, 0.06, 0.35, '#f2efe8', 8); B.sphere(ox + 4.0, oy + 5.4, z + 0.52, 0.08, '#f2efe8', 8);
  for (const [x, y] of [[1.0, 4.2], [2.2, 4.2], [5.8, 4.2], [7.0, 4.2], [1.0, 6.8], [2.2, 6.8], [5.8, 6.8], [7.0, 6.8]]) KO.marbleStatue(B, ox + x, oy + y, z, 1.2);
  for (const [x, y] of [[0.5, 1.0], [0.5, 3.0], [7.5, 1.2], [7.5, 3.0]]) P.cypress(B, ox + x, oy + y, z, 1.1);
  A.birds(t, { cx: ox + 4.0, cy: oy + 6.4, z, n: 10, kind: 'pigeon', R: 0.7 });
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 0.6, oy + 5.6 + (i % 3) * 0.3], [ox + 7.4, oy + 5.6 + (i % 3) * 0.3]], z, { role: i % 2 ? 'walker' : 'family', speed: 0.25 });
  void r;
}

// ---- Writers' Building and Lal Dighi --------------------------------------------------------------
function writersTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  KO.writers(B, ox + 0.8, oy + 0.3, z, 6.4, 1.8, 2.0);
  // Lal Dighi: the old tank in the square, with steps and a railing.
  const lx = ox + 1.0, ly = oy + 3.2, lw = 6.0, ld = 3.1;
  B.flat(rect(ox + 0.3, oy + 2.7, 7.4, 4.3), z + 0.004, '#a9cf86', [], KIND.grass);
  B.box(lx - 0.15, ly - 0.15, z, lw + 0.3, ld + 0.3, 0.06, '#d8cfbf');
  t.W.flat(rect(lx, ly, lw, ld), z + 0.062, '#000');
  for (let u = lx - 0.1; u < lx + lw + 0.1; u += 0.12) { B.cyl(u, ly - 0.12, z + 0.06, 0.008, 0.14, '#3a3436', 4); B.cyl(u, ly + ld + 0.12, z + 0.06, 0.008, 0.14, '#3a3436', 4); }
  B.box(lx - 0.1, ly + ld + 0.11, z + 0.19, lw + 0.2, 0.012, 0.012, '#3a3436');
  for (const x of [0.5, 7.5]) for (const y of [2.9, 6.8]) P.tree(B, ox + x, oy + y, z, 1.05, '#6f9e50');
  // Office crowds at the morning rush and in the evening, a chai stall at the corner.
  for (let i = 0; i < 10; i++) crowd.walk(i % 2 ? [[ox + 0.3, oy + 2.5], [ox + 7.7, oy + 2.5]] : [[ox + 7.7, oy + 7.55], [ox + 0.3, oy + 7.55]], z, { role: 'commuter', speed: 0.42 + r() * 0.1 });
  A.chaiStall(t, ox + 7.2, oy + 7.2, z, 3);
  KO.pillarBox(B, ox + 0.5, oy + 7.6, z);
  for (let i = 0; i < 4; i++) crowd.sit(ox + 1.6 + i * 1.3, oy + 6.7, 0, -1, z + 0.03, 'read', { role: 'reader' });
  A.birds(t, { cx: ox + 4, cy: oy + 4.7, z: z + 0.06, n: 8, kind: 'gull', R: 1.8 });
  D.edging(t, { trees: false });
}

// ---- New Market ---------------------------------------------------------------------------------
function newMarketTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  KO.newMarket(B, ox + 0.4, oy + 0.4, z);
  colOf(t, 'kolkata.house', oy + 0.4, oy + 7.8, ox + 6.0, 1.6, [2.2, 2.6], { h: 1.6, shops: true });
  // Hawkers spread along the pavement in front, shoppers squeezing past.
  const cols = ['#2f6fb3', '#e2732f', '#d9534f', '#5e9a4a', '#e8c33a'];
  for (let i = 0; i < 6; i++) {
    const x = ox + 0.7 + i * 0.85, y = oy + 3.6;
    P.hawker(B, r, x, y, z, cols[i % cols.length]);
    crowd.stand(x, y - 0.26, 0, 1, z, 'stand', { role: 'vendor' });
    if (r() < 0.7) crowd.stand(x + 0.1, y + 0.45, 0, -1, z, 'stand', { role: 'shopper' });
  }
  M.foodCart(B, ox + 1.2, oy + 5.6, z, 'panipuri'); A.eaters(t, ox + 1.2, oy + 5.75, z, [], 3, 'shopper');
  M.foodCart(B, ox + 3.6, oy + 5.6, z, 'juice'); A.eaters(t, ox + 3.6, oy + 5.75, z, [], 2, 'shopper');
  for (let i = 0; i < 12; i++) crowd.walk(i % 2 ? [[ox + 0.3, oy + 4.5 + r() * 0.5], [ox + 5.6, oy + 4.5 + r() * 0.5]] : [[ox + 5.6, oy + 6.6 + r() * 0.6], [ox + 0.3, oy + 6.6 + r() * 0.6]], z, { role: 'shopper' });
  P.lanterns(B, [ox + 0.4, oy + 4.15, z + 0.9], [ox + 5.6, oy + 4.15, z + 0.9], 12, '#e8c33a', 0.22, z);
  D.edging(t, { trees: false });
}

// ---- College Street: book stalls, the coffee house, the college -----------------------------------
function collegeStreetTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  place(t, 'kolkata.college', ox + 0.3, oy + 0.3, { w: 4.3, d: 1.5 });
  place(t, 'kolkata.coffeeHouse', ox + 5.0, oy + 0.3, { w: 2.7, d: 1.6 });
  // Two long rows of book stalls with the lane between them.
  for (const y of [3.0, 4.7]) for (let i = 0; i < 10; i++) {
    const x = ox + 0.55 + i * 0.72;
    KO.bookStall(B, r, x, oy + y, z);
    if (r() < 0.7) crowd.stand(x, oy + y - 0.35, 0, 1, z, 'stand', { role: 'vendor' });
    if (r() < 0.65) crowd.stand(x + (r() - 0.5) * 0.2, oy + y + 0.62, 0, -1, z, r() < 0.5 ? 'read' : 'stand', { role: 'browser' });
  }
  rowOf(t, 'kolkata.house', ox + 0.3, ox + 7.7, oy + 6.2, 1.4, [2.2, 2.7], { h: 1.6, shops: true });
  // The coffee house terrace: tables of students arguing over cups.
  for (let i = 0; i < 3; i++) { const x = ox + 5.4 + i * 0.75; P.umbrellaTable(B, x, oy + 2.3, z, '#2f6b4f'); crowd.sit(x - 0.24, oy + 2.3, 1, 0, z + 0.1, 'drink', { role: 'adda' }); crowd.sit(x + 0.24, oy + 2.3, -1, 0, z + 0.1, 'drink', { role: 'student' }); }
  for (let i = 0; i < 8; i++) crowd.walk(i % 2 ? [[ox + 0.3, oy + 3.95], [ox + 7.7, oy + 3.95]] : [[ox + 7.7, oy + 3.85], [ox + 0.3, oy + 3.85]], z, { role: i % 3 ? 'browser' : 'student' });
  D.edging(t, { trees: false });
}

// ---- the Maidan: Shaheed Minar and football ----------------------------------------------------------
function maidanTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#a9cf86', KIND.grass);
  B.scaled(ox + 1.6, oy + 1.7, z, 1.45, () => KO.shaheedMinar(B, ox + 1.6, oy + 1.7, z));
  B.flat(ellipse(ox + 1.6, oy + 1.7, 1.2, 1.2, 24), z + 0.004, '#e3d8c4', [], KIND.paving);
  football(t, ox + 4.6, oy + 4.4, z, { w: 4.4, d: 2.8, n: 10 });
  A.gullyCricket(t, ox + 2.0, oy + 6.6, z, { fielders: 3, kids: true, angle: 0.3 });
  for (const [x, y] of [[6.8, 1.2], [4.8, 1.0], [7.3, 7.3], [0.7, 4.6]]) P.tree(B, ox + x, oy + y, z, 1.1, '#6f9e50');
  for (let i = 0; i < 5; i++) crowd.sit(ox + 3.0 + i * 0.6, oy + 2.4, 0, 1, z + 0.03, 'sit', { role: 'gully' });
  for (let i = 0; i < 4; i++) crowd.walk([[ox + 0.3, oy + 0.4 + i * 0.2], [ox + 7.7, oy + 0.4 + i * 0.2]], z, { role: i % 2 ? 'jogger' : 'walker', speed: i % 2 ? 0.8 : 0.35 });
  void r;
}

// ---- Victoria Memorial and its gardens -------------------------------------------------------------
function victoriaTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#a9cf86', KIND.grass);
  // The memorial, scaled up to fill its grounds.
  B.scaled(ox + 4.0, oy + 0.15, z, 1.15, () => KO.victoriaMemorial(B, ox + 1.2, oy + 0.4, z));
  // The carriage drive round the garden, two pools, a seated statue.
  const loop = [[ox + 0.35, oy + 5.4], [ox + 7.65, oy + 5.4], [ox + 7.65, oy + 7.65], [ox + 0.35, oy + 7.65]];
  B.flat(rect(ox + 0.1, oy + 5.15, 7.8, 0.5), z + 0.005, '#e3d8c4', [], KIND.paving);
  B.flat(rect(ox + 0.1, oy + 7.4, 7.8, 0.5), z + 0.005, '#e3d8c4', [], KIND.paving);
  B.flat(rect(ox + 0.1, oy + 5.15, 0.5, 2.75), z + 0.005, '#e3d8c4', [], KIND.paving);
  B.flat(rect(ox + 7.4, oy + 5.15, 0.5, 2.75), z + 0.005, '#e3d8c4', [], KIND.paving);
  B.flat(rect(ox + 3.7, oy + 5.65, 0.6, 1.75), z + 0.006, '#e3d8c4', [], KIND.paving);
  for (const x0 of [1.2, 4.6]) { B.box(ox + x0, oy + 5.95, z, 2.2, 1.0, 0.07, '#e3dccd'); t.W.flat(rect(ox + x0 + 0.08, oy + 6.03, 2.04, 0.84), z + 0.072, '#000'); }
  P.statue(B, ox + 4.0, oy + 6.5, z);
  for (const [x, y] of [[0.9, 5.9], [7.1, 5.9], [0.9, 7.1], [7.1, 7.1]]) P.cypress(B, ox + x, oy + y, z, 1.0);
  // Victoria buggies circling the drive.
  for (let i = 0; i < 2; i++) t.add(new PathMover({ path: loop, z: z + 0.006, mode: 'loop', kind: 'dog', speed: 0.32, offset: i * 0.5, obj: makeBuggy(t.ctx.toon, { horse: i ? '#f1ece2' : '#8a5a3a' }) }));
  // Visitors at the foot of the steps and strolling, families on the lawn.
  for (let i = 0; i < 6; i++) crowd.stand(ox + 2.5 + i * 0.6, oy + 5.05, 0, 1, z, 'stand', { role: i % 2 ? 'walker' : 'family' });
  for (let i = 0; i < 6; i++) crowd.sit(ox + 1.4 + i * 0.4, oy + 7.17, 0, -1, z + 0.03, 'sit', { role: 'family' });
  for (let i = 0; i < 4; i++) crowd.walk([[ox + 4.0, oy + 7.25], [ox + 4.0, oy + 5.75]], z, { role: i % 2 ? 'family' : 'walker', speed: 0.3 });
  void r;
}

// ---- St Paul's Cathedral and the planetarium --------------------------------------------------------
function stPaulsTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#a9cf86', KIND.grass);
  B.scaled(ox + 0.4, oy + 0.4, z, 1.3, () => KO.cathedral(B, ox + 0.4, oy + 0.4, z));
  B.flat(rect(ox + 0.2, oy + 4.4, 5.1, 0.5), z + 0.005, '#e3d8c4', [], KIND.paving);
  KO.planetarium(B, ox + 6.75, oy + 5.7, z);
  for (const [x, y] of [[0.5, 6.1], [2.2, 7.1], [4.4, 6.2], [7.4, 1.0], [6.7, 2.7]]) P.tree(B, ox + x, oy + y, z, 1.1, '#6f9e50');
  P.flowerBed(B, r, ox + 1.0, oy + 5.3, z, 1.6, 0.6);
  for (let i = 0; i < 2; i++) crowd.cluster(ox + 3.2 + i * 1.4, oy + 5.4, 3, z, 0.22, i ? 'family' : 'chatter');
  for (let i = 0; i < 5; i++) crowd.walk([[ox + 0.3, oy + 4.65], [ox + 5.2, oy + 4.65]], z, { role: 'walker' });
  for (const x of [1.4, 3.5]) { P.bench(B, ox + x, oy + 7.4, z, 'x'); crowd.sit(ox + x - 0.1, oy + 7.42, 0, 1, z + 0.11, 'read', { role: 'reader' }); }
  D.edging(t, { trees: false });
}

// ---- Prinsep Ghat ------------------------------------------------------------------------------------
function prinsepTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#a9cf86', KIND.grass);
  B.flat(rect(ox, oy + 6.6, t.w, 1.4), z + 0.005, '#e3d8c4', [], KIND.paving);
  KO.prinsepGhat(B, ox + 2.6, oy + 3.4, z);
  for (const [x, y] of [[0.8, 1.0], [3.4, 0.8], [6.6, 1.2], [0.8, 4.4], [7.2, 4.0]]) P.tree(B, ox + x, oy + y, z, 1.1, '#6f9e50');
  P.flowerBed(B, r, ox + 5.4, oy + 2.4, z, 1.6, 0.6);
  for (let i = 0; i < 7; i++) P.lamp(B, ox + 0.5 + i * 1.15, oy + 7.75, z);
  // Couples and families along the riverside walk, a jhalmuri seller.
  for (let i = 0; i < 6; i++) crowd.walk(i % 2 ? [[ox + 0.3, oy + 7.1], [ox + 7.7, oy + 7.1]] : [[ox + 7.7, oy + 7.3], [ox + 0.3, oy + 7.3]], z, { role: i % 3 ? 'family' : 'dusk' });
  P.hawker(B, r, ox + 6.6, oy + 6.9, z, '#e2732f'); crowd.stand(ox + 6.6, oy + 6.65, 0, 1, z, 'stand', { role: 'vendor' });
  for (let i = 0; i < 4; i++) crowd.stand(ox + 3.0 + i * 0.4, oy + 5.4, 0, -1, z, 'stand', { role: 'dusk' });
  D.edging(t, { trees: false });
}

// ---- a para lane: old houses, a Durga Puja pandal, an adda at the tea stall ---------------------
function paraTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  rowOf(t, 'kolkata.house', ox + 0.3, ox + 7.7, oy + 0.3, 1.5, [2.0, 2.5], { h: 2.0, shops: true });
  colOf(t, 'kolkata.house', oy + 2.6, oy + 7.8, ox + 6.0, 1.6, [2.3, 2.7], { h: 1.8 });
  // The pandal, its crowd at evening and night, a loudspeaker on a bamboo pole.
  KO.pandal(B, ox + 1.2, oy + 3.0, z);
  for (let i = 0; i < 14; i++) crowd.stand(ox + 0.8 + (i % 7) * 0.5, oy + 5.4 + Math.floor(i / 7) * 0.45 + r() * 0.1, 0, -1, z, i % 4 ? 'stand' : 'wave', { role: 'pandal' });
  B.cyl(ox + 4.3, oy + 5.0, z, 0.02, 1.5, '#c9a65e', 4); B.cone(ox + 4.3, oy + 5.0, z + 1.45, 0.08, 0.14, '#9a9298', 8);
  P.lanterns(B, [ox + 0.3, oy + 6.4, z + 1.0], [ox + 5.6, oy + 6.4, z + 1.0], 14, '#ffd27a', 0.22, z);
  // The adda: men on a bench at the tea stall, newspapers in the morning.
  A.chaiStall(t, ox + 4.8, oy + 7.2, z, 0);
  P.bench(B, ox + 3.4, oy + 7.5, z, 'x'); for (const dx of [-0.2, 0, 0.2]) crowd.sit(ox + 3.4 + dx, oy + 7.52, 0, -1, z + 0.11, dx ? 'drink' : 'read', { role: 'adda' });
  B.box(ox + 0.6, oy + 7.3, z, 0.5, 0.3, 0.06, '#f6f1e6'); crowd.stand(ox + 0.85, oy + 7.05, 0, 1, z, 'stand', { role: 'news' });
  KO.pillarBox(B, ox + 5.6, oy + 7.7, z);
  P.cable(B, [ox + 0.4, oy + 2.1, z + 1.5], [ox + 5.7, oy + 2.4, z + 1.2], 0.2); P.cable(B, [ox + 5.9, oy + 2.6, z + 1.4], [ox + 5.9, oy + 7.6, z + 1.3], 0.2);
  for (let i = 0; i < 3; i++) crowd.stand(ox + 0.6 + i * 0.25, oy + 7.75, 0, -1, z, 'read', { role: 'news' });
  // A hand rickshaw waiting for a fare.
  t.add(new PathMover({ path: [[ox + 5.2, oy + 2.3], [ox + 5.21, oy + 2.3]], z, mode: 'idle', kind: 'car', offset: 0, obj: makeHandRickshaw(t.ctx.toon, { rider: false }) }));
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 0.3, oy + 2.4 + r() * 0.3], [ox + 5.6, oy + 2.4 + r() * 0.3]], z, { role: r() < 0.5 ? 'walker' : 'chatter' });
  D.edging(t, { trees: false });
}

// ---- Kumartuli: the idol makers ----------------------------------------------------------------------
function kumartuliTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#ddd2bd');
  rowOf(t, 'kolkata.house', ox + 0.3, ox + 7.7, oy + 0.3, 1.4, [2.0, 2.4], { h: 1.6 });
  for (const [x, y] of [[0.4, 2.6], [4.2, 2.6], [0.4, 4.9], [4.2, 4.9]]) {
    KO.idolShed(B, r, ox + x, oy + y, z, 3.2, 1.3);
    for (let k = 0; k < 3; k++) crowd.stand(ox + x + 0.5 + k * 1.0, oy + y + 0.35, 0, 1, z + 0.05, k % 2 ? 'crouch' : 'stand', { role: 'worker', free: true });
  }
  // A finished goddess being carried out on bamboo poles, and passers-by.
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 0.3, oy + 7.3 + r() * 0.4], [ox + 7.7, oy + 7.3 + r() * 0.4]], z, { role: r() < 0.5 ? 'walker' : 'worker' });
  for (let i = 0; i < 4; i++) crowd.stand(ox + 2.6 + i * 0.45, oy + 4.3, 0, 1, z, 'stand', { role: 'walker' });
  D.edging(t, { trees: false });
}

// ---- Burrabazar and the Nakhoda Masjid -------------------------------------------------------------
// The wholesale market: narrow lanes of shops stacked with sacks, porters
// with headloads and handcarts, wires everywhere, the red mosque rising above.
function burrabazarTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t, '#e4dccb');
  B.scaled(ox + 0.3, oy + 0.3, z, 1.25, () => place(t, 'kolkata.nakhoda', ox + 0.3, oy + 0.3));
  colOf(t, 'kolkata.house', oy + 0.3, oy + 3.6, ox + 5.0, 1.3, [2.5, 2.8], { h: 2.2, shops: true });
  colOf(t, 'kolkata.house', oy + 0.3, oy + 3.6, ox + 6.45, 1.25, [2.5, 2.8], { h: 1.9, shops: true });
  rowOf(t, 'kolkata.house', ox + 0.3, ox + 7.7, oy + 4.6, 1.4, [1.9, 2.3], { h: 2.0, shops: true });
  // The lane in front of the mosque: sacks piled at the shop fronts.
  for (let i = 0; i < 12; i++) B.box(ox + 0.4 + i * 0.62, oy + 6.1 + (i % 2) * 0.08, z, 0.24, 0.18, 0.12 + (i % 3) * 0.05, ['#e8dcc0', '#d8c3a0', '#c86a4c', '#e8c33a'][i % 4]);
  // Two handcarts, a lane each, trundling up and down.
  for (let i = 0; i < 2; i++) t.add(new PathMover({ path: i ? [[ox + 7.5, oy + 4.45], [ox + 0.5, oy + 4.45]] : [[ox + 0.5, oy + 4.05], [ox + 7.5, oy + 4.05]], z, mode: 'pingpong', kind: 'car', speed: 0.18, offset: i ? 0.6 : 0.1, obj: makeThela(t.ctx.toon) }));
  for (let i = 0; i < 14; i++) crowd.walk(i % 2 ? [[ox + 0.3, oy + 3.9 + r() * 0.6], [ox + 7.7, oy + 3.9 + r() * 0.6]] : [[ox + 7.7, oy + 6.5 + r() * 0.3], [ox + 0.3, oy + 6.5 + r() * 0.3]], z, { role: r() < 0.5 ? 'worker' : 'shopper', speed: 0.3 + r() * 0.12 });
  // Wires strung over the lanes, a chai stall, pigeons by the mosque.
  for (let k = 0; k < 3; k++) P.cable(B, [ox + 5.2 + k * 0.8, oy + 3.6, z + 1.7], [ox + 5.6 + k * 0.8, oy + 4.6, z + 1.6], 0.2);
  P.cable(B, [ox + 0.3, oy + 4.5, z + 1.45], [ox + 7.7, oy + 4.5, z + 1.35], 0.25);
  A.chaiStall(t, ox + 7.2, oy + 7.3, z, 3);
  KO.pillarBox(B, ox + 0.5, oy + 7.7, z);
  A.birds(t, { cx: ox + 2.6, cy: oy + 4.25, z, n: 16, kind: 'pigeon', R: 0.6 });
  D.edging(t, { trees: false });
}

// ---- Park Street ------------------------------------------------------------------------------------
// Art Deco fronts, the pastel tea room, restaurants that glow at night,
// arches of lights over the street, and the old cemetery behind.
function parkStreetTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  ground(t);
  // The cemetery at the back: obelisks, domed tombs, old trees, a wall.
  B.flat(rect(ox + 0.3, oy + 0.3, 7.4, 2.6), z + 0.004, '#9fbf7a', [], KIND.grass);
  for (let u = ox + 0.3; u < ox + 7.7; u += 0.5) B.box(u, oy + 2.85, z, 0.5, 0.1, 0.32, '#cfc6b4');
  for (const [x, y, k] of [[0.9, 1.0, 'm'], [2.3, 0.9, 'o'], [3.1, 1.9, 'o'], [4.4, 1.0, 'm'], [5.6, 1.9, 'o'], [6.7, 1.0, 'o'], [1.7, 2.1, 'o'], [7.1, 2.2, 'm']]) {
    if (k === 'm') KO.mausoleum(B, ox + x, oy + y, z); else KO.obelisk(B, ox + x, oy + y, z, 0.9 + r() * 0.7);
  }
  for (const [x, y] of [[0.4, 2.3], [3.8, 0.6], [5.0, 2.4], [7.4, 0.5]]) P.tree(B, ox + x, oy + y, z, 1.15, '#5e8f45');
  // The street front: the tea room, Deco blocks, a restaurant.
  place(t, 'kolkata.tearoom', ox + 0.3, oy + 3.3, { w: 2.3, d: 1.5 });
  place(t, 'mumbai.deco', ox + 2.95, oy + 3.3, { w: 2.2, d: 1.5, h: 2.0, wall: '#f1e2c6' });
  place(t, 'mumbai.deco', ox + 5.45, oy + 3.3, { w: 2.25, d: 1.5, h: 2.3, wall: '#cfe0ee' });
  // Café tables, and arches of lights across the pavement.
  for (const x of [0.8, 1.7]) { P.umbrellaTable(B, ox + x, oy + 5.3, z, '#2f6b4f'); crowd.sit(ox + x - 0.24, oy + 5.3, 1, 0, z + 0.1, 'drink', { role: 'diner' }); crowd.sit(ox + x + 0.24, oy + 5.3, -1, 0, z + 0.1, 'drink', { role: 'nightout' }); }
  for (const x of [3.0, 5.0, 7.0]) KO.lightArch(B, ox + x, oy + 5.0, oy + 7.7, z);
  P.lanterns(B, [ox + 0.3, oy + 6.4, z + 1.2], [ox + 7.7, oy + 6.4, z + 1.2], 18, '#ffd27a', 0.22, z);
  for (let i = 0; i < 14; i++) crowd.walk(i % 2 ? [[ox + 0.3, oy + 6.0 + r() * 0.8], [ox + 7.7, oy + 6.0 + r() * 0.8]] : [[ox + 7.7, oy + 6.0 + r() * 0.8], [ox + 0.3, oy + 6.0 + r() * 0.8]], z, { role: r() < 0.6 ? 'nightout' : 'family' });
  for (let i = 0; i < 3; i++) crowd.cluster(ox + 3.4 + i * 1.6, oy + 5.6, 3, z, 0.2, 'nightout');
  KO.pillarBox(B, ox + 7.6, oy + 5.1, z);
  D.edging(t, { trees: false });
}

// ---- Kalighat --------------------------------------------------------------------------------------
// The temple with its curved Bengal roof, the pillared hall before it, a
// long line of devotees, flower and sweet stalls, and the Adi Ganga canal.
function kalighatTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  // Ground on either side of the canal running along the back.
  B.slab(ox, oy, t.w, 0.3, H, '#ece4d4', '#d2c8b6', 0, KIND.paving);
  B.slab(ox, oy + 1.6, t.w, t.d - 1.6, H, '#ece4d4', '#d2c8b6', 0, KIND.paving);
  B.slab(ox, oy + 0.3, t.w, 1.3, H - 0.18, '#cfc5b3', '#cfc5b3');
  t.W.flat(rect(ox, oy + 0.3, t.w, 1.3), H - 0.17, '#000');
  for (let i = 0; i < 3; i++) B.box(ox + 2.8, oy + 1.6 - (i + 1) * 0.13, H - 0.18, 1.6, 0.13, 0.18 - i * 0.06, '#d8cfbf');
  for (let i = 0; i < 3; i++) crowd.sit(ox + 3.0 + i * 0.5, oy + 1.53, 0, -1, H, 'sit', { role: 'devotee' });
  t.add(new PathMover({ path: [[ox + 0.4, oy + 0.95], [ox + 7.6, oy + 0.95]], z: H - 0.165, mode: 'pingpong', kind: 'boat', speed: 0.08, offset: 0.3, obj: makeNouka(t.ctx.toon, { hood: '#c9a46a' }) }));
  // The temple and the natmandir before it.
  B.scaled(ox + 0.6, oy + 2.0, z, 1.25, () => place(t, 'kolkata.chalaTemple', ox + 0.6, oy + 2.0));
  place(t, 'kolkata.natmandir', ox + 0.9, oy + 5.35);
  colOf(t, 'kolkata.house', oy + 2.0, oy + 7.8, ox + 6.2, 1.5, [2.1, 2.5], { h: 1.7, shops: true });
  // The queue winding up to the shrine, flower and sweet sellers along it.
  const q = [[ox + 4.6, oy + 7.7], [ox + 4.6, oy + 5.15], [ox + 3.0, oy + 5.15]];
  for (let i = 0; i < 18; i++) crowd.walk(q, z, { role: 'devotee', speed: 0.08, offset: i / 18, mode: 'loop' });
  for (const [x, y] of [[5.4, 2.6], [5.4, 3.6], [5.4, 4.6]]) { M.flowerStall(B, r, ox + x, oy + y, z); crowd.stand(ox + x + 0.32, oy + y, -1, 0, z, 'stand', { role: 'vendor' }); }
  M.foodCart(B, ox + 1.2, oy + 7.2, z, 'kulfi'); crowd.stand(ox + 1.2, oy + 6.9, 0, 1, z, 'stand', { role: 'vendor' });
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 0.3, oy + 7.55], [ox + 5.9, oy + 7.55]], z, { role: r() < 0.5 ? 'devotee' : 'walker' });
  A.birds(t, { cx: ox + 3.6, cy: oy + 6.6, z, n: 14, kind: 'pigeon', R: 0.6 });
  D.edging(t, { trees: false });
}

// ---- the Hooghly: the Strand, ghat steps, boats, and the Howrah Bridge ----------------------------
function hooghly(ctx) {
  const t = new Tile(ctx, { x: RX0, y: RIVER0, w: RX1 - RX0, d: RIVER1 - RIVER0, h: H, shadow: false }), B = t.B, z = H, r = ctx.r;
  const WATER0 = RIVER0 + 0.45;
  // The Strand: a riverside walk with a railing and lamps.
  B.slab(RX0, RIVER0, RX1 - RX0, WATER0 - RIVER0, H, '#e3d8c4', '#c9bfae', 0, KIND.paving);
  B.slab(RX0, WATER0, RX1 - RX0, RIVER1 - WATER0, LOW, '#7a9aa0', '#6a8a90');
  t.W.flat(rect(RX0, WATER0, RX1 - RX0, RIVER1 - WATER0), LOW + 0.005, '#000');
  const ghat = [0.5, 3.6];
  const underBridge = (x, m) => (x > BRIDGE.x0 - m && x < BRIDGE.x1 + m) || (x > SETU.x0 - m && x < SETU.x1 + m);
  for (let x = RX0 + 0.2; x < RX1; x += 0.12) if (!(x > ghat[0] && x < ghat[1]) && !underBridge(x, 0.2)) B.cyl(x, WATER0 - 0.06, z, 0.008, 0.16, '#3a3436', 4);
  for (let x = RX0 + 0.6; x < RX1; x += 2.2) if (!underBridge(x, 0.4)) P.lamp(B, x, WATER0 - 0.2, z);
  // Ghat steps going down into the water below Prinsep Ghat.
  for (let i = 0; i < 6; i++) B.box(ghat[0], WATER0 + i * 0.14, 0, ghat[1] - ghat[0], 0.14, H - (i + 1) * 0.035, i % 2 ? '#d8cfbf' : '#cfc5b3');
  for (let i = 0; i < 6; i++) crowd(t).sit(ghat[0] + 0.3 + i * 0.5, WATER0 + 0.07 + (i % 3) * 0.14, 0, 1, H - (1 + (i % 3)) * 0.035, 'sit', { role: i % 2 ? 'dusk' : 'devotee' });
  for (let i = 0; i < 3; i++) crowd(t).stand(ghat[0] + 0.8 + i * 0.9, WATER0 + 0.78, 0, 1, H - 6 * 0.035, 'stand', { role: 'devotee', free: true });
  // The Howrah Bridge with its traffic, porters and walkers.
  const br = KO.howrahBridge(B, BRIDGE.x0, BRIDGE.x1, RIVER0, RIVER1, BRIDGE.deckZ);
  bridgeTraffic(t, br);
  // Downstream: the Vidyasagar Setu carries the third avenue across the
  // river to the botanical garden, the way the Howrah Bridge carries the first.
  const towers = [RIVER0 + (RIVER1 - RIVER0) * 0.3, RIVER0 + (RIVER1 - RIVER0) * 0.72];
  KO.vidyasagarSetu(B, SETU.x0, SETU.x1, RIVER0, RIVER1, SETU.deckZ, towers);
  setuTraffic(t);
  // Boats: noukas working the river (one per lane, so they never meet),
  // and a ferry shuttling across downstream.
  [[44.2, '#c9a46a', -2.5, 23.5, 0.16], [45.3, '#b88f55', 12.0, 26.0, 0.12], [46.4, '#d2b07a', -2.0, 26.0, 0.14]].forEach(([y, hood, a, b, sp], i) =>
    t.add(new PathMover({ path: [[a, y], [b, y]], z: LOW + 0.005, mode: 'pingpong', kind: 'boat', speed: sp, offset: i * 0.31, obj: makeNouka(ctx.toon, { hood }) })));
  for (const [x, y] of [[2.0, 42.6], [5.2, 42.9], [-1.5, 43.1]]) t.add(new PathMover({ path: [[x, y], [x + 0.01, y]], z: LOW + 0.005, mode: 'idle', kind: 'boat', offset: r(), obj: makeNouka(ctx.toon, { hood: '#c9a46a' }) }));
  t.add(new PathMover({ path: [[28.0, WATER0 + 0.6], [28.0, RIVER1 - 0.6]], z: LOW + 0.005, mode: 'pingpong', kind: 'boat', speed: 0.2, offset: 0.4, obj: makeBoat(ctx.toon, { color: '#3f6fa8' }) }));
  t.add(new PathMover({ path: [[37.5, RIVER1 - 0.6], [37.5, WATER0 + 0.6]], z: LOW + 0.005, mode: 'pingpong', kind: 'boat', speed: 0.17, offset: 0.1, obj: makeBoat(ctx.toon, { color: '#d9534f' }) }));
  t.add(new PathMover({ path: [[-3.0, 48.4], [5.0, 48.4]], z: LOW + 0.005, mode: 'pingpong', kind: 'boat', speed: 0.1, offset: 0.7, obj: makeNouka(ctx.toon, { hood: '#d2b07a' }) }));
  A.birds(t, { cx: 18, cy: 44.6, z: LOW, n: 8, kind: 'gull', R: 2.2 });
  A.birds(t, { cx: 3, cy: 45.4, z: LOW, n: 6, kind: 'gull', R: 1.6 });
  for (let i = 0; i < 14; i++) crowd(t).walk(i % 2 ? [[RX0 + 0.3, RIVER0 + 0.25], [BRIDGE.x0 - 0.3, RIVER0 + 0.25]] : [[BRIDGE.x1 + 0.3, RIVER0 + 0.25], [SETU.x0 - 0.3, RIVER0 + 0.25]], z, { role: i % 3 ? 'walker' : 'dusk' });
  return t;
}
const crowd = t => t.crowd;

// Vidyasagar Setu traffic: like the Howrah Bridge, a speed per lane and even spacing.
function setuTraffic(t) {
  // Its traffic comes straight over from the third avenue (buildRoads' bridges).
  void t;
}
// Stairs up from the pavement to a bridge's footways, either side of the ramp.
function footStairs(t, br) {
  const B = t.B, steps = 7;
  for (const [x0, w] of [[br.x0 + 0.02, 0.38], [br.x1 - 0.4, 0.38]]) for (let i = 0; i < steps; i++) {
    const h = br.deckZ - (i * br.deckZ) / steps;
    B.box(x0, RIVER0 - (i + 1) * 0.16, 0, w, 0.16, h, '#d8d2c6');
  }
}

// Bridge traffic: two lanes each way between the truss planes, each lane at
// one speed with its vehicles evenly spaced (so nothing ever catches up);
// crowds and porters on the footways outside the trusses.
function bridgeTraffic(t, br) {
  // Vehicles come over from the avenue (see buildRoads' bridges); the
  // footways carry crowds, who climb up from the strand by a stair.
  const [p0, p1] = br.planes;
  footStairs(t, BRIDGE);
  for (const [x0, x1] of [[BRIDGE.x0 + 0.05, p0 - 0.15], [p1 + 0.15, BRIDGE.x1 - 0.05]]) {
    const x = (x0 + x1) / 2;
    for (let i = 0; i < 6; i++) t.crowd.walk(i % 2 ? [[x, RIVER0 + 0.2], [x, RIVER1 - 0.2]] : [[x + 0.06, RIVER1 - 0.2], [x + 0.06, RIVER0 + 0.2]], BRIDGE.deckZ + 0.05, { role: i % 3 ? 'commuter' : 'worker', speed: 0.3 + (i % 3) * 0.04, free: true });
  }
}
