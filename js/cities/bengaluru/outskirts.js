// Bengaluru's outskirts: floating pieces round the city.
//
//   left:         Nandi Hills: a terraced hill, its temple and fort wall on
//                 top, wrapped in a sea of fog at dawn
//   top:          ISKCON on its hill: a gold-tipped tower and a glass hall
//   right:        a flyover interchange: an elevated ring road, a higher
//                 flyover crossing it, traffic on both
//   front:        Bannerghatta: elephants, a tiger, a safari jeep, a water hole

import * as THREE from 'three';
import { rect, ellipse, KIND, colorize, prep, glassKind } from '../../engine/build.js';
import * as P from '../../engine/props.js';
import * as A from '../../engine/activities.js';
import { PathMover, makeCar, makeElephant, makeTiger, makeScooter } from '../../engine/movers.js';
import { Tile } from '../../engine/tiles.js';
import { view, K } from '../../engine/world.js';

const H = 0.4;

export function outskirts(ctx) {
  return [
    iskcon(ctx, 13.5, -12.6),
    nandiHills(ctx, -11.0, 6.0),
    flyover(ctx, 46.0, 3.0),
    bannerghatta(ctx, 8.5, 38.8),
  ];
}

// ---- Nandi Hills ------------------------------------------------------------------------------
function nandiHills(ctx, cx, cy) {
  const RX = 4.0, RY = 3.4;
  const t = new Tile(ctx, { island: { cx, cy, rx: RX, ry: RY }, h: H }), B = t.B, z = H, r = ctx.r;
  const ROCK = '#8a7a5a';
  B.island(cx, cy, RX, RY, H, '#a9c07e', ROCK, 0, KIND.grass);
  B.island(cx + 0.2, cy - 0.2, 2.9, 2.4, 0.7, '#8fb06a', ROCK, z, KIND.grass);
  B.island(cx + 0.3, cy - 0.3, 1.9, 1.6, 0.6, '#9ab872', ROCK, z + 0.7, KIND.grass);
  B.island(cx + 0.4, cy - 0.4, 1.2, 1.0, 0.3, '#b5b98a', '#9a8a6a', z + 1.3, KIND.grass);
  for (let i = 0; i < 14; i++) { const a = r() * 6.283, d = 2.2 + r() * 0.5; P.tree(B, cx + 0.2 + Math.cos(a) * d * 0.95, cy - 0.2 + Math.sin(a) * d * 0.8, z + 0.7, 0.8 + r() * 0.3, i % 2 ? '#5e8f45' : '#6f9e50'); }
  // On the summit: the temple, a stretch of the old fort wall, the viewpoint.
  const tz = z + 1.6, tx = cx + 0.4, ty = cy - 0.5;
  B.box(tx - 0.35, ty - 0.3, tz, 0.7, 0.6, 0.35, '#d8cbb3');
  for (let i = 0; i < 3; i++) B.box(tx - 0.25 + i * 0.05, ty - 0.2 + i * 0.05, tz + 0.35 + i * 0.12, 0.5 - i * 0.1, 0.4 - i * 0.1, 0.12, i % 2 ? '#d8cbb3' : '#c4b59a');
  B.cone(tx, ty, tz + 0.72, 0.04, 0.14, '#e2b64a', 6);
  for (let i = 0; i < 10; i++) { const a = -0.4 + (i / 9) * 2.2; B.box(cx + 0.4 + Math.cos(a) * 1.05 - 0.08, cy - 0.4 + Math.sin(a) * 0.88 - 0.08, tz, 0.16, 0.16, 0.18, '#c4b59a'); }
  for (let i = 0; i < 6; i++) t.crowd.stand(cx + 0.9 + (i % 3) * 0.25, cy + 0.15 + Math.floor(i / 3) * 0.2, 1, 0.3, tz, i % 2 ? 'wave' : 'stand', { role: 'news', free: true });   // sunrise watchers
  // The sea of fog: a soft ring round the hill's waist, there only at dawn.
  const fog = new THREE.Mesh(colorize(prep(new THREE.RingGeometry(2.3 * K, 3.7 * K, 48).rotateX(-Math.PI / 2).scale(1, 1, RY / RX)), '#f6f5f1'), ctx.toon);
  fog.position.set(cx * K, (z + 0.9) * K, cy * K);
  t.addObject(fog);
  t.onUpdate(() => { fog.visible = view.when[0] > 0.35; });
  A.birds(t, { cx, cy, z: z + 1.4, n: 7, kind: 'pigeon', R: 1.8 });
  return t;
}

// ---- ISKCON on its hill ---------------------------------------------------------------------------
function iskcon(ctx, x, y) {
  const W = 7.0, D = 6.0;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H, r = ctx.r;
  B.slab(x, y, W, D, H, '#a9cf86', '#8a7a5a', 0, KIND.grass);
  B.island(x + 3.2, y + 2.4, 2.8, 2.0, 0.5, '#e3dccd', '#a8a090', z, KIND.paving);
  const hz = z + 0.5, cx = x + 3.2, cy = y + 2.2;
  // The glass-fronted hall and the tall tower with its gold kalasha.
  B.box(cx - 1.6, cy - 0.6, hz, 3.2, 1.2, 0.8, '#f6f2ea');
  B.withKind(glassKind(0.02), () => B.box(cx - 1.4, cy + 0.6, hz + 0.08, 2.8, 0.02, 0.6, '#7fa6cf'));
  for (let i = 0; i <= 7; i++) B.box(cx - 1.4 + i * 0.4 - 0.015, cy + 0.6, hz + 0.08, 0.03, 0.03, 0.6, '#f6f2ea');
  for (let i = 0; i < 6; i++) { const s = 0.6 - i * 0.08; B.box(cx - s, cy - 0.5 - s * 0.6, hz + 0.8 + i * 0.3, s * 2, s * 1.2, 0.3, i % 2 ? '#f6f2ea' : '#e8dcc0'); }
  B.cyl(cx, cy - 0.5, hz + 2.6, 0.12, 0.2, '#e2b64a', 10); B.cone(cx, cy - 0.5, hz + 2.8, 0.08, 0.3, '#e2b64a', 8);
  for (const dx of [-1.2, 1.2]) { B.box(cx + dx - 0.25, cy - 0.45, hz + 0.8, 0.5, 0.5, 0.45, '#f6f2ea'); B.cone(cx + dx, cy - 0.2, hz + 1.25, 0.26, 0.4, '#e2b64a', 4); }
  B.cyl(cx + 1.9, cy + 1.0, hz, 0.04, 1.7, '#e2b64a', 8);                                          // dhwaja stambha
  // Steps up the hill, devotees on them.
  for (let i = 0; i < 6; i++) B.box(cx - 0.6, y + 4.4 + i * 0.16, z, 1.2, 0.16, 0.5 - i * 0.08, '#e3dccd');
  for (let i = 0; i < 10; i++) t.crowd.walk([[cx, y + D - 0.2], [cx, y + 4.4], [cx, cy + 0.9]], z, { role: 'devotee', speed: 0.2, offset: i / 10 });
  for (const [px, py] of [[x + 0.5, y + 0.5], [x + W - 0.5, y + 0.5], [x + 0.5, y + D - 0.6], [x + W - 0.5, y + D - 0.6]]) P.bloomTree(B, px, py, z, 0.95, r() < 0.5 ? '#9b7fd4' : '#e88fb4');
  B.withKind(KIND.lamp, () => { for (let i = 0; i < 8; i++) B.sphere(cx - 1.5 + i * 0.43, cy + 0.65, hz + 0.78, 0.03, '#ffd27a', 5); });
  return t;
}

// ---- a flyover interchange ------------------------------------------------------------------------
// An elevated ring with traffic going round, a higher flyover crossing
// straight over it, a garden roundabout underneath.
function flyover(ctx, x, y) {
  const W = 7.6, D = 7.0;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H;
  B.slab(x, y, W, D, H, '#e3e0d6', '#c9c3b8', 0, KIND.paving);
  const cx = x + W / 2, cy = y + D / 2, RX = 2.4, RY = 2.1;
  B.flat(ellipse(cx, cy, RX + 0.7, RY + 0.7, 40), z + 0.004, '#66635f', [ellipse(cx, cy, RX - 0.9, RY - 0.9, 40)]);
  B.flat(ellipse(cx, cy, RX - 0.9, RY - 0.9, 40), z + 0.005, '#a9cf86', [], KIND.grass);
  P.statue(B, cx, cy, z); P.flowerBed(B, ctx.r, cx - 0.6, cy + 0.5, z, 1.2, 0.4);
  // Deck pieces laid along a polyline at height zz.
  const deck = (pts, zz, w, closed) => {
    const n = pts.length - (closed ? 0 : 1);
    for (let i = 0; i < n; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], len = Math.hypot(bx - ax, by - ay) + 0.03, ang = Math.atan2(-(by - ay), bx - ax);
      B.push(B.at(new THREE.BoxGeometry(len, 0.1, w).rotateY(ang), (ax + bx) / 2, (ay + by) / 2, zz - 0.05), '#d9d4ca');
      B.push(B.at(new THREE.BoxGeometry(len, 0.012, w - 0.12).rotateY(ang), (ax + bx) / 2, (ay + by) / 2, zz + 0.006), '#66635f');
      for (const s of [-1, 1]) { const nx = -(by - ay) / len, ny = (bx - ax) / len; B.push(B.at(new THREE.BoxGeometry(len, 0.08, 0.04).rotateY(ang), (ax + bx) / 2 + nx * s * (w / 2 - 0.02), (ay + by) / 2 + ny * s * (w / 2 - 0.02), zz + 0.04), '#eeeae2'); }
    }
  };
  const ring = ellipse(cx, cy, RX, RY, 48), RZ = z + 0.75;
  deck(ring, RZ, 0.8, true);
  for (let i = 0; i < 48; i += 6) { const [px, py] = ring[i]; if (Math.abs(px - cx) > 0.6) B.cyl(px, py, z, 0.09, RZ - z - 0.1, '#cfc8bb', 8); }
  // The straight flyover, higher, crossing the ring along y.
  const FZ = z + 1.45, fl = [[cx, y + 0.2], [cx, y + D - 0.2]];
  deck(fl, FZ, 1.1, false);
  for (const py of [y + 0.8, y + D - 0.8]) B.cyl(cx, py, z, 0.12, FZ - z - 0.1, '#cfc8bb', 10);
  // Traffic: round the ring (one lane, evenly spaced, one speed), and both
  // ways over the flyover (a lane each).
  for (let i = 0; i < 5; i++) t.add(new PathMover({ path: ring, z: RZ + 0.012, mode: 'loop', kind: 'car', speed: 0.7, offset: i / 5, obj: i % 2 ? makeScooter(ctx.toon, { color: '#2f6fb3' }) : makeCar(ctx.toon, { type: i % 4 ? 'sedan' : 'rickshaw', color: '#f2efe6', rickshaw: '#2f6b4f' }) }));
  for (const [dx, dir] of [[-0.25, 1], [0.25, -1]]) for (let i = 0; i < 3; i++) {
    const p = dir > 0 ? [[cx + dx, y + 0.2], [cx + dx, y + D - 0.2]] : [[cx + dx, y + D - 0.2], [cx + dx, y + 0.2]];
    t.add(new PathMover({ path: p, z: FZ + 0.012, mode: 'wrap', kind: 'car', speed: 1.1, offset: (i / 3 + (dir > 0 ? 0 : 0.15)) % 1, obj: makeCar(ctx.toon, { type: ['sedan', 'hatch', 'van'][i], color: ['#f2efe6', '#d9534f', '#9a9298'][i] }) }));
  }
  for (const [px, py] of [[x + 0.4, y + 0.4], [x + W - 0.4, y + 0.4], [x + 0.4, y + D - 0.4], [x + W - 0.4, y + D - 0.4]]) P.rainTree(B, px, py, z, 0.95);
  return t;
}

// ---- Bannerghatta: a patch of scrub forest with elephants and a tiger -----------------------------------
function bannerghatta(ctx, x, y) {
  const W = 8.0, D = 5.2;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H, r = ctx.r;
  B.slab(x, y, W, D, H, '#c9c28a', '#a08a62', 0, KIND.grass);
  // A water hole, boulders, scrub trees.
  B.box(x + 3.2, y + 1.6, z, 1.8, 1.2, 0.05, '#a08a62'); t.W.flat(ellipse(x + 4.1, y + 2.2, 0.85, 0.55, 20), z + 0.052, '#000');
  for (let i = 0; i < 7; i++) B.ico(x + 0.5 + r() * 7, y + 0.3 + r() * 0.8, z + 0.1, 0.15 + r() * 0.15, '#a9a49a');
  for (let i = 0; i < 9; i++) P.tree(B, x + 0.4 + (i % 5) * 1.75, y + (i < 5 ? 0.5 : 4.7), z, 0.85 + r() * 0.25, '#8ea85e');
  // Elephants: two by the water, one browsing; plain grey (no howdah).
  const ele = { cloth: '#9a9298', howdah: '#9a9298' };
  for (const [ex, ey] of [[x + 2.6, y + 2.0], [x + 5.6, y + 2.4]]) t.add(new PathMover({ path: [[ex, ey], [ex + 0.01, ey + 0.01]], z, mode: 'idle', kind: 'dog', offset: r(), obj: makeElephant(ctx.toon, ele) }));
  t.add(new PathMover({ path: [[x + 5.9, y + 4.15], [x + 6.9, y + 4.35]], z, mode: 'pingpong', kind: 'dog', speed: 0.05, offset: 0.2, obj: makeElephant(ctx.toon, ele) }));
  t.add(new PathMover({ path: [[x + 0.6, y + 3.6], [x + 1.9, y + 3.9]], z, mode: 'pingpong', kind: 'dog', speed: 0.09, offset: 0.5, obj: makeTiger(ctx.toon) }));
  // The safari jeep on its track round the edge.
  const track = [[x + 0.5, y + 1.3], [x + 7.5, y + 1.3], [x + 7.5, y + 3.0], [x + 3.4, y + 3.2], [x + 0.5, y + 3.0]];
  t.add(new PathMover({ path: track, z: z + 0.005, mode: 'loop', kind: 'car', speed: 0.3, offset: 0.1, obj: makeCar(ctx.toon, { type: 'van', color: '#2f6b4f', roof: '#e8dcc0' }) }));
  A.birds(t, { cx: x + 4.1, cy: y + 2.2, z, n: 8, kind: 'gull', R: 0.8 });
  return t;
}
