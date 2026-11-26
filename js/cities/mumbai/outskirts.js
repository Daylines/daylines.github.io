// Mumbai's outskirts: floating pieces around the diorama, so the paper
// around the city isn't empty. Each one is its own small tile that drops in
// after the city, with a soft shadow on the paper.
//
//   left:          a film shoot (a palace set, floodlights, a crane, dancers)
//   front-left:    a Koli fishing village on an island
//   front:         a striped lighthouse on a rocky islet
//   front-right:   Elephanta: a cave temple cut into a wooded island, a ferry
//   right:         the container port: gantry cranes, stacks, a ship
//   top-right:     the racecourse: horses galloping round, a grandstand

import { rect, ellipse, ribbon, KIND, glassKind, GLASS } from '../../engine/build.js';
import * as P from '../../engine/props.js';
import * as A from '../../engine/activities.js';
import { PathMover, makeBoat, makeFishingBoat, makeShip, makeCar, makeHorse } from '../../engine/movers.js';
import { PALETTE as C } from '../../engine/palette.js';
import { Tile } from '../../engine/tiles.js';
import { view } from '../../engine/world.js';
import * as M from './assets.js';

const H = 0.4, LOW = 0.22;
const SEA_TOP = '#79a6cb', SEA_SIDE = '#6f9cc0';

export function outskirts(ctx) {
  return [
    racecourse(ctx, 7.0, -11.6),
    port(ctx, 38.4, 0.8),
    filmShoot(ctx, -10.6, 11.4),
    elephanta(ctx, 41.6, 27.6),
    lighthouseIslet(ctx, 15.0, 41.4),
    koliVillage(ctx, -2.0, 40.8),
    bandra(ctx, -14.2, 32.6),
  ];
}

// A disc of sea on its own: the base for the island pieces.
function seaDisc(t, cx, cy, rx, ry) {
  t.B.island(cx, cy, rx, ry, LOW, SEA_TOP, SEA_SIDE);
  t.W.flat(ellipse(cx, cy, rx, ry, 48), LOW + 0.005, '#000');
}

// ---- film shoot ----------------------------------------------------------------------------
function filmShoot(ctx, x, y) {
  const W = 5.6, D = 4.6;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H, r = ctx.r;
  B.slab(x, y, W, D, H, '#e6dcc8', C.earth, 0, KIND.paving);
  // The set: a palace front with nothing behind it but timber braces.
  const sx = x + 1.0, sy = y + 0.9, sw = 3.0;
  B.box(sx, sy, z, sw, 0.12, 1.5, '#e7a3a8');
  B.box(sx - 0.05, sy - 0.02, z + 1.5, sw + 0.1, 0.16, 0.1, '#f3d9c4');
  B.box(sx + 1.05, sy - 0.02, z + 1.6, 0.9, 0.16, 0.22, '#e7a3a8');
  B.dome(sx + 1.5, sy + 0.06, z + 1.82, 0.36, 0.42, '#f1c75b');
  for (const dx of [0.15, sw - 0.15]) { B.cyl(sx + dx, sy + 0.06, z + 1.6, 0.11, 0.25, '#e7a3a8', 10); B.dome(sx + dx, sy + 0.06, z + 1.85, 0.13, 0.16, '#f1c75b'); }
  for (let i = 0; i < 5; i++) B.window('y', sx + 0.35 + i * 0.58, sy + 0.12, z + 1.08, 0.2, 0.34, { arch: true, mullions: false });
  B.scaled(sx + 1.5, sy + 0.12, z, 1.6, () => B.door('y', sx + 1.5, sy + 0.12, z, { doorColor: '#7b3550' }));
  for (let i = 0; i < 4; i++) B.box(sx + 0.2 + i * 0.85, sy - 0.5, z, 0.05, 0.5, 0.05, '#b08a5e');   // braces
  for (let i = 0; i < 4; i++) B.box(sx + 0.2 + i * 0.85, sy - 0.5, z, 0.05, 0.05, 1.3, '#b08a5e');
  B.box(sx + 0.1, sy - 0.5, z + 0.7, sw - 0.2, 0.05, 0.05, '#b08a5e');
  // Floodlights, a reflector, the camera on a crane and one on a tripod.
  P.floodlight(B, x + 0.5, y + 2.6, z, 1.3); P.floodlight(B, x + W - 0.5, y + 2.6, z, 1.3);
  B.box(x + 0.35, y + 3.5, z, 0.05, 0.05, 0.4, '#3a3436'); B.box(x + 0.2, y + 3.5, z + 0.4, 0.4, 0.04, 0.32, '#f4ecd6');
  const cx = x + 3.9, cy = y + 3.6;
  B.cyl(cx, cy, z, 0.16, 0.12, '#3a3436', 10); B.cyl(cx, cy, z + 0.12, 0.05, 0.55, '#d9534f', 8);
  B.box(cx - 1.0, cy - 0.04, z + 0.67, 1.35, 0.08, 0.06, '#d9534f');
  B.box(cx + 0.3, cy - 0.06, z + 0.6, 0.18, 0.12, 0.14, '#3a3436');                      // counterweight
  B.box(cx - 1.05, cy - 0.06, z + 0.5, 0.16, 0.12, 0.13, '#2b2527');                     // camera
  B.cyl(cx - 1.06, cy, z + 0.565, 0.035, 0.03, '#5d6d88', 8);
  B.cyl(x + 1.6, y + 3.9, z, 0.025, 0.36, '#3a3436', 5); B.box(x + 1.52, y + 3.82, z + 0.36, 0.16, 0.12, 0.1, '#2b2527');
  // Director's chairs and a shade umbrella.
  for (const dx of [0, 0.32]) { B.box(x + 2.3 + dx, y + 4.0, z, 0.2, 0.2, 0.16, '#3a3436'); B.box(x + 2.3 + dx, y + 4.18, z + 0.16, 0.2, 0.03, 0.16, '#d9534f'); }
  P.umbrellaTable(B, x + 2.6, y + 3.6, z, '#3f7fae');
  P.palm(B, x + 0.35, y + 0.4, z, 1.0); P.palm(B, x + W - 0.35, y + 0.45, z, 0.9);
  // The song: dancers in two rows, the lead pair in front, the crew watching.
  for (let i = 0; i < 6; i++) t.crowd.stand(sx + 0.35 + i * 0.47, sy + 0.75, 0, 1, z, 'cheer', { role: 'event' });
  for (let i = 0; i < 5; i++) t.crowd.stand(sx + 0.6 + i * 0.47, sy + 1.2, 0, 1, z, 'cheer', { role: 'event' });
  t.crowd.stand(sx + 1.3, sy + 1.75, 1, 0.3, z, 'wave', { role: 'event' });
  t.crowd.stand(sx + 1.75, sy + 1.75, -1, 0.3, z, 'wave', { role: 'event' });
  t.crowd.sit(x + 2.3, y + 4.05, 0, -1, z + 0.16, 'sit', { role: 'worker' });
  t.crowd.stand(cx - 0.9, cy + 0.25, 0, -1, z, 'stand', { role: 'worker' });
  t.crowd.stand(x + 1.6, y + 4.15, 0, -1, z, 'stand', { role: 'worker' });
  t.crowd.cluster(x + 4.9, y + 2.4, 3, z, 0.22, 'worker');
  // A vanity van parked at the side.
  B.box(x + 0.2, y + 4.3 - 0.05, z, 1.3, 0.3, 0.42, '#f6f1e6'); B.box(x + 0.2, y + 4.25, z + 0.18, 1.3, 0.31, 0.05, '#7b5ea7');
  for (const u of [0.3, 1.2]) B.cyl(x + 0.2 + u, y + 4.6, z, 0.07, 0.04, '#2b2527', 10);
  return t;
}

// ---- Koli fishing village --------------------------------------------------------------------
function koliVillage(ctx, cx, cy) {
  const RX = 3.1, RY = 2.4;
  const t = new Tile(ctx, { island: { cx, cy, rx: RX, ry: RY }, h: H }), B = t.B, z = H, r = ctx.r;
  seaDisc(t, cx, cy, RX, RY);
  const lx = cx - 0.35, ly = cy - 0.3;
  B.island(lx, ly, 2.2, 1.6, H, '#e9d9b3', C.earth);
  // Painted houses with tin and tile roofs.
  const huts = [[-1.5, -1.0, '#3f7fae', '#8a8f99'], [-0.6, -1.25, '#e88fb4', '#c86a4c'], [0.35, -1.15, '#e8c33a', '#8a8f99'], [-1.75, -0.05, '#5f9c95', '#c86a4c']];
  for (const [dx, dy, wall, roof] of huts) {
    const hx = lx + dx, hy = ly + dy;
    B.box(hx, hy, z, 0.72, 0.6, 0.44, wall);
    B.gable(hx, hy, z + 0.44, 0.72, 0.6, 0.22, roof, wall, 'x');
    B.door('y', hx + 0.36, hy + 0.6, z, { doorColor: '#f6f1e6' });
    B.window('x', hy + 0.3, hx + 0.72, z + 0.26, 0.14, 0.14, { mullions: false });
  }
  // Racks of bombil drying in the sun.
  for (let j = 0; j < 2; j++) {
    const ry0 = ly + 0.15 + j * 0.45, rx0 = lx - 0.2;
    for (const u of [0, 1.4]) B.cyl(rx0 + u, ry0, z, 0.02, 0.42, '#8a6a45', 5);
    B.box(rx0, ry0 - 0.01, z + 0.4, 1.4, 0.02, 0.02, '#8a6a45');
    for (let k = 0; k < 12; k++) B.box(rx0 + 0.08 + k * 0.11, ry0 - 0.012, z + 0.24, 0.025, 0.024, 0.15, '#e8a25a');
  }
  // Nets spread out, baskets, a palm or two.
  B.flat(ellipse(lx + 1.15, ly + 0.55, 0.45, 0.3, 16), z + 0.006, '#6b5a4a');
  for (let i = 0; i < 5; i++) B.cyl(lx + 0.9 + (i % 3) * 0.22, ly - 0.45 + Math.floor(i / 3) * 0.22, z, 0.08, 0.1, ['#c86a4c', '#2f6fb3', '#e8c33a'][i % 3], 8);
  P.palm(B, lx + 1.6, ly - 0.7, z, 1.05); P.palm(B, lx - 1.9, ly + 0.9, z, 0.95);
  // People at work: sorting the catch, mending nets, hauling baskets.
  for (let i = 0; i < 3; i++) t.crowd.stand(lx + 0.95 + i * 0.25, ly + 0.95, 0, -1, z, 'crouch', { role: 'fisher' });
  t.crowd.stand(lx + 0.2, ly - 0.45, 0, 1, z, 'stand', { role: 'worker' });
  t.crowd.walk([[lx - 1.2, ly + 0.95], [lx + 0.8, ly + 1.1]], z, { role: 'worker' });
  t.crowd.walk([[lx - 0.9, ly - 0.3], [lx + 1.3, ly - 0.2]], z, { role: 'fisher' });
  // Boats pulled up at the water's edge, and one heading out.
  const boats = [['#2f6fb3', '#e8c33a'], ['#d9534f', '#f6f1e6'], ['#5e9a4a', '#e8c33a']];
  boats.forEach(([h, s], i) => t.add(new PathMover({ path: [[cx + 1.5 + i * 0.25, cy + 0.6 + i * 0.5], [cx + 1.51 + i * 0.25, cy + 0.6 + i * 0.5]], z: LOW + 0.005, mode: 'idle', kind: 'boat', offset: r(), obj: makeFishingBoat(ctx.toon, { hull: h, stripe: s }) })));
  t.add(new PathMover({ path: [[cx - 2.7, cy + 0.3], [cx - 2.7, cy - 0.5]], z: LOW + 0.005, mode: 'pingpong', kind: 'boat', speed: 0.12, offset: 0.65, obj: makeFishingBoat(ctx.toon, { hull: '#7b5ea7', stripe: '#f6f1e6' }) }));
  A.birds(t, { cx: lx + 0.5, cy: ly + 0.2, z, n: 6, kind: 'gull', R: 1.1 });
  return t;
}

// ---- lighthouse on a rocky islet -----------------------------------------------------------
function lighthouseIslet(ctx, cx, cy) {
  const RX = 1.8, RY = 1.5;
  const t = new Tile(ctx, { island: { cx, cy, rx: RX, ry: RY }, h: H }), B = t.B, z = H, r = ctx.r;
  seaDisc(t, cx, cy, RX, RY);
  B.island(cx, cy, 0.85, 0.75, H, '#b9b3aa', '#9a948c');
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; B.ico(cx + Math.cos(a) * 0.85, cy + Math.sin(a) * 0.72, LOW + 0.05, 0.16 + r() * 0.1, i % 2 ? '#a8a195' : '#c4bdb1'); }
  B.island(cx, cy, 0.5, 0.5, 0.12, '#e3d8c4', '#cfc8bb', z);
  P.lighthouse(B, cx, cy, z + 0.12);
  t.crowd.stand(cx + 0.55, cy + 0.2, 0, 1, z, 'wave', { role: 'worker' });
  t.add(new PathMover({ path: ellipse(cx, cy, RX - 0.3, RY - 0.25, 28), z: LOW + 0.005, mode: 'loop', kind: 'boat', speed: 0.3, offset: 0.2, obj: makeBoat(ctx.toon, { color: '#d9534f' }) }));
  A.birds(t, { cx, cy, z: z + 1.0, n: 5, kind: 'gull', R: 0.9 });
  return t;
}

// ---- Elephanta: a cave temple in a wooded island ------------------------------------------------
function elephanta(ctx, cx, cy) {
  const RX = 3.6, RY = 3.1;
  const t = new Tile(ctx, { island: { cx, cy, rx: RX, ry: RY }, h: H }), B = t.B, z = H, r = ctx.r;
  seaDisc(t, cx, cy, RX, RY);
  const lx = cx - 0.2, ly = cy - 0.3;
  B.island(lx, ly, 2.7, 2.3, H, '#c7b28a', C.earth);
  // The hill behind, thick with trees.
  B.island(lx - 0.4, ly - 0.6, 1.9, 1.5, 0.5, '#9fbf7a', '#a68f6a', z);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; P.tree(B, lx - 0.4 + Math.cos(a) * 1.3, ly - 0.6 + Math.sin(a) * 1.0, z + 0.5, 0.9 + r() * 0.3, i % 3 ? '#5e9a4a' : '#7fae5c'); }
  P.banyan(B, lx - 0.4, ly - 0.7, z + 0.5, 1.0);
  // The cave front: a basalt face with a dark hall behind four carved pillars.
  const fx = lx - 0.9, fy = ly + 0.45, fw = 1.9;
  B.box(fx, fy - 0.7, z, fw, 0.75, 0.95, '#a89a86');
  B.box(fx - 0.05, fy - 0.72, z + 0.95, fw + 0.1, 0.8, 0.08, '#9a8c78');
  B.box(fx + 0.2, fy + 0.04, z, fw - 0.4, 0.02, 0.6, '#2f2a30');
  for (let i = 0; i < 4; i++) {
    const px = fx + 0.32 + i * 0.42;
    B.cyl(px, fy + 0.12, z, 0.07, 0.6, '#c9b99f', 10);
    B.box(px - 0.1, fy + 0.02, z + 0.56, 0.2, 0.2, 0.08, '#c9b99f');
    B.box(px - 0.09, fy + 0.03, z, 0.18, 0.18, 0.08, '#c9b99f');
  }
  B.box(fx + 0.1, fy + 0.02, z + 0.64, fw - 0.2, 0.14, 0.07, '#b8a88e');
  // Steps down to the jetty, the ferry tied up, a few visitors.
  for (let i = 0; i < 5; i++) B.box(lx + 0.9, ly + 0.5 + i * 0.25, z - i * 0.035, 0.6, 0.25, 0.03 + 0.035, '#d8cbb3');
  P.pier(B, lx + 0.95, ly + 1.75, LOW, 0.5, 1.3, H - LOW);
  t.add(new PathMover({ path: [[lx + 1.75, ly + 2.6], [lx + 1.76, ly + 2.6]], z: LOW + 0.005, mode: 'idle', kind: 'boat', offset: r(), obj: makeBoat(ctx.toon, { color: '#3f7fae' }) }));
  t.add(new PathMover({ path: [[lx + 0.6, ly + 2.45], [lx + 0.61, ly + 2.45]], z: LOW + 0.005, mode: 'idle', kind: 'boat', offset: r(), obj: makeBoat(ctx.toon, { color: '#e8c33a' }) }));
  const path = [[lx + 1.2, ly + 1.6], [lx + 1.2, ly + 0.7], [fx + 1.0, fy + 0.45]];
  for (let i = 0; i < 6; i++) t.crowd.walk(i % 2 ? path : [...path].reverse(), z, { speed: 0.22 + r() * 0.1, role: i % 3 ? 'walker' : 'family' });
  t.crowd.cluster(fx + 0.6, fy + 0.6, 3, z, 0.2, 'chatter');
  M.shrine(B, lx + 1.9, ly - 0.2, z);
  A.birds(t, { cx: lx, cy: ly, z: z + 1.2, n: 6, kind: 'gull', R: 1.5 });
  return t;
}

// ---- the container port ------------------------------------------------------------------------
function port(ctx, x, y) {
  const W = 5.6, D = 6.4, QW = 3.4;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H, r = ctx.r;
  B.slab(x + QW, y, W - QW, D, LOW, SEA_TOP, SEA_SIDE);
  t.W.flat(rect(x + QW, y, W - QW, D), LOW + 0.005, '#000');
  B.slab(x, y, QW, D, H, '#cfc8bb', '#b9b3aa', 0, KIND.paving);
  B.box(x + QW - 0.08, y, z, 0.08, D, 0.04, '#e8c33a');                      // quay edge
  for (let v = y + 0.4; v < y + D; v += 0.9) B.cyl(x + QW - 0.2, v, z, 0.05, 0.08, '#3a3436', 8);  // bollards
  // Container stacks in rows.
  const COLS = ['#d9534f', '#3f7fae', '#5e9a4a', '#e8a25a', '#8a8f99', '#c8372d', '#2f6fb3', '#e8c33a'];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    const bx = x + 0.25 + col * 0.82, by = y + 0.4 + row * 1.5;
    const n = 1 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      for (const dy of [0, 0.36]) {
        const c = COLS[Math.floor(r() * COLS.length)];
        B.box(bx, by + dy, z + k * 0.3, 0.72, 0.33, 0.3, c);
      }
    }
  }
  // Two gantry cranes straddling the quay edge, booms out over the water.
  for (const [cy, col] of [[y + 1.4, '#d9534f'], [y + 4.4, '#3f7fae']]) {
    const gx = x + QW - 0.9;
    for (const dx of [0, 0.75]) for (const dy of [0, 0.6]) B.box(gx + dx, cy + dy, z, 0.08, 0.08, 1.9, col);
    for (const dy of [0, 0.6]) B.box(gx, cy + dy, z + 1.0, 0.83, 0.08, 0.06, col);
    B.box(gx - 0.5, cy - 0.02, z + 1.9, 3.2, 0.72, 0.1, col);
    B.box(gx - 0.5, cy + 0.15, z + 2.0, 0.6, 0.4, 0.22, '#f6f1e6');          // machinery house
    B.box(gx + 1.6, cy + 0.2, z + 1.66, 0.22, 0.3, 0.22, '#f6f1e6');         // cab
    B.withKind(glassKind(0.3), () => B.box(gx + 1.82, cy + 0.24, z + 1.72, 0.01, 0.22, 0.1, GLASS));
    B.cyl(gx + 2.3, cy + 0.36, z + 0.9, 0.008, 1.0, '#3a3436', 4);           // cable
    B.box(gx + 2.12, cy + 0.2, z + 0.75, 0.36, 0.32, 0.15, '#3a3436');       // spreader
    B.withKind(KIND.lamp, () => B.box(gx + 2.5, cy + 0.32, z + 1.98, 0.1, 0.08, 0.05, '#ffb52e'));
  }
  // A container ship alongside, and trucks shuttling boxes along the quay.
  t.add(new PathMover({ path: [[x + 4.6, y + 3.2], [x + 4.6, y + 3.21]], z: LOW + 0.005, mode: 'idle', kind: 'boat', offset: 0.3, obj: makeShip(ctx.toon, { hull: '#2f4f6f' }) }));
  // One truck shuttles along the quay between the crane legs; another waits, parked, at the far end.
  t.add(new PathMover({ path: [[x + QW - 0.5, y + 0.6], [x + QW - 0.5, y + D - 2.0]], z: z + 0.005, mode: 'pingpong', kind: 'car', speed: 0.6, offset: 0.2, obj: makeCar(ctx.toon, { type: 'van', color: '#f2efe6' }) }));
  t.add(new PathMover({ path: [[x + QW - 0.5, y + D - 0.66], [x + QW - 0.5, y + D - 0.65]], z: z + 0.005, mode: 'idle', kind: 'car', offset: 0, obj: makeCar(ctx.toon, { type: 'van', color: '#e8c33a' }) }));
  for (let i = 0; i < 3; i++) t.crowd.walk([[x + 2.75, y + 0.5 + i * 2], [x + 2.75, y + 1.6 + i * 2]], z, { role: 'worker' });
  for (const v of [y + 0.2, y + D - 0.3]) P.floodlight(B, x + 0.1, v, z, 2.0);
  A.birds(t, { cx: x + 4.4, cy: y + 1.5, z, n: 5, kind: 'gull', R: 1.0 });
  return t;
}

// ---- the racecourse ---------------------------------------------------------------------------
function racecourse(ctx, x, y) {
  const W = 7.4, D = 5.0;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H, r = ctx.r;
  B.slab(x, y, W, D, H, '#9fca7a', C.earth, 0, KIND.grass);
  const cx = x + W / 2, cy = y + D / 2 + 0.35, RX = 3.0, RY = 1.75;
  const outer = ellipse(cx, cy, RX, RY, 64), inner = ellipse(cx, cy, RX - 0.6, RY - 0.6, 64);
  B.flat(outer, z + 0.004, '#c9a476', [inner]);
  // White rails round both edges of the track.
  for (const [rx, ry] of [[RX + 0.02, RY + 0.02], [RX - 0.62, RY - 0.62]]) {
    const ring = ellipse(cx, cy, rx, ry, 48);
    for (const [px, py] of ring) B.cyl(px, py, z, 0.015, 0.16, '#f6f2ea', 4);
    B.prism(ribbon([...ring, ring[0]], 0.03), z + 0.14, 0.025, '#f6f2ea', '#f6f2ea');
  }
  // Grandstand along the back with a long canopy, and the crowd.
  const gx = x + 1.6, gy = y + 0.05, gw = 4.2;
  for (let k = 0; k < 3; k++) B.box(gx, gy + k * 0.22, z, gw, 0.22, 0.46 - k * 0.15, '#e9e2cf');
  B.box(gx - 0.08, gy, z, 0.08, 0.66, 0.5, '#d9d2c4'); B.box(gx + gw, gy, z, 0.08, 0.66, 0.5, '#d9d2c4');
  for (const dx of [0.05, gw / 2, gw - 0.05]) B.cyl(gx + dx, gy + 0.06, z + 0.46, 0.035, 0.6, '#f6f1e6', 8);
  B.withKind(KIND.roof, () => B.box(gx - 0.1, gy - 0.1, z + 1.06, gw + 0.2, 0.42, 0.05, '#2f6fb3'));
  for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) {
    if (r() < 0.25) continue;
    t.crowd.sit(gx + 0.25 + i * 0.52 + (r() - 0.5) * 0.08, gy + 0.11 + k * 0.22, 0, 1, z + 0.46 - k * 0.15, 'cheer', { role: k === 2 ? 'chatter' : 'fan' });
  }
  // Infield: the winning post, a tote board, palms.
  B.cyl(cx + 1.2, cy + RY - 0.3, z, 0.03, 0.5, '#f6f2ea', 6); B.cyl(cx + 1.2, cy + RY - 0.3, z + 0.5, 0.08, 0.03, '#d9534f', 10);
  B.box(cx - 0.8, cy - 0.2, z, 1.0, 0.1, 0.5, '#2b2527'); B.box(cx - 0.75, cy - 0.1, z + 0.08, 0.9, 0.01, 0.36, '#e8c33a');
  for (const [px, py] of [[cx - 1.6, cy + 0.2], [cx + 1.6, cy - 0.1], [cx, cy + 0.6]]) P.palm(B, px, py, z, 0.9);
  // The horses go round in the afternoon; the stable lads walk them at dawn.
  const SILKS = [['#d9534f', '#f6f1e6'], ['#2f6fb3', '#e8c33a'], ['#7b5ea7', '#e88fb4']];
  // Each horse keeps its own rail, well apart from its neighbours.
  const horses = SILKS.map(([silk, cap], i) => t.add(new PathMover({ path: ellipse(cx, cy, RX - 0.08 - i * 0.22, RY - 0.08 - i * 0.22, 64).reverse(), z: z + 0.006, mode: 'loop', kind: 'dog', speed: 1.25 + i * 0.04, offset: 0.02 + i * 0.012, obj: makeHorse(ctx.toon, { coat: ['#8a5a3a', '#5a3a2a', '#b07d55', '#3a2a22', '#9a6a48'][i], silk, cap }) })));
  t.onUpdate(() => {
    const on = Math.max(0, Math.min(1, view.when[1] + view.when[2] * 0.6 + view.when[0] * 0.4));
    for (const h of horses) { h.speed = 0.35 + 0.95 * on + 0.03 * horses.indexOf(h); h.obj.visible = view.when[3] < 0.5; }
  });
  return t;
}

// ---- Bandra, where the Sea Link lands ---------------------------------------------------------
// The toll plaza at the bridge's end, Mount Mary's white church on its hill,
// the ruined sea fort on the rocks, and the Bandstand promenade.
function bandra(ctx, x, y) {
  const W = 7.2, D = 5.4;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H, r = ctx.r;
  B.slab(x, y, W, D, H, '#e6dfcf', C.earth, 0, KIND.paving);
  B.flat(rect(x + 0.6, y + 0.4, 3.0, 1.6), z + 0.004, '#a9cf86', [], KIND.grass);
  // The road off the Sea Link, its toll plaza.
  const ry = 35.3;
  B.flat(rect(x, ry - 0.75, W, 1.5), z + 0.004, '#66635f');
  for (let u = x + 0.2; u < x + W; u += 0.6) B.flat(rect(u, ry - 0.015, 0.3, 0.03), z + 0.008, '#f6f2ea');
  for (let i = 0; i < 4; i++) B.box(x + 3.0, ry - 0.7 + i * 0.47, z, 0.4, 0.16, 0.38, '#f2efe6');
  B.box(x + 2.9, ry - 0.8, z + 0.38, 0.6, 1.6, 0.06, '#2f6fb3');
  // Mount Mary: a white church with twin spires on the hill behind.
  const cx = x + 1.2, cy = y + 0.5;
  B.box(cx, cy, z, 1.6, 1.0, 0.75, '#f6f3ee');
  B.gable(cx, cy, z + 0.75, 1.6, 1.0, 0.35, '#c86a4c', '#f6f3ee', 'x');
  B.window('y', cx + 0.8, cy + 1.0, z + 0.4, 0.22, 0.36, { arch: true, trim: '#e6e1d6', glass: '#7a9cc8' });
  for (const dx of [0.15, 1.45]) { B.box(cx + dx - 0.15, cy + 0.85, z, 0.3, 0.3, 1.2, '#f6f3ee'); B.cone(cx + dx, cy + 1.0, z + 1.2, 0.17, 0.5, '#f6f3ee', 4); B.cyl(cx + dx, cy + 1.0, z + 1.68, 0.01, 0.12, '#3a3436', 4); }
  P.palm(B, cx + 2.1, cy + 0.6, z, 0.95);
  // Bandstand: the promenade along the sea, the fort ruin on the rocks.
  B.box(x, y + D - 0.1, z, W, 0.1, 0.14, '#d9d2c4');
  for (let u = x + 0.4; u < x + W; u += 0.8) P.lamp(B, u, y + D - 0.25, z);
  const fx = x + 5.7, fy = y + 1.4;
  B.island(fx, fy, 0.9, 0.7, 0.15, '#9a948c', '#86817a', z, KIND.paving);
  for (const [dx, dy, w, d, h] of [[-0.6, -0.4, 1.0, 0.18, 0.4], [-0.6, -0.4, 0.18, 0.8, 0.32], [0.2, -0.4, 0.18, 0.5, 0.5]]) B.box(fx + dx, fy + dy, z + 0.15, w, d, h, '#b8a88a');
  B.cyl(fx + 0.3, fy + 0.25, z + 0.15, 0.2, 0.55, '#b8a88a', 10);
  for (let i = 0; i < 6; i++) t.crowd.walk(i % 2 ? [[x + 0.3, y + D - 0.45], [x + W - 0.3, y + D - 0.45]] : [[x + W - 0.3, y + D - 0.6], [x + 0.3, y + D - 0.6]], z, { role: i % 3 ? 'dusk' : 'jogger', speed: i % 3 ? 0.3 : 0.8 });
  for (let i = 0; i < 4; i++) t.crowd.sit(x + 1.0 + i * 1.4, y + D - 0.08, 0, 1, z + 0.14, 'sit', { role: 'dusk' });
  A.birds(t, { cx: fx, cy: fy, z: z + 0.4, n: 6, kind: 'gull', R: 0.8 });
  void r;
  return t;
}
