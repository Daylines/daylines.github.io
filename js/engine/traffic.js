// Traffic: signalised junctions and cars that obey them.
//
// Each junction runs a fixed cycle — the x-road gets green, amber, all-red,
// then the y-road does the same. Signal heads stand on the four corners;
// their bulbs are one instanced mesh whose colours switch with the phase.
// Cars live in lanes; every frame each car picks a speed so it never closes
// on the car ahead, and stops at the line before the zebra when its light is
// red (or amber, if it can still stop). Plan units throughout.

import * as THREE from 'three';
import { prep, colorize, IRON } from './build.js';
import { K } from './world.js';

const CYCLE = 16;                 // seconds
const GREEN = 6, AMBER = 1.5, ALLRED = 0.5;
const ON = { red: '#ff4b3e', amber: '#ffb52e', green: '#3ee07a' }, OFF = '#3a3436';

// Which colour each road shows at time t (offset staggers junctions).
function signal(t, axis, offset) {
  let k = (t + offset) % CYCLE;
  if (axis === 'y') k = (k + CYCLE / 2) % CYCLE;
  if (k < GREEN) return 'green';
  if (k < GREEN + AMBER) return 'amber';
  return 'red';
}

export class Traffic {
  // junctions: [{ x, y, size }] squares where roads cross (plan units).
  constructor(tile, junctions) {
    this.tile = tile; this.junctions = junctions.map((j, i) => ({ ...j, offset: i * 2.3 }));
    this.lanes = [];
    this.heads = [];
    const B = tile.B, z = tile.h;
    for (const j of this.junctions) {
      const m = 0.2, s = j.size;
      // Corner poles: two show the x-road signal, two the y-road.
      const corners = [[j.x + m, j.y + m, 'x'], [j.x + s - m, j.y + s - m, 'x'], [j.x + s - m, j.y + m, 'y'], [j.x + m, j.y + s - m, 'y']];
      for (const [px, py, axis] of corners) {
        B.cyl(px, py, z, 0.03, 0.06, IRON, 6);
        B.cyl(px, py, z, 0.018, 0.62, IRON, 6);
        B.box(px - 0.05, py - 0.05, z + 0.58, 0.1, 0.1, 0.28, '#2b2527');
        B.box(px - 0.065, py + 0.05, z + 0.86, 0.13, 0.03, 0.02, '#2b2527');
        this.heads.push({ j, axis, x: px, y: py, z: z + 0.58 });
      }
    }
    // Bulbs: red / amber / green on the two faces the camera sees.
    const geo = colorize(prep(new THREE.SphereGeometry(0.03, 10, 8)), '#ffffff');
    // Unlit material: signals stay vivid at night instead of taking the dusk tint.
    this.bulbs = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), this.heads.length * 6);
    this.bulbs.frustumCulled = false;
    const M = new THREE.Matrix4();
    this.heads.forEach((h, i) => {
      ['red', 'amber', 'green'].forEach((c, k) => {
        const zz = h.z + 0.23 - k * 0.085;
        M.makeTranslation(h.x * K, zz * K, (h.y + 0.055) * K); this.bulbs.setMatrixAt(i * 6 + k, M);      // +y face
        M.makeTranslation((h.x + 0.055) * K, zz * K, h.y * K); this.bulbs.setMatrixAt(i * 6 + 3 + k, M);  // +x face
      });
    });
    tile.addObject(this.bulbs);
    this.state = this.heads.map(() => '');
    this.paint(0);
    tile.onUpdate((dt, t) => this.update(dt, t));
  }

  paint(t) {
    const c = new THREE.Color();
    let changed = false;
    this.heads.forEach((h, i) => {
      const sig = signal(t, h.axis, h.j.offset);
      if (sig === this.state[i]) return;
      this.state[i] = sig; changed = true;
      ['red', 'amber', 'green'].forEach((name, k) => {
        c.set(name === sig ? ON[name] : OFF);
        this.bulbs.setColorAt(i * 6 + k, c); this.bulbs.setColorAt(i * 6 + 3 + k, c);
      });
    });
    if (changed) this.bulbs.instanceColor.needsUpdate = true;
  }

  // A lane: cars travelling along `axis` in direction `dir` (+1 / -1) on a
  // straight path from `start` to `end` (the coordinate along the axis).
  // `at` is the lane's fixed cross coordinate (y for an x-lane), so it only
  // obeys the junctions it actually passes through.
  lane(axis, dir, start, end, at = null) {
    const lane = { axis, dir, start, end, at, cars: [] };
    lane.junctions = this.junctions.filter(j => at === null || (axis === 'x' ? at > j.y - 0.05 && at < j.y + j.size + 0.05 : at > j.x - 0.05 && at < j.x + j.size + 0.05));
    this.lanes.push(lane);
    return lane;
  }

  // Register a PathMover car in a lane. half = half its length (plan units).
  add(lane, mover, half) {
    mover.vmax = mover.speed; mover.half = half;
    // Stop lines in path distance, one per junction this lane crosses.
    mover.stops = lane.junctions.map(j => {
      const lo = lane.axis === 'x' ? j.x : j.y, hi = lo + j.size;
      const line = lane.dir > 0 ? lo - 0.5 - half : hi + 0.5 + half;
      return { j, s: Math.abs(line - lane.start) };
    }).filter(st => st.s > 0 && st.s < Math.abs(lane.end - lane.start)).sort((a, b) => a.s - b.s);
    lane.cars.push(mover);
    return mover;
  }

  // Where a car is along its axis (plan units).
  pos(lane, car) { return lane.start + lane.dir * car.s; }

  update(dt, t) {
    this.paint(t);
    // Which junction boxes have a car in them, and from which road. A car
    // only enters a junction once the cross traffic has fully cleared it, so
    // a slow rickshaw still crossing on amber is never driven through.
    // A car holds a junction from the moment it passes the stop line (it is
    // committed) until its tail has cleared the far side.
    for (const j of this.junctions) { j.busy = { x: 0, y: 0 }; }
    for (const lane of this.lanes) for (const car of lane.cars) {
      const p = this.pos(lane, car);
      for (const st of car.stops) {
        const j = st.j, lo = lane.axis === 'x' ? j.x : j.y, hi = lo + j.size;
        const cleared = lane.dir > 0 ? p - car.half > hi + 0.15 : p + car.half < lo - 0.15;
        if (car.s > st.s + 0.02 && !cleared) j.busy[lane.axis]++;   // waiting cars sit just short of the line
      }
    }
    for (const lane of this.lanes) {
      const cars = [...lane.cars].sort((a, b) => a.s - b.s);
      const other = lane.axis === 'x' ? 'y' : 'x';
      cars.forEach((car, i) => {
        let target = car.vmax, cap = Infinity;   // cap: the furthest it may move this step
        // Keep a gap to the car ahead.
        const ahead = cars[i + 1];
        if (ahead) {
          const need = ahead.half + car.half + 0.3, room = ahead.s - car.s - need;
          cap = Math.min(cap, Math.max(0, room + 0.15));
          target = Math.min(target, Math.max(0, room * 1.8));
          // Just wrapped round to the start and landed on the back of a
          // queue: wait out of sight (scale is 0 at s = 0) until there's room.
          if (room < 0 && car.s < 1.2) { car.s = Math.max(0, ahead.s - need); target = 0; }
        }
        // Obey the next signal, and never enter a junction that's still busy.
        const next = car.stops.find(st => st.s > car.s - 0.02);
        if (next) {
          const sig = signal(t, lane.axis, next.j.offset), dist = next.s - car.s;
          const blocked = next.j.busy[other] > 0;
          const mustStop = sig === 'red' || (sig === 'amber' && dist > 0.6) || (blocked && dist > -0.01);
          if (mustStop && dist < 4) { target = Math.min(target, Math.max(0, (dist - 0.02) * 1.6)); if (dist > -0.01) cap = Math.min(cap, Math.max(0, dist - 0.01)); }
        }
        // Trams pull up at their stops, wait, then carry on.
        if (car.halts) {
          if (car.s < (car._lastS ?? 0) - 1) car._done = null;          // wrapped round: a fresh run
          car._lastS = car.s; car._done ??= new Set();
          const h = car.halts.find(hs => hs > car.s - 0.08 && !car._done.has(hs));
          if (h !== undefined) {
            const dist = h - car.s;
            if (dist < 3) target = Math.min(target, Math.max(0, dist * 1.4));
            if (dist < 0.08) { target = 0; car._wait = (car._wait ?? 0) + dt; if (car._wait > 3.5) { car._done.add(h); car._wait = 0; } }
          }
        }
        car.speed += (target - car.speed) * Math.min(1, dt * 5);
        if (car.speed < 0.01) car.speed = 0;
        // However big the step (the clock runs fast during a time change),
        // never jump past a line it must stop at, or into the car ahead.
        if (dt > 0 && car.speed * dt > cap) car.speed = cap / dt;
      });
    }
  }
}
