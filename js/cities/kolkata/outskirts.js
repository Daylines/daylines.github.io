// Kolkata's outskirts: floating pieces round the city.
//
//   front-left:  Howrah Station on the far bank, where the bridge lands
//   left:        Dakshineswar: the nine-spired temple on its ghat upriver
//   top-right:   the great banyan in the botanical garden
//   right:       the Sundarbans: a mangrove island, a creek, a tiger

import * as THREE from 'three';
import { rect, ellipse, KIND } from '../../engine/build.js';
import * as P from '../../engine/props.js';
import * as D from '../../engine/districts.js';
import * as A from '../../engine/activities.js';
import { PathMover, makeCoach, makeNouka, makeTiger, makeCar, makeHandRickshaw } from '../../engine/movers.js';
import { Tile } from '../../engine/tiles.js';
import * as KO from './assets.js';

const H = 0.4, LOW = 0.22;

export function outskirts(ctx) {
  return [
    sundarbans(ctx, 50.0, 18.0),
    dakshineswar(ctx, -10.2, 20.0),
    howrah(ctx, 3.0, 49.4),
    setuLanding(ctx, 29.7, 49.2),
    banyanGarden(ctx, 34.0, 49.6),
  ];
}

// ---- Howrah Station ----------------------------------------------------------------------------
function howrah(ctx, x, y) {
  const W = 14.0, D = 6.0;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H, r = ctx.r;
  B.slab(x, y, W, D, H, '#e3dccd', '#c9bfae', 0, KIND.paving);
  // The bridge's landing ramp continues into the forecourt.
  B.flat(rect(x + 5.0, y, 3.0, 2.0), z + 0.005, '#66635f');
  KO.howrahStation(B, x + 5.2, y + 2.4, z, 7.6, 2.2);
  // Local trains waiting under the shed.
  for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) {
    const m = makeCoach(ctx.toon, { lead: k === 0, band: '#e8c33a', body: '#8a3a3a' });
    t.add(new PathMover({ path: [[x + 6.2 + k * 1.0, y + 0.85 + i * 1.0], [x + 6.21 + k * 1.0, y + 0.85 + i * 1.0]], z, mode: 'idle', kind: 'parked', offset: 0, obj: m }));
  }
  // The forecourt: taxis lined up, hand rickshaws, porters, the crowd.
  for (let i = 0; i < 6; i++) t.add(new PathMover({ path: [[x + 0.6 + i * 0.55, y + 5.3], [x + 0.6 + i * 0.55, y + 5.31]], z, mode: 'idle', kind: 'parked', offset: 0, obj: makeCar(ctx.toon, { type: 'ambassador', color: KO.TAXI }) }));
  for (let i = 0; i < 2; i++) t.add(new PathMover({ path: [[x + 1.0 + i * 1.2, y + 3.6], [x + 1.01 + i * 1.2, y + 3.6]], z, mode: 'idle', kind: 'parked', offset: 0, obj: makeHandRickshaw(ctx.toon, { rider: false }) }));
  for (let i = 0; i < 18; i++) {
    const a = [x + 5.4 + r() * 7.0, y + 4.85], b = [x + 0.4 + r() * 4.2, y + 2.2 + r() * 3.4];
    t.crowd.walk(i % 2 ? [a, b] : [b, a], z, { role: i % 4 ? 'commuter' : 'worker', speed: 0.38 + r() * 0.12 });
  }
  for (let i = 0; i < 6; i++) t.crowd.stand(x + 5.8 + i * 1.1, y + 5.4, 0, -1, z, 'stand', { role: 'commuter' });
  for (const px of [x + 0.4, x + W - 0.4]) P.lamp(B, px, y + 5.7, z);
  A.chaiStall(t, x + 13.2, y + 5.3, z, 3);
  A.birds(t, { cx: x + 3.0, cy: y + 4.2, z, n: 10, kind: 'pigeon', R: 0.8 });
  return t;
}

// ---- Dakshineswar ---------------------------------------------------------------------------------
function dakshineswar(ctx, cx, cy) {
  const RX = 4.6, RY = 3.6;
  const t = new Tile(ctx, { island: { cx, cy, rx: RX, ry: RY }, h: H }), B = t.B, z = H, r = ctx.r;
  B.island(cx, cy, RX, RY, LOW, '#7a9aa0', '#6a8a90');
  t.W.flat(ellipse(cx, cy, RX, RY, 56), LOW + 0.005, '#000');
  // The temple courtyard on the bank.
  const x = cx - 3.1, y = cy - 2.9, W = 5.4, D = 4.0;
  B.slab(x, y, W, D, H, '#e8dcc6', '#cfc0a8', 0, KIND.paving);
  KO.navaratna(B, x + 1.6, y + 0.4, z);
  // The row of small Shiva temples along the river side, each with a curved roof.
  for (let i = 0; i < 6; i++) {
    const sx = x + 0.3 + i * 0.85, sy = y + D - 0.6;
    B.box(sx, sy, z, 0.6, 0.5, 0.35, '#f2e6d0');
    B.push(B.at(new THREE.SphereGeometry(0.36, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 0.85), sx + 0.3, sy + 0.25, z + 0.35), '#c8574a');
    B.window('y', sx + 0.3, sy + 0.5, z + 0.15, 0.12, 0.2, { arch: true, trim: '#c8574a', glass: '#5a3a36', mullions: false, sill: false });
  }
  // Ghat steps down to the water, bathers and boats.
  for (let i = 0; i < 4; i++) B.box(x + 4.1, y + D + i * 0.14, 0, 1.2, 0.14, H - (i + 1) * 0.045, i % 2 ? '#d8cfbf' : '#cfc5b3');
  for (let i = 0; i < 3; i++) t.crowd.sit(x + 4.3 + i * 0.35, y + D + 0.2, 0, 1, H - 0.09, 'sit', { role: 'devotee' });
  const q = [[x + 0.5, y + D - 0.9], [x + 2.4, y + 2.9]];
  for (let i = 0; i < 10; i++) t.crowd.walk(i % 2 ? q : [...q].reverse(), z, { role: 'devotee', speed: 0.2, offset: i / 10 });
  for (const [px, py] of [[x + 0.4, y + 0.4], [x + W - 0.4, y + 0.5]]) P.palm(B, px, py, z, 1.0);
  t.add(new PathMover({ path: [[cx - RX + 0.7, cy + RY - 0.9], [cx + RX - 1.2, cy + RY - 0.7]], z: LOW + 0.005, mode: 'pingpong', kind: 'boat', speed: 0.12, offset: 0.3, obj: makeNouka(ctx.toon, { hood: '#c9a46a' }) }));
  A.birds(t, { cx, cy, z: z + 1.0, n: 8, kind: 'pigeon', R: 1.6 });
  void r;
  return t;
}

// ---- the great banyan -------------------------------------------------------------------------------
// One tree that is a whole forest: a huge spreading canopy held up by dozens
// of aerial-root trunks, with a lake and picnickers.
function banyanGarden(ctx, x, y) {
  const W = 6.0, D = 4.8;
  const t = new Tile(ctx, { x, y, w: W, d: D, h: H }), B = t.B, z = H, r = ctx.r;
  B.slab(x, y, W, D, H, '#a9cf86', '#c0a77e', 0, KIND.grass);
  const cx = x + 2.6, cy = y + 2.2;
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 1.6;
    B.cyl(cx + Math.cos(a) * d * 1.2, cy + Math.sin(a) * d, z, 0.04 + r() * 0.05, 1.0 + r() * 0.15, '#8a6a4a', 6);
  }
  B.cyl(cx, cy, z, 0.22, 1.1, '#7a5a3a', 10);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + r() * 0.3, d = 0.6 + r() * 1.4;
    B.ico(cx + Math.cos(a) * d * 1.25, cy + Math.sin(a) * d, z + 1.1 + r() * 0.25, 0.55 + r() * 0.25, i % 3 ? '#5e8f45' : '#6f9e50', 0.6);
  }
  B.ico(cx, cy, z + 1.35, 0.9, '#6f9e50', 0.6);
  // The lake and picnickers on the lawn.
  B.box(x + 4.4, y + 3.0, z, 1.4, 1.5, 0.05, '#d8cfbf'); t.W.flat(rect(x + 4.48, y + 3.08, 1.24, 1.34), z + 0.052, '#000');
  for (let i = 0; i < 6; i++) t.crowd.sit(x + 0.6 + (i % 3) * 0.45, y + 4.2 - Math.floor(i / 3) * 0.35, 1, -0.4, z + 0.03, 'sit', { role: 'family' });
  for (let i = 0; i < 4; i++) t.crowd.walk([[x + 0.3, y + 0.3], [x + W - 0.3, y + 0.3]], z, { role: 'walker' });
  A.birds(t, { cx, cy, z: z + 1.6, n: 10, kind: 'pigeon', R: 1.5 });
  return t;
}

// ---- the Sundarbans ---------------------------------------------------------------------------------
// A mangrove island cut by a tidal creek: stilt roots, a watchtower, a boat
// of visitors, deer at the water's edge and a tiger padding along.
function sundarbans(ctx, cx, cy) {
  const RX = 4.0, RY = 3.4;
  const t = new Tile(ctx, { island: { cx, cy, rx: RX, ry: RY }, h: H }), B = t.B, z = H, r = ctx.r;
  B.island(cx, cy, RX, RY, LOW, '#7f9e94', '#6a8a80');
  t.W.flat(ellipse(cx, cy, RX, RY, 56), LOW + 0.005, '#000');
  // Two banks of mud and mangrove either side of the creek.
  const banks = [[cx - 1.8, cy - 1.3, 1.8, 1.5], [cx + 1.8, cy + 1.3, 1.7, 1.4]];
  for (const [bx, by, rx, ry] of banks) {
    B.island(bx, by, rx, ry, H, '#8a9a5a', '#8a7a5a', 0, KIND.grass);
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.8;
      const tx = bx + Math.cos(a) * d * rx, ty = by + Math.sin(a) * d * ry;
      for (let k = 0; k < 4; k++) { const ra = (k / 4) * 6.283; B.cyl(tx + Math.cos(ra) * 0.09, ty + Math.sin(ra) * 0.09, z - 0.1, 0.012, 0.22, '#6a5a40', 4); }
      P.tree(B, tx, ty, z + 0.08, 0.75 + r() * 0.25, i % 2 ? '#4f7f45' : '#5e8f4a');
    }
  }
  // A forest-department watchtower on the near bank.
  const wx = cx + 2.2, wy = cy + 1.6;
  for (const [dx, dy] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) B.cyl(wx + dx, wy + dy, z, 0.025, 1.3, '#8a6a45', 5);
  B.box(wx - 0.28, wy - 0.28, z + 1.3, 0.56, 0.56, 0.05, '#8a6a45');
  B.gable(wx - 0.3, wy - 0.3, z + 1.55, 0.6, 0.6, 0.2, '#5e8f45', '#8a6a45', 'x');
  for (let i = 0; i < 2; i++) t.crowd.stand(wx - 0.1 + i * 0.2, wy + 0.1, 0, 1, z + 1.35, 'wave', { role: 'walker', free: true });
  // The tiger, padding along the far bank; spotted deer by the water.
  t.add(new PathMover({ path: [[cx - 2.6, cy - 0.7], [cx - 0.6, cy - 1.5]], z, mode: 'pingpong', kind: 'dog', speed: 0.1, offset: 0.2, obj: makeTiger(ctx.toon) }));
  // The creek: a boat of visitors drifting through.
  t.add(new PathMover({ path: [[cx - RX + 0.6, cy + 1.6], [cx + 0.2, cy + 0.0], [cx + RX - 0.8, cy - 1.4]], z: LOW + 0.005, mode: 'pingpong', kind: 'boat', speed: 0.12, offset: 0.6, obj: makeNouka(ctx.toon, { hood: '#3f7fae' }) }));
  A.birds(t, { cx, cy, z: z + 1.0, n: 9, kind: 'gull', R: 2.0 });
  return t;
}

// ---- Eden Gardens: the old cricket ground ---------------------------------------------------------
function edenGardens(ctx, x, y) {
  const t = new Tile(ctx, { x, y, w: 8, d: 8, h: H });
  D.stadium(t, {});
  return t;
}

// ---- where the Vidyasagar Setu lands on the far bank -----------------------------------------------
function setuLanding(ctx, x, y) {
  const W = 3.6, D2 = 2.2;
  const t = new Tile(ctx, { x, y, w: W, d: D2, h: H }), B = t.B, z = H;
  B.slab(x, y, W, D2, H, '#a9cf86', '#c0a77e', 0, KIND.grass);
  B.flat(rect(x + 0.4, y, 2.8, D2), z + 0.005, '#66635f');
  for (let i = 0; i < 3; i++) B.box(x + 0.55 + i * 0.95, y + 1.3, z, 0.5, 0.4, 0.35, '#e8dcc0');      // toll booths
  B.box(x + 0.4, y + 1.25, z + 0.35, 2.8, 0.5, 0.06, '#c8372d');
  P.tree(B, x + 0.2, y + 1.8, z, 0.9, '#6f9e50'); P.tree(B, x + W - 0.15, y + 1.8, z, 0.9, '#6f9e50');
  return t;
}
