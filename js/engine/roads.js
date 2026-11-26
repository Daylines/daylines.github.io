// The road grid between district tiles: pavements, lanes, crossings, lamps,
// signalised junctions, traffic and pedestrians. Each city configures its
// own transit (trams or double-decker buses) and vehicle mix, and its grid:
// o.xBands are where the roads running along y sit (their x), o.yBands where
// the roads running along x sit (their y). Both default to a 3x3 grid.

import { rect, KIND, IRON, solid } from './build.js';
import * as P from './props.js';
import * as THREE from 'three';
import { PathMover, makeCar, makeTram, makeBus, CAR_HALF } from './movers.js';
import { Traffic } from './traffic.js';
import { view } from './world.js';

export function buildRoads(t, ctx, o) {
  const { S, G, span0: A, span1: Z } = o;
  const ZX = o.spanX1 ?? Z, ZY = o.spanY1 ?? Z;          // far ends of the x-roads and y-roads
  const B = t.B, r = ctx.r;
  // Roads are dark asphalt (as Indian city roads are); rails a lighter steel so they read on it.
  const PAVE = o.pave ?? '#e2ddd3', ROAD = o.road ?? '#66635f', DASH = o.dash ?? '#e8c04a', RAIL = '#b9b4ab', ZEBRA = '#f6f2ea';
  const xBands = o.xBands ?? [S, 2 * S + G], yBands = o.yBands ?? [S, 2 * S + G];
  for (const b of yBands) { B.flat(rect(A, b, ZX - A, G), 0.004, PAVE, [], KIND.paving); B.flat(rect(A, b + 0.45, ZX - A, G - 0.9), 0.006, ROAD); }
  for (const b of xBands) { B.flat(rect(b, A, G, ZY - A), 0.005, PAVE, [], KIND.paving); B.flat(rect(b + 0.45, A, G - 0.9, ZY - A), 0.007, ROAD); }
  const inX = v => xBands.some(b => v > b - 0.1 && v < b + G + 0.1), inY = v => yBands.some(b => v > b - 0.1 && v < b + G + 0.1);
  // Centre dashes (x-roads carry tram rails instead when there are trams).
  for (const b of yBands) {
    const c = b + G / 2;
    if (o.transit === 'tram') for (const off of [-0.16, 0.13]) B.flat(rect(A, c + off, ZX - A, 0.035), 0.011, RAIL);
    else for (let s = A + 0.2; s < ZX - 0.4; s += 0.65) if (!inX(s) && !inX(s + 0.35)) B.flat(rect(s, c - 0.03, 0.35, 0.06), 0.012, DASH);
  }
  for (const b of xBands) {
    const c = b + G / 2;
    for (let s = A + 0.2; s < ZY - 0.4; s += 0.65) if (!inY(s) && !inY(s + 0.35)) B.flat(rect(c - 0.03, s, 0.06, 0.35), 0.013, DASH);
  }
  // Zebra crossings on all four sides of every junction.
  for (const bx of xBands) for (const by of yBands) for (let i = 0; i < 8; i++) {
    const u = bx + 0.5 + i * 0.26, v = by + 0.5 + i * 0.26;
    B.flat(rect(u, by - 0.42, 0.14, 0.36), 0.014, ZEBRA);
    B.flat(rect(u, by + G + 0.06, 0.14, 0.36), 0.014, ZEBRA);
    B.flat(rect(bx - 0.42, v, 0.36, 0.14), 0.015, ZEBRA);
    B.flat(rect(bx + G + 0.06, v, 0.36, 0.14), 0.015, ZEBRA);
  }
  // Street-name plates on the far signal pole of each junction (seen across it), in the city's
  // language (o.streetNames = { x: [one per x band], y: [one per y band] }).
  if (o.streetNames) xBands.forEach((bx, i) => yBands.forEach((by, j) => {
    const nx = o.streetNames.x?.[i], ny = o.streetNames.y?.[j];
    if (!nx && !ny) return;
    const px = bx + 0.65, py = by + 0.65, pw = n => Math.min(0.95, Math.max(0.55, 0.22 + [...n].length * 0.042));
    B.cyl(px, py, 0.62, 0.012, 0.64, IRON, 5);
    if (ny) B.text('y', px, py + 0.016, 0.93, pw(ny), 0.13, ny, { bg: '#2f5f9f', color: '#fbf7ee' });
    if (nx) B.text('x', py, px + 0.016, 1.11, pw(nx), 0.13, nx, { bg: '#2f5f9f', color: '#fbf7ee' });
  }));
  for (const b of yBands) for (let s = A + 0.6; s < ZX; s += 2.2) if (!inX(s)) P.lamp(B, s, b + 0.1, 0.004);
  for (const b of xBands) for (let s = A + 0.6; s < ZY; s += 2.2) if (!inY(s)) P.lamp(B, b + 0.1, s, 0.004);
  // Bridges: an avenue (o.bridges[].band, an x band) runs on past the city's
  // edge, up a ramp onto a bridge deck at deckZ and across to y = to.
  const bridgeAt = x => (o.bridges ?? []).find(br => br.band === x);
  for (const br of o.bridges ?? []) {
    const x0 = br.band + 0.45, x1 = br.band + G - 0.45, [y0, y1] = br.ramp, h = br.deckZ;
    const wedge = (a, b, top) => solid([
      [[a, y0, 0], [b, y0, 0], [b, y1, 0], [a, y1, 0]], [[a, y0, 0.006], [b, y0, 0.006], [b, y1, top], [a, y1, top]],
      [[b, y1, 0], [a, y1, 0], [a, y1, top], [b, y1, top]], [[b, y0, 0], [b, y1, 0], [b, y1, top]], [[a, y0, 0], [a, y1, 0], [a, y1, top]],
    ]);
    B.push(wedge(x0, x1, h + 0.004), ROAD);
    for (const [a, b] of [[x0 - 0.08, x0], [x1, x1 + 0.08]]) B.push(wedge(a, b, h + 0.12), '#d8d2c6');
    for (let s2 = y0 + 0.4; s2 < y1 - 0.2; s2 += 0.65) { const zz = 0.006 + ((s2 - y0) / (y1 - y0)) * (h - 0.002); B.push(B.at(new THREE.BoxGeometry(0.06, 0.004, 0.35).rotateX(-Math.atan2(h, y1 - y0)), br.band + G / 2, s2 + 0.17, zz + 0.012), DASH); }
  }
  // Overhead tram wires: poles on both pavements, a span wire across, and
  // the contact wire running over the rails.
  if (o.transit === 'tram') for (const b of yBands) {
    const c = b + G / 2, WZ = 1.05;
    for (let s = A + 0.5; s < ZX; s += 1.6) {
      if (inX(s)) continue;
      for (const py of [b + 0.25, b + G - 0.25]) B.cyl(s, py, 0, 0.022, WZ + 0.12, IRON, 6);
      t.N.box(s - 0.006, b + 0.25, WZ, 0.012, G - 0.5, 0.012, '#3a3436');
    }
    t.N.box(A, c - 0.01, WZ - 0.04, ZX - A, 0.012, 0.012, '#3a3436');
  }

  const traffic = new Traffic(t, xBands.flatMap(bx => yBands.map(by => ({ x: bx + 0.45, y: by + 0.45, size: G - 0.9 }))));
  const TYPES = o.types ?? ['taxi', 'taxi', 'rickshaw', 'rickshaw', 'sedan', 'hatch', 'van'];
  const PAINT = o.paint ?? ['#d9534f', '#f2efe6', '#5f9c95', '#3f7fae', '#e8c33a', '#b7a7dc', '#e88fb4', '#9cc2e3'];
  let k = 0;
  const fill = (L, start, end, n = 3) => {
    const lane = traffic.lane(L.axis, L.dir, start, end, L.axis === 'x' ? L.path[0][1] : L.path[0][0]);
    const added = [];
    for (let i = 0; i < n; i++) {
      if (o.transit === 'bus' && L.axis === 'x' && i === 0) {
        traffic.add(lane, t.add(new PathMover({ path: L.path, z: 0.008, mode: 'wrap', kind: 'car', speed: 0.75, offset: r(), obj: makeBus(ctx.toon, { ...(o.bus ?? {}), dest: o.busDest ? o.busDest[Math.floor(r() * o.busDest.length)] : null }) })), CAR_HALF.bus);
        continue;
      }
      const type = TYPES[Math.floor(r() * TYPES.length)], color = PAINT[k++ % PAINT.length];
      // A city can add its own vehicles (o.vehicles[type] = { make, half, speed }).
      const custom = o.vehicles?.[type];
      const speed = custom?.speed ?? ((type === 'rickshaw' ? 0.85 : 1.0) + r() * 0.45);
      const obj = custom ? custom.make(ctx.toon, r) : makeCar(ctx.toon, { type, color, rickshaw: o.rickshaw });
      added.push(traffic.add(lane, t.add(new PathMover({ path: L.path, z: 0.008, mode: 'wrap', kind: 'car', speed, offset: (i / n + r() * 0.1) % 1, obj })), custom?.half ?? CAR_HALF[type]));
    }
    return added;
  };
  const nX = Math.max(3, Math.round((ZX - A) / 10.5)), nY = Math.max(3, Math.round((ZY - A) / 10.5));
  yBands.forEach((b, bi) => {
    const c = b + G / 2;
    // A jam (o.jam = { yBand, extra, slow }): that avenue carries extra traffic
    // that crawls in the afternoon, so its junctions back right up.
    const jam = o.jam?.yBand === b ? o.jam : null, n = nX + (jam ? jam.extra : 0);
    const jamCars = [...fill({ axis: 'x', dir: 1, path: [[A, c - 0.72], [ZX, c - 0.72]] }, A, ZX, n), ...fill({ axis: 'x', dir: -1, path: [[ZX, c + 0.72], [A, c + 0.72]] }, ZX, A, n)];
    if (jam) {
      for (const car of jamCars) car.vbase = car.vmax;
      t.onUpdate(() => { const k = 1 - jam.slow * view.when[1]; for (const car of jamCars) car.vmax = car.vbase * k; });
    }
    // Public transport down the middle of the x-roads, stopping at the stops.
    if (o.transit === 'tram') {
      const tl = traffic.lane('x', 1, A, ZX, c);
      const look = o.trams?.[bi % (o.trams?.length || 1)] ?? (bi % 2 ? { color: '#e8c33a', band: '#d9534f' } : { color: '#d9534f', band: '#e8c33a' });
      const tram = traffic.add(tl, t.add(new PathMover({ path: [[A, c], [ZX, c]], z: 0.008, mode: 'wrap', kind: 'car', speed: 0.75, offset: r(), obj: makeTram(ctx.toon, look) })), 1.05);
      if (o.tramStops) { tram.halts = o.tramStops.map(x => x - A); for (const x of o.tramStops) tramStop(t, B, x, c, o.stopColor ?? '#3f6fa8', o.tramLabel); }
    }
  });
  for (const b of xBands) {
    const c = b + G / 2, br = bridgeAt(b);
    if (br) {
      // The lanes carry on up the ramp and over the bridge.
      const up = [[A, 0.008], [br.ramp[0], 0.008], [br.ramp[1], br.deckZ + 0.008], [br.to, br.deckZ + 0.008]];
      const n = Math.max(3, Math.round((br.to - A) / 10.5));
      fill({ axis: 'y', dir: -1, path: [...up].reverse().map(([y, z]) => [c - 0.5, y, z]) }, br.to, A, n);
      fill({ axis: 'y', dir: 1, path: up.map(([y, z]) => [c + 0.5, y, z]) }, A, br.to, n);
      continue;
    }
    fill({ axis: 'y', dir: -1, path: [[c - 0.5, ZY], [c - 0.5, A]] }, ZY, A, nY);
    fill({ axis: 'y', dir: 1, path: [[c + 0.5, A], [c + 0.5, ZY]] }, A, ZY, nY);
  }
  for (const b of yBands) for (let i = 0; i < 5; i++) { const side = i % 2 ? b + 0.28 : b + G - 0.25; t.crowd.walk([[A + 0.3, side], [ZX - 0.3, side]], 0.004); }
  for (const b of xBands) for (let i = 0; i < 5; i++) { const side = i % 2 ? b + 0.28 : b + G - 0.25, end = bridgeAt(b) ? bridgeAt(b).ramp[1] - 1.4 : ZY - 0.3; t.crowd.walk([[side, A + 0.3], [side, end]], 0.004); }
  return traffic;
}

// A tram stop: a narrow island platform between the rails and the traffic
// lane, a shelter with a bench, a sign, and people waiting.
function tramStop(t, B, x, c, color, label = 'TRAM') {
  const y0 = c + 0.29, w = 0.19, L = 2.0;
  B.box(x - L / 2, y0, 0, L, w, 0.07, '#d8d2c6');
  B.box(x - L / 2, y0 + w - 0.02, 0.07, L, 0.02, 0.02, '#f6f2ea');
  for (const dx of [-0.7, 0, 0.7]) B.cyl(x + dx, y0 + w - 0.04, 0.07, 0.015, 0.5, IRON, 5);
  B.box(x - 0.85, y0 - 0.01, 0.57, 1.7, w + 0.02, 0.03, color);
  B.box(x - 0.5, y0 + w - 0.08, 0.07, 1.0, 0.06, 0.1, '#8a6a45');
  B.cyl(x + 0.95, y0 + 0.1, 0.07, 0.012, 0.55, IRON, 4);
  B.box(x + 0.81, y0 + 0.095, 0.4, 0.34, 0.01, 0.15, color);
  B.text('y', x + 0.98, y0 + 0.105, 0.41, 0.32, 0.13, label, { bg: color, color: '#fbf7ee', glow: 0.5 });
  for (let i = 0; i < 4; i++) t.crowd.stand(x - 0.6 + i * 0.4, y0 + 0.09, 0, -1, 0.07, i % 3 ? 'stand' : 'read', { role: 'commuter', free: true });
}
