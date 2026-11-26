// Mumbai — sea blue. Laid out like the peninsula: the Arabian Sea along the
// west (front-left) with Marine Drive's curve, Haji Ali and the Sea Link;
// the harbour along the east (front-right) off the Gateway; the high-rise
// skyline rising at the back. An elevated metro loops through the middle.
//
//            Worli skyline | CST                 | Siddhivinayak temple
//            Girgaon chawls| Oval Maidan+Rajabai | Gateway + Taj (harbour)
//            Wankhede      | Girgaon Chowpatty   | Colaba Causeway
//   coast:   Marine Drive / Queen's Necklace, Haji Ali, Sea Link (west)
//            harbour: ferries, a cargo ship, Sassoon dock boats (east)
//   extras:  Dhobi Ghat (top-left), Banganga tank (top-right), and the outskirts
//            (outskirts.js): film shoot, Koli village, lighthouse, Elephanta,
//            container port, racecourse

import * as THREE from 'three';
import { rect, ellipse, ribbon, KIND } from '../../engine/build.js';
import { toonMaterial, waterMaterial } from '../../engine/toon.js';
import * as P from '../../engine/props.js';
import * as D from '../../engine/districts.js';
import * as A from '../../engine/activities.js';
import { place } from '../../engine/assets.js';
import { PathMover, makeCar, makeBoat, makeFishingBoat, makeShip, makeSailboat } from '../../engine/movers.js';
import { PALETTE as C } from '../../engine/palette.js';
import { mulberry32 } from '../../engine/rng.js';
import { Tile, Assembly } from '../../engine/tiles.js';
import { buildRoads } from '../../engine/roads.js';
import { elevatedRail, railTrains, filletPath } from '../../engine/rail.js';
import * as M from './assets.js';
import { outskirts } from './outskirts.js';

const S = 8, G = 3, O = [0, S + G, 2 * (S + G)], H = 0.4, LOW = 0.22;
const SPAN0 = -1.6, SPAN1 = 30.2, SEA0 = 30.4, FAR_Y = 36.2, FAR_X = 35.6;
const BANDS = [S, 2 * S + G];
const SEA = '#4f8fc8';

export function buildMumbai() {
  const r = mulberry32(1997);
  const ctx = { toon: toonMaterial(), water: waterMaterial(SEA), r, words: { tea: 'चाय' } };   // signs in Hindi
  // Street trees: gulmohar in flame-red bloom, coconut palms, the odd banyan.
  ctx.tree = (B, x, y, z, s) => {
    const h = ((Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1 + 1) % 1;
    if (h < 0.45) P.gulmohar(B, x, y, z, s); else if (h < 0.82) P.palm(B, x, y, z, s * 1.05); else P.banyan(B, x, y, z, s * 0.85);
  };

  // Roads, and the metro riding above their medians.
  const roads = new Tile(ctx, { shadow: false, drop: 2, h: 0 });
  buildRoads(roads, ctx, {
    S, G, span0: SPAN0, span1: SPAN1, transit: 'bus',
    types: ['taxi', 'taxi', 'taxi', 'taxi', 'rickshaw', 'rickshaw', 'rickshaw', 'sedan', 'hatch', 'van'],
    rickshaw: '#2b2527', bus: { color: '#c8372d' },
    busDest: ['कुलाबा', 'दादर', 'बांद्रा', 'चर्चगेट', 'वरली'],
    streetNames: { x: ['दादाभाई नौरोजी रोड', 'महर्षि कर्वे रोड'], y: ['महात्मा गांधी रोड', 'कोलाबा कॉज़वे'] },
  });
  const inJunction = (x, y) => BANDS.some(b => x > b - 0.7 && x < b + G + 0.7) && BANDS.some(b => y > b - 0.7 && y < b + G + 0.7);
  const mid = b => b + G / 2;
  const rail = elevatedRail(roads, [[SPAN0, mid(BANDS[0])], [mid(BANDS[1]), mid(BANDS[0])], [mid(BANDS[1]), mid(BANDS[1])], [SPAN0, mid(BANDS[1])]], {
    z: 1.75, R: 1.4, noPillar: inJunction, roof: '#2f6fb3', label: 'मेट्रो',
    stations: [{ x: 3.4, y: mid(BANDS[0]) }, { x: mid(BANDS[1]), y: 14.6 }, { x: 15.4, y: mid(BANDS[1]) }],
  });
  railTrains(roads, rail, { n: 4, perDir: 2, body: '#f4f4f2', band: '#2f6fb3' });

  // Flocks crossing the sky over the whole city.
  A.flyovers(roads, { bounds: [-2, -2, 36, 36], kinds: [{ kind: 'gull', flocks: 3, n: 7 }, { kind: 'pigeon', flocks: 2, n: 9 }, { kind: 'kite', flocks: 3 }] });
  const grid = [
    [skylineTile, cstTile, templeTile],
    [chawlTile, maidanTile, gatewayTile],
    [t => D.stadium(t, { sails: true }), chowpattyTile, colabaTile],
  ];
  const tiles = [];
  grid.forEach((row, j) => row.forEach((fn, i) => { const t = new Tile(ctx, { x: O[i], y: O[j], w: S, d: S, h: H }); fn(t); tiles.push(t); }));
  const coast = [westCoast(ctx), harbour(ctx)];
  const extras = [dhobiGhat(ctx, -7.8, 0.6), banganga(ctx, 23.2, -7.6), ...outskirts(ctx)];

  const order = [roads, ...tiles.sort((a, b) => (a.x + a.y) - (b.x + b.y)), ...coast, ...extras];
  const objects = order.map(t => t.finish());
  const assembly = new Assembly(order);
  return {
    name: 'Mumbai', objects, tiles: order,
    update(dt, t) { assembly.update(t); for (const o of order) o.update(dt, t); },
    replay() { assembly.replay(); },
  };
}

// ---- helpers --------------------------------------------------------------------------------
function rowOf(t, name, x0, x1, y, d, [a, b], o = {}) {
  const r = t.ctx.r;
  let x = x0;
  while (x1 - x > a * 0.8) {
    const w = Math.min(x1 - x, a + r() * (b - a));
    place(t, typeof name === 'function' ? name() : name, x, y, { w: w - 0.55, d, ...o });
    x += w;
  }
}
function colOf(t, name, y0, y1, x, w, [a, b], o = {}) {
  const r = t.ctx.r;
  let y = y0;
  while (y1 - y > a * 0.8) {
    const d = Math.min(y1 - y, a + r() * (b - a));
    place(t, name, x, y, { w, d: d - 0.7, ...o });
    y += d;
  }
}
const BLOCK_LOT = [2.2, 2.8];
// A balloon seller's bunch, held in the raised right hand. Geometry is in
// the hand's frame: the arm hangs along -y, so "beyond the hand" is -y
// (which points up once the arm is raised).
function merge(geos) {
  const pos = [];
  for (const g of geos) pos.push(...g.toNonIndexed().attributes.position.array);
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.computeVertexNormals(); return out;
}
function sellBalloons(crowd, seller, colors) {
  const HAND = -0.13;
  const spots = [[0, 0], [0.07, 0.03], [-0.06, 0.05], [0.03, -0.07], [-0.04, -0.05], [0.08, -0.04]];
  const strings = [], bunches = colors.map(() => []);
  spots.forEach(([dx, dz], i) => {
    const top = HAND - 0.3 - (i % 3) * 0.05, x = dx, z = dz;   // balloon's lower tip
    bunches[i % colors.length].push(new THREE.SphereGeometry(0.055, 10, 8).scale(1, 1.25, 1).translate(x, top - 0.06, z));
    // A string from the hand to the balloon.
    const dir = new THREE.Vector3(x, top - HAND, z), len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    strings.push(new THREE.CylinderGeometry(0.004, 0.004, len, 3).applyQuaternion(q).translate(x / 2, (HAND + top) / 2, z / 2));
  });
  crowd.hold(seller, 'armR', merge(strings), '#3a3340');
  bunches.forEach((b, k) => b.length && crowd.hold(seller, 'armR', merge(b), colors[k]));
  // Arm held up steady (a gentle bob), not waving the bunch about.
  seller.act = t => { seller.obj.userData.limbs.armR.rotation.z = 2.95 + 0.05 * Math.sin(t * 1.3); };
}

// ---- Worli / Lower Parel skyline: the tall towers at the back -------------------------------
function skylineTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  B.slab(t.x, t.y, t.w, t.d, H, '#e6e3dc', '#d2ccc1', 0, KIND.paving);
  place(t, 'mumbai.skyTower', ox + 0.4, oy + 0.4, { w: 1.7, d: 1.7, h: 6.6 });
  M.skyTower(B, r, { x: ox + 2.75, y: oy + 0.35, z, w: 1.9, d: 1.5, h: 5.2, wall: '#f1ece2', glass: '#8fb3d9', accent: '#c8372d' });
  M.skyTower(B, r, { x: ox + 5.2, y: oy + 0.4, z, w: 2.2, d: 1.8, h: 7.6, wall: '#dfe3e6', glass: '#5f8fc9', accent: '#2f6b4f' });
  M.skyTower(B, r, { x: ox + 0.4, y: oy + 2.85, z, w: 1.7, d: 1.9, h: 4.6, wall: '#efe6d6', glass: '#7fa6cf', accent: '#f28c28' });
  // Podium garden with a pool.
  B.flat(rect(ox + 2.6, oy + 2.8, 5.0, 2.4), z + 0.004, '#a9cf86', [], KIND.grass);
  B.box(ox + 3.0, oy + 3.4, z, 2.2, 1.1, 0.08, '#e3d8c4'); t.W.flat(rect(ox + 3.08, oy + 3.48, 2.04, 0.94), z + 0.085, '#000');
  for (const [x, y] of [[5.8, 3.2], [6.8, 4.4], [2.8, 4.8]]) P.palm(B, ox + x, oy + y, z, 1.0);
  for (const x of [3.4, 4.6]) { P.umbrellaTable(B, ox + x, oy + 4.95, z, '#f6f1e6'); crowd.sit(ox + x - 0.24, oy + 4.95, 1, 0, z + 0.1, 'sit', { role: 'diner' }); }
  D.court(t, ox + 2.4, oy + 5.5, ox + 7.4, oy + 7.3, 'plaza');
  for (let i = 0; i < 3; i++) crowd.walk([[ox + 2.6, oy + 2.9], [ox + 7.5, oy + 2.9], [ox + 7.5, oy + 5.2], [ox + 2.6, oy + 5.2]], z, { mode: 'loop', speed: 0.85, role: 'jogger' });
  D.edging(t, { trees: true });
}

// ---- CST: the station and its forecourt -----------------------------------------------------
function cstTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  B.slab(t.x, t.y, t.w, t.d, H, '#ece4d4', '#d9d2c4', 0, KIND.paving);
  place(t, 'mumbai.cst', ox + 0.9, oy + 0.3);
  const gx = ox + 4.0, gy = oy + 6.0;
  B.flat(ellipse(gx, gy, 1.05, 0.85, 32), z + 0.004, '#a9cf86', [], KIND.grass);
  B.flat(ellipse(gx, gy, 1.15, 0.95, 32), z + 0.003, '#e3d8c4');
  P.flowerBed(B, r, gx - 0.45, gy - 0.2, z, 0.9, 0.4);
  P.palm(B, gx - 0.7, gy - 0.1, z, 1.0); P.palm(B, gx + 0.7, gy + 0.1, z, 0.95, [-0.04, 0.03]);
  for (const x of [1.0, 2.0, 6.0, 7.0]) P.lamp(B, ox + x, oy + 4.8, z);
  for (let i = 0; i < 4; i++) t.add(new PathMover({ path: [[ox + 5.6 + i * 0.5, oy + 7.3], [ox + 5.6 + i * 0.5, oy + 7.31]], z, mode: 'idle', kind: 'parked', obj: makeCar(t.ctx.toon, { type: 'taxi' }) }));
  for (let i = 0; i < 14; i++) {
    const a = [ox + 2.5 + r() * 3.0, oy + 4.7], b = [ox + 0.5 + r() * 7.0, oy + 7.55];
    crowd.walk(i % 2 ? [a, b] : [b, a], z, { role: 'commuter', speed: 0.38 + r() * 0.12 });
  }
  A.chaiStall(t, ox + 1.2, oy + 6.4, z, 3);
  P.banyan(B, ox + 7.2, oy + 5.2, z, 1.1);
  for (const [x, c] of [[2.4, '#2f6fb3'], [6.3, '#f28c28']]) { P.hawker(B, r, ox + x, oy + 4.95, z, c); crowd.stand(ox + x, oy + 4.7, 0, 1, z, 'stand', { role: 'vendor' }); }
  D.edging(t, { trees: false });
}

// ---- Siddhivinayak: golden domes, flower stalls, a queue of devotees, pigeons -----------------
function templeTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  B.slab(t.x, t.y, t.w, t.d, H, '#efe6d4', '#d9d2c4', 0, KIND.paving);
  place(t, 'mumbai.temple', ox + 0.6, oy + 0.5);
  colOf(t, 'mumbai.block', oy + 0.3, oy + 4.9, ox + 5.6, 2.1, BLOCK_LOT, { h: 2.4 });
  // The queue: devotees shuffling up to the doors, a long slow line.
  const q = [[ox + 2.1, oy + 7.5], [ox + 2.1, oy + 5.4], [ox + 1.6, oy + 4.9], [ox + 2.1, oy + 4.0]];
  for (let i = 0; i < 16; i++) crowd.walk(q, z, { role: 'devotee', speed: 0.09, offset: i / 16, mode: 'loop' });
  for (const x of [3.1, 3.9, 4.7]) { M.flowerStall(B, r, ox + x, oy + 4.5, z); crowd.stand(ox + x, oy + 4.22, 0, 1, z, 'stand', { role: 'vendor' }); crowd.stand(ox + x + 0.1, oy + 5.0, 0, -1, z, 'stand', { role: 'devotee' }); }
  M.kabutarKhana(B, ox + 5.6, oy + 6.2, z);
  A.birds(t, { cx: ox + 5.6, cy: oy + 6.2, z, n: 24, kind: 'pigeon', R: 1.0 });
  for (const [dx, dy] of [[-0.85, -0.3], [0.8, 0.5]]) crowd.stand(ox + 5.6 + dx, oy + 6.2 + dy, -dx, -dy, z, 'stand', { role: 'devotee' });
  M.foodCart(B, ox + 3.8, oy + 6.6, z, 'juice');
  A.chaiStall(t, ox + 0.7, oy + 6.6, z, 3);
  D.edging(t, { trees: true });
}

// ---- Girgaon chawls ------------------------------------------------------------------------------
function chawlTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  B.slab(t.x, t.y, t.w, t.d, H, '#e6dccb', C.earth, 0, KIND.paving);
  const blocks = [
    { x: ox + 0.3, y: oy + 0.3, w: 7.4, d: 1.4, floors: 4, wall: '#9cc2e3' },
    { x: ox + 0.3, y: oy + 2.75, w: 4.3, d: 1.3, floors: 3, wall: '#f2d3a8' },
  ];
  for (const b of blocks) {
    const levels = M.chawl(B, r, { ...b, z });
    levels.forEach((lz, f) => {
      if (!f) return;
      for (let u = b.x + 0.4; u < b.x + b.w - 0.3; u += 0.55 + r() * 0.5) if (r() < 0.55) {
        if (r() < 0.25) crowd.sit(u, b.y + b.d + 0.1, 0, 1, lz + 0.02, 'sit', { role: 'sitter' });
        else crowd.stand(u, b.y + b.d + 0.12, 0, 1, lz, 'stand', { role: r() < 0.5 ? 'chatter' : 'worker' });
      }
    });
  }
  M.shrine(B, ox + 6.3, oy + 3.3, z);
  for (const dx of [-0.3, 0, 0.3]) crowd.stand(ox + 6.3 + dx, oy + 3.85, 0, -1, z, 'stand', { role: 'devotee' });
  P.laundry(B, ox + 5.1, oy + 4.6, ox + 7.3, oy + 4.6, z, r);
  P.laundry(B, ox + 0.6, oy + 5.0, ox + 2.2, oy + 5.0, z, r);
  A.gullyCricket(t, ox + 4.0, oy + 6.0, z, { fielders: 3, kids: true, angle: 0.25 });
  A.chaiStall(t, ox + 1.4, oy + 6.6, z, 3);
  for (const yy of [5.3, 6.9]) P.bunting(B, [ox + 0.4, oy + yy, z + 1.1], [ox + 7.6, oy + yy, z + 1.1], 0.25);
  P.cable(B, [ox + 4.6, oy + 4.1, z + 1.4], [ox + 7.6, oy + 4.6, z + 0.9], 0.15);
  P.gulmohar(B, ox + 7.1, oy + 7.1, z, 1.2);
  P.bench(B, ox + 6.6, oy + 6.2, z, 'x'); crowd.sit(ox + 6.5, oy + 6.22, 0, 1, z + 0.11); crowd.sit(ox + 6.7, oy + 6.22, 0, 1, z + 0.11, 'read');
  D.edging(t, { trees: false });
}

// ---- Oval Maidan: the Gothic university front and the Rajabai tower --------------------------
function maidanTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y;
  B.slab(t.x, t.y, t.w, t.d, H, '#a9cf86', C.earth, 0, KIND.grass);
  B.flat(rect(ox, oy, t.w, 2.55), z + 0.004, '#e6dccb', [], KIND.paving);
  place(t, 'mumbai.gothicHall', ox + 0.3, oy + 0.35, { w: 4.5, d: 1.8 });
  place(t, 'mumbai.rajabai', ox + 5.5, oy + 0.6);
  for (let x = 0.4; x < 8; x += 1.15) P.palm(B, ox + x, oy + 2.75, z, 1.05, [0.03, 0.05]);
  A.gullyCricket(t, ox + 2.1, oy + 4.6, z, { fielders: 3, angle: 0.2 });
  A.gullyCricket(t, ox + 5.6, oy + 4.8, z, { fielders: 4, angle: -0.3 });
  A.gullyCricket(t, ox + 3.8, oy + 6.8, z, { fielders: 3, kids: true, angle: 0.5 });
  for (const [x, y] of [[0.7, 6.2], [7.2, 6.4], [7.0, 3.6]]) { crowd.sit(ox + x, oy + y, 1, -0.3, z + 0.03); crowd.sit(ox + x + 0.2, oy + y + 0.1, 1, -0.4, z + 0.03); }
  crowd.walk([[ox + 0.3, oy + 2.35], [ox + 7.7, oy + 2.35]], z, { speed: 0.85 });
  crowd.walk([[ox + 7.7, oy + 2.45], [ox + 0.3, oy + 2.45]], z);
  D.edging(t, { trees: true });
}

// ---- Gateway of India and the palace hotel, looking over the harbour -------------------------
function gatewayTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  B.slab(t.x, t.y, t.w, t.d, H, '#ece2cf', '#d9d2c4', 0, KIND.paving);
  place(t, 'mumbai.taj', ox + 0.3, oy + 0.4, { w: 3.2, d: 2.8 });
  B.scaled(ox + 5.6, oy + 2.1, z, 1.3, () => M.gateway(B, ox + 5.6, oy + 2.1, z));
  // Harbour wall with lamps along the water's edge.
  B.box(ox + 7.82, oy, z, 0.16, t.d, 0.14, '#d9d2c4');
  for (let y = 0.4; y < 8; y += 0.8) P.lamp(B, ox + 7.62, oy + y, z);
  for (let i = 0; i < 4; i++) crowd.cluster(ox + 3.6 + r() * 1.4, oy + 3.4 + r() * 3.0, 3, z, 0.22, 'chatter');
  for (let i = 0; i < 6; i++) crowd.stand(ox + 4.4 + r() * 0.6, oy + 2.6 + r() * 3.4, 1, 0, z, 'stand', { role: 'walker' });
  const seller = crowd.stand(ox + 3.4, oy + 6.6, 1, 0, z, 'wave', { role: 'vendor' });
  sellBalloons(crowd, seller, ['#d9534f', '#e8c33a', '#2f6fb3']);
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 0.4, oy + 3.6 + r() * 3.8], [ox + 7.3, oy + 3.6 + r() * 3.8]], z);
  A.birds(t, { cx: ox + 4.3, cy: oy + 4.6, z, n: 20, kind: 'pigeon', R: 0.9 });
  A.chaiStall(t, ox + 1.0, oy + 6.6, z, 3);
  P.hawker(B, r, ox + 2.3, oy + 7.2, z, '#f28c28'); crowd.stand(ox + 2.3, oy + 6.95, 0, 1, z, 'stand', { role: 'vendor' });
}

// ---- Girgaon Chowpatty: sand, food stalls, kites --------------------------------------------
function chowpattyTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  B.slab(t.x, t.y, t.w, t.d, H, '#ead6a2', '#c9ad7a');
  B.flat(rect(ox, oy, t.w, 2.35), z + 0.004, '#e6dccb', [], KIND.paving);
  rowOf(t, 'mumbai.block', ox + 0.3, ox + t.w - 0.3, oy + 0.3, 1.4, BLOCK_LOT, { h: 2.4 });
  // Food stalls along the back of the sand.
  const kinds = ['pavbhaji', 'panipuri', 'vadapav', 'kulfi', 'juice', 'bhutta'];
  kinds.forEach((k, i) => {
    const cx = ox + 0.8 + i * 1.3, cy = oy + 3.2;
    M.foodCart(B, cx, cy, z, k);
    crowd.stand(cx, cy - 0.32, 0, 1, z, 'stand', { role: 'vendor' });
    A.eaters(t, cx, cy + 0.15, z, M.stools(B, r, cx, cy + 0.6, z, 2), 2, r() < 0.5 ? 'nightout' : 'dusk');
  });
  P.lanterns(B, [ox + 0.3, oy + 2.75, z + 0.75], [ox + 7.7, oy + 2.75, z + 0.75], 18, '#e8c33a');
  for (const x of [0.3, 7.7]) P.lamp(B, ox + x, oy + 2.75, z);
  // The beach: families on the sand, kites, a balloon seller, kids running.
  A.kites(t, [[ox + 1.6, oy + 5.9], [ox + 3.6, oy + 6.4], [ox + 5.6, oy + 5.7], [ox + 6.8, oy + 6.6]], z);
  for (let i = 0; i < 6; i++) { const x = ox + 0.8 + r() * 6.4, y = oy + 4.6 + r() * 2.6; crowd.sit(x, y, 0, 1, z + 0.03, 'sit', { role: 'dusk' }); crowd.sit(x + 0.22, y + 0.05, -0.2, 1, z + 0.03, 'sit', { role: 'family' }); }
  for (let i = 0; i < 6; i++) crowd.walk([[ox + 0.4, oy + 4.3 + r() * 3.3], [ox + 7.6, oy + 4.3 + r() * 3.3]], z, { role: r() < 0.5 ? 'family' : 'walker', kid: r() < 0.3 });
  const seller = crowd.stand(ox + 4.6, oy + 4.6, 0, 1, z, 'wave', { role: 'vendor' });
  sellBalloons(crowd, seller, ['#e88fb4', '#5e9a4a', '#e8c33a']);
}

// ---- Colaba Causeway: arcades, street stalls, a café, a bus stop ------------------------------
function colabaTile(t) {
  const { B, crowd } = t, z = H, ox = t.x, oy = t.y, r = t.ctx.r;
  B.slab(t.x, t.y, t.w, t.d, H, '#ebe2cf', '#d9d2c4', 0, KIND.paving);
  rowOf(t, 'mumbai.colonial', ox + 0.3, ox + t.w - 0.3, oy + 0.3, 1.7, [2.4, 2.9], { h: 2.1 });
  colOf(t, 'mumbai.colonial', oy + 2.7, oy + t.d - 0.5, ox + 0.3, 1.8, [2.4, 2.8], { h: 1.9 });
  const seats = M.irani(B, r, { x: ox + 5.1, y: oy + 2.8, z, w: 2.4, d: 1.5, h: 1.3 });
  for (const [sx, sy] of seats) { P.umbrellaTable(B, sx, sy, z, '#2f6b4f'); crowd.sit(sx - 0.24, sy, 1, 0, z + 0.1, 'drink', { role: 'chai' }); crowd.sit(sx + 0.24, sy, -1, 0, z + 0.1, 'drink', { role: 'diner' }); }
  // Causeway stalls: a row of hawkers under umbrellas.
  const cols = ['#2f6fb3', '#f28c28', '#d9534f', '#2f6b4f', '#e8c33a'];
  for (let i = 0; i < 6; i++) {
    const x = ox + 2.6 + i * 0.85, y = oy + 5.3;
    P.hawker(B, r, x, y, z, cols[i % cols.length]);
    crowd.stand(x, y - 0.26, 0, 1, z, 'stand', { role: 'vendor' });
    if (r() < 0.7) crowd.stand(x + 0.1, y + 0.45, 0, -1, z, 'stand', { role: 'shopper' });
  }
  // BEST bus stop with people waiting.
  B.box(ox + 3.0, oy + 7.2, z, 1.4, 0.3, 0.04, '#c8372d');
  B.box(ox + 3.0, oy + 7.2, z + 0.62, 1.4, 0.35, 0.05, '#c8372d');
  B.text('y', ox + 3.7, oy + 7.55, z + 0.5, 0.9, 0.12, 'बस स्टॉप', { bg: '#c8372d', color: '#fbf7ee', glow: 0.4 });
  for (const x of [3.05, 4.3]) B.box(ox + x, oy + 7.25, z, 0.05, 0.05, 0.62, '#3a3340');
  P.bench(B, ox + 3.7, oy + 7.33, z, 'x');
  for (const x of [3.4, 3.7, 4.0]) crowd.sit(ox + x, oy + 7.35, 0, 1, z + 0.11, 'sit', { role: 'commuter' });
  for (let i = 0; i < 8; i++) crowd.walk([[ox + 2.3, oy + 4.6 + r() * 0.4], [ox + 7.7, oy + 4.6 + r() * 0.4]], z, { role: r() < 0.5 ? 'shopper' : 'walker' });
  D.edging(t, { trees: true });
}

// ---- west coast: Marine Drive, the Queen's Necklace, Haji Ali, the Sea Link --------------------
function westCoast(ctx) {
  const x0 = SPAN0, x1 = SEA0, y0 = SEA0, y1 = FAR_Y;
  const t = new Tile(ctx, { x: x0, y: y0, w: x1 - x0, d: y1 - y0, h: H, shadow: false }), B = t.B, z = H, r = ctx.r;
  const shore = x => 33.6 - 1.1 * Math.cos((Math.PI * (x - 15)) / 34);
  const line = (off, step = 0.4) => { const out = []; for (let x = x0; x <= x1 + 1e-6; x += step) out.push([x, shore(x) + off]); if (out[out.length - 1][0] < x1) out.push([x1, shore(x1) + off]); return out; };
  // Sea floor everywhere, land on top up to the shore curve.
  B.slab(x0, y0, x1 - x0, y1 - y0, LOW, '#6f9cc0', '#79a6cb');
  const sh = line(0);
  B.prism([[x0, y0], [x1, y0], ...sh.slice().reverse()], 0, H, '#e8dfcc', C.earth, KIND.paving);
  t.W.flat([...sh, [x1, y1], [x0, y1]], LOW + 0.005, '#000');
  // Marine Drive: road, promenade, sea wall, tetrapods.
  B.flat(ribbon(line(-1.35), 1.05), z + 0.004, '#66635f');
  const dl = line(-1.35, 0.6);
  for (let i = 0; i < dl.length - 1; i += 1) { const [a, b] = [dl[i], dl[i + 1]]; B.flat(ribbon([a, [a[0] + (b[0] - a[0]) * 0.5, a[1] + (b[1] - a[1]) * 0.5]], 0.05), z + 0.008, '#f6f2ea'); }
  B.flat(ribbon(line(-0.45), 0.75), z + 0.004, '#efe7d6', [], KIND.paving);
  B.prism(ribbon(line(-0.03, 0.3), 0.12), 0, H + 0.14, '#d9d2c4', '#c9c2b4');
  M.tetrapods(B, r, line(0.25, 0.18).flatMap(([x, y]) => [[x + (r() - 0.5) * 0.12, y + (r() - 0.5) * 0.1], [x + (r() - 0.5) * 0.12, y + 0.18 + r() * 0.08]]), LOW - 0.05);
  // The Queen's Necklace: a tight string of lamps all along the bay.
  for (const [x, y] of line(-0.14, 0.55)) P.lamp(B, x, y, z);
  for (const x of [x0 + 0.6, x0 + 2.0, x1 - 2.0, x1 - 0.6]) P.palm(B, x, y0 + 0.4, z, 1.05);
  // Traffic round the bay.
  const lanes = [line(-1.62, 0.5), line(-1.08, 0.5).reverse()];   // far enough apart that cars passing on the curve never touch
  lanes.forEach((path, li) => { for (let i = 0; i < 5; i++) t.add(new PathMover({ path, z: z + 0.006, mode: 'wrap', kind: 'car', speed: 1.2, offset: (i / 5 + li * 0.1) % 1, obj: makeCar(ctx.toon, { type: ['taxi', 'rickshaw', 'taxi', 'sedan', 'taxi'][i], rickshaw: '#2b2527', color: '#f2efe6' }) })); });
  // People: joggers at dawn, families in the evening, the wall lined with
  // sunset-watchers, couples late at night; carts along the promenade.
  const prom = line(-0.35, 0.5), prom2 = line(-0.6, 0.5);
  for (let i = 0; i < 8; i++) t.crowd.walk(i % 2 ? prom : [...prom].reverse(), z, { speed: 0.85, role: 'jogger' });
  for (let i = 0; i < 8; i++) t.crowd.walk(i % 2 ? prom2 : [...prom2].reverse(), z);
  A.family(t, prom2, z); A.family(t, [...prom2].reverse(), z);
  for (const [x, y] of line(-0.03, 0.32)) if (r() < 0.6) t.crowd.sit(x, y, 0, 1, H + 0.14, 'sit', { role: r() < 0.6 ? 'dusk' : 'nightout' });
  for (const [x, k] of [[3.5, 'bhutta'], [9.0, 'panipuri'], [16.0, 'kulfi'], [23.5, 'bhutta']]) { const y = shore(x) - 0.5; M.foodCart(B, x, y, z, k); A.eaters(t, x, y, z, [], 2, 'dusk'); }
  // Haji Ali on its islet, reached by the causeway.
  const hx = 12.6, hy = 35.0;
  B.island(hx, hy, 1.35, 1.1, H, '#f2efe6', '#d9d2c4', 0, KIND.paving);
  M.hajiAli(B, hx - 0.1, hy - 0.05, H);
  const cw = [[hx, shore(hx) + 0.02], [hx, hy - 1.05]];
  B.prism(ribbon(cw, 0.36), 0, 0.3, '#ddd4c2', '#c9c0ae', KIND.paving);
  for (let i = 0; i < 6; i++) t.crowd.walk(i % 2 ? cw : [...cw].reverse(), 0.3, { speed: 0.2 + r() * 0.08, role: i % 3 ? 'devotee' : 'family' });
  // The Sea Link: it lands at Bandra (an outskirts piece to the west),
  // strides over a channel and along the coast past its tower, then curves
  // in to touch down on Marine Drive itself. Cars ramp up and down both ends.
  seaLink(t, ctx);
  A.birds(t, { cx: 18.5, cy: 34.4, z, n: 7, kind: 'gull', R: 1.8 });
  A.birds(t, { cx: 6.0, cy: 34.2, z, n: 5, kind: 'gull', R: 1.4 });
  t.add(new PathMover({ path: ellipse(22, 34.9, 3.0, 0.6, 24), z: LOW + 0.005, mode: 'loop', kind: 'boat', speed: 0.3, offset: 0.2, obj: makeFishingBoat(ctx.toon, { hull: '#2f6fb3', stripe: '#e8c33a' }) }));
  return t;
}

// ---- the Sea Link ---------------------------------------------------------------------------------
export const SEALINK = { corners: [[-9.6, 35.3], [4.8, 35.3], [8.9, 32.35]], deckZ: 0.85 };
function seaLink(t, ctx) {
  const B = t.B, path = filletPath(SEALINK.corners, 2.0, 0.12), L = path.len, D = SEALINK.deckZ;
  const MED = 0.17, LANE = 0.52, HW = MED + LANE + 0.06;
  // Height along the route: up a ramp from Bandra's road, level over the sea,
  // and down a ramp onto Marine Drive.
  const RAMP0 = 1.8, RAMP1 = 2.4;
  const zAt = s2 => s2 < RAMP0 ? H + (D - H) * (s2 / RAMP0) : s2 > L - RAMP1 ? H + (D - H) * ((L - s2) / RAMP1) : D;
  // A channel of sea between Bandra and the coast, under the bridge.
  B.slab(-6.8, 33.9, 5.2, 2.7, LOW, '#6f9cc0', '#79a6cb');
  t.W.flat(rect(-6.8, 33.9, 5.2, 2.7), LOW + 0.005, '#000');
  const seg = (s0, s1, off, across, h, dz, color) => {
    const [x0, y0] = path.at(s0), [x1, y1] = path.at(s1), [, , tx, ty] = path.at((s0 + s1) / 2);
    const nx = -ty, ny = tx, z0 = zAt(s0), z1 = zAt(s1), len = Math.hypot(x1 - x0, y1 - y0) + 0.02;
    const g = new THREE.BoxGeometry(len, h, across).rotateZ(Math.atan2(z1 - z0, len)).rotateY(Math.atan2(-ty, tx));
    B.push(B.at(g, (x0 + x1) / 2 + nx * off, (y0 + y1) / 2 + ny * off, (z0 + z1) / 2 + dz + h / 2), color);
  };
  const N = Math.ceil(L / 0.25);
  for (let i = 0; i < N; i++) {
    const s0 = (i * L) / N, s1 = ((i + 1) * L) / N;
    seg(s0, s1, 0, 2 * HW, 0.1, -0.1, '#d9d4ca');                                   // deck
    for (const sd of [-1, 1]) {
      seg(s0, s1, sd * (MED + LANE / 2), LANE, 0.02, 0.0, '#66635f');                 // carriageway
      seg(s0, s1, sd * (MED + LANE + 0.03), 0.06, 0.07, 0.0, '#eeeae2');              // parapet
    }
    seg(s0, s1, 0, 2 * MED, 0.06, 0.0, '#e6e1d6');                                    // median
  }
  // Piers wherever the deck is over the water.
  for (let s2 = RAMP0 + 0.4; s2 < L - RAMP1 - 0.6; s2 += 0.9) { const [x, y] = path.at(s2); if (Math.abs(x - 3.6) > 0.5) B.cyl(x, y, 0, 0.1, zAt(s2) - 0.1, '#d9d4ca', 8); }
  M.seaLinkPylon(B, 3.6, 35.3, D + 0.06, 3.6);
  // Traffic: a lane each way, left of travel, one speed per lane so the
  // evenly spaced cars never meet.
  // The lanes stop just short of the Marine Drive touchdown, so cars fade in
  // and out on the bridge, never across the road's own lanes.
  const TRIM = 1.0;
  for (const [dir, off] of [[1, MED + LANE / 2], [-1, MED + LANE / 2]]) {
    const pts = [];
    for (let k = 0; k <= 200; k++) {
      const sC = dir > 0 ? (k / 200) * (L - TRIM) : (L - TRIM) * (1 - k / 200);
      const [x, y, tx, ty] = path.at(sC), side = dir > 0 ? 1 : -1;
      pts.push([x - ty * off * side, y + tx * off * side, zAt(sC) + 0.022]);
    }
    for (let i = 0; i < 4; i++) t.add(new PathMover({ path: pts, z: D, mode: 'wrap', kind: 'car', speed: 1.4, offset: (i / 4 + (dir > 0 ? 0 : 0.13)) % 1, obj: makeCar(ctx.toon, { type: ['taxi', 'sedan', 'hatch', 'taxi'][i], color: ['#f2efe6', '#3f7fae', '#d9534f', '#f2efe6'][i] }) }));
  }
}

// ---- east harbour: ferries off the Gateway, a cargo ship, Sassoon dock -------------------------
function harbour(ctx) {
  const x0 = SEA0, y0 = SPAN0, x1 = FAR_X, y1 = FAR_Y;
  const t = new Tile(ctx, { x: x0, y: y0, w: x1 - x0, d: y1 - y0, h: H, shadow: false }), B = t.B, z = H, r = ctx.r;
  B.slab(x0, y0, x1 - x0, y1 - y0, LOW, '#6f9cc0', '#79a6cb');
  t.W.flat(rect(x0, y0, x1 - x0, y1 - y0), LOW + 0.005, '#000');
  // Gateway jetty and the ferries.
  P.pier(B, x0, 14.4, LOW, 1.8, 0.6, H - LOW);
  for (const [bx, by, c] of [[32.6, 13.7, '#3f7fae'], [32.6, 15.5, '#d9534f'], [33.6, 14.6, '#e8c33a']]) t.add(new PathMover({ path: [[bx, by], [bx + 0.01, by]], z: LOW + 0.005, mode: 'idle', kind: 'boat', offset: r(), obj: makeBoat(ctx.toon, { color: c }) }));
  t.add(new PathMover({ path: ellipse(33.2, 9.0, 0.9, 2.6, 28), z: LOW + 0.005, mode: 'loop', kind: 'boat', speed: 0.35, offset: 0.1, obj: makeBoat(ctx.toon, { color: '#3f7fae' }) }));
  t.add(new PathMover({ path: ellipse(33.2, 20.5, 0.9, 2.6, 24).reverse(), z: LOW + 0.005, mode: 'loop', kind: 'boat', speed: 0.28, offset: 0.5, obj: makeSailboat(ctx.toon) }));
  // A cargo ship crossing slowly, and a grey ship at anchor.
  t.add(new PathMover({ path: [[34.7, 1.0], [34.7, 29.6]], z: LOW + 0.005, mode: 'pingpong', kind: 'boat', speed: 0.18, offset: 0.3, obj: makeShip(ctx.toon, { hull: '#3a3340' }) }));
  t.add(new PathMover({ path: [[33.0, 4.5], [33.01, 4.5]], z: LOW + 0.005, mode: 'idle', kind: 'boat', offset: 0.4, obj: makeShip(ctx.toon, { hull: '#7d8796' }) }));
  // Sassoon dock: a quay with fish baskets and painted Koli boats.
  B.slab(x0, 30.6, 2.6, 2.4, H, '#d9c3a0', C.earth, 0, KIND.paving);
  for (let i = 0; i < 6; i++) B.cyl(x0 + 0.4 + (i % 3) * 0.35, 31.0 + Math.floor(i / 3) * 0.35, z, 0.1, 0.12, ['#c86a4c', '#2f6fb3', '#e8c33a'][i % 3], 8);
  for (let i = 0; i < 4; i++) t.crowd.sit(x0 + 0.5 + i * 0.4, 32.4, 0, 1, z + 0.03, 'sit', { role: 'worker' });
  t.crowd.walk([[x0 + 0.3, 32.9], [x0 + 2.4, 32.9]], z, { role: 'worker' });
  const koli = [['#2f6fb3', '#e8c33a'], ['#d9534f', '#f6f1e6'], ['#5e9a4a', '#e8c33a'], ['#e8c33a', '#2f6fb3'], ['#7b5ea7', '#f6f1e6']];
  koli.forEach(([h, s], i) => t.add(new PathMover({ path: [[33.4 + (i % 2) * 0.35, 30.8 + i * 0.85], [33.41 + (i % 2) * 0.35, 30.8 + i * 0.85]], z: LOW + 0.005, mode: 'idle', kind: 'boat', offset: r(), obj: makeFishingBoat(ctx.toon, { hull: h, stripe: s }) })));
  t.add(new PathMover({ path: ellipse(33.3, 26.3, 0.8, 1.6, 20), z: LOW + 0.005, mode: 'loop', kind: 'boat', speed: 0.25, offset: 0.6, obj: makeFishingBoat(ctx.toon, { hull: '#c8372d', stripe: '#f6f1e6' }) }));
  A.birds(t, { cx: 33.2, cy: 16, z, n: 7, kind: 'gull', R: 1.6 });
  A.birds(t, { cx: 33.2, cy: 31, z, n: 6, kind: 'gull', R: 1.3 });
  return t;
}

// ---- extras ----------------------------------------------------------------------------------
function dhobiGhat(ctx, x, y) {
  const t = new Tile(ctx, { x, y, w: 5.4, d: 4.2, h: H }), B = t.B, z = H, r = ctx.r;
  B.slab(x, y, 5.4, 4.2, H, '#d9d2c4', '#b9b3aa', 0, KIND.paving);
  for (let i = 0; i < 4; i++) { const sx = x + 0.25 + i * 1.3; B.box(sx, y + 0.2, z, 1.1, 0.8, 0.55, ['#c86a4c', '#9cc2e3', '#e8b48f', '#a9d4b3'][i]); B.window('y', sx + 0.55, y + 1.0, z + 0.3, 0.14, 0.16, { mullions: false }); B.withKind(KIND.roof, () => B.box(sx - 0.05, y + 0.15, z + 0.55, 1.2, 0.95, 0.04, '#8a8f99')); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
    const px = x + 0.3 + i * 0.82, py = y + 1.45 + j * 0.8;
    B.box(px, py, z, 0.66, 0.6, 0.14, '#b9b3aa');
    t.W.flat(rect(px + 0.06, py + 0.06, 0.54, 0.48), z + 0.141, '#000');
    B.box(px + 0.42, py + 0.2, z + 0.14, 0.18, 0.12, 0.08, '#8a847c');
    if (r() < 0.75) t.crowd.stand(px + 0.3, py + 0.28, 1, 0, z + 0.14, 'stretch', { role: 'worker', free: true });
  }
  for (let j = 0; j < 4; j++) P.laundry(B, x + 0.2, y + 1.3 + j * 0.8, x + 5.2, y + 1.3 + j * 0.8, z + 0.2, r);
  return t;
}

function banganga(ctx, x, y) {
  const t = new Tile(ctx, { x, y, w: 5.2, d: 4.6, h: H }), B = t.B, z = H, r = ctx.r;
  // Ground with a hole cut for the sunken tank.
  const hx = x + 0.6, hy = y + 0.6, hw = 3.2, hd = 2.8, floor = 0.06;
  B.slab(x, y, 5.2, 4.6, floor, '#c4b494', '#c9bea8');
  B.slab(x, y, 5.2, hy - y, H, '#e3d8c4', '#c9bea8', 0, KIND.paving);
  B.slab(x, hy + hd, 5.2, y + 4.6 - hy - hd, H, '#e3d8c4', '#c9bea8', 0, KIND.paving);
  B.slab(x, hy, hx - x, hd, H, '#e3d8c4', '#c9bea8', 0, KIND.paving);
  B.slab(hx + hw, hy, x + 5.2 - hx - hw, hd, H, '#e3d8c4', '#c9bea8', 0, KIND.paving);
  M.bangangaTank(B, t, hx, hy, floor, z, hw, hd);
  for (const [sx, sy] of [[4.5, 0.6], [4.5, 1.7], [4.5, 2.8]]) M.shrine(B, x + sx, y + sy, z);
  P.banyan(B, x + 0.6, y + 4.0, z, 1.0); P.gulmohar(B, x + 4.6, y + 4.0, z, 1.0);
  for (let i = 0; i < 6; i++) t.crowd.sit(x + 1.0 + i * 0.42, y + 3.3, 0, -1, z - 0.06, 'sit', { role: r() < 0.5 ? 'devotee' : 'chatter' });
  t.crowd.walk([[x + 0.3, y + 4.2], [x + 4.0, y + 4.2]], z, { role: 'devotee' });
  A.birds(t, { cx: x + 2.2, cy: y + 4.15, z, n: 10, kind: 'pigeon', R: 0.35 });
  return t;
}
