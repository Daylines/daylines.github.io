// Activities: small scripted scenes so people do things that fit the place —
// a cricket match, a tennis rally, kids on swings, a game of catch, someone
// fishing off a pier, dog walkers. Each scene takes over a few people from
// the tile's crowd (p.act runs after their PathMover) and animates any props
// (ball, bat, racket, rod). Coordinates are plan units; K converts.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { prep, colorize } from './build.js';
import { PathMover, makeDog, makeCoach, SKINS, HAIR } from './movers.js';
import { K, view } from './world.js';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = t => Math.max(0, Math.min(1, t));
const ease = t => { t = clamp01(t); return t * t * (3 - 2 * t); };
const place = (p, x, y, z) => p.obj.position.set(x * K, z * K, y * K);
const face = (p, fx, fy) => { if (fx || fy) p.obj.rotation.y = Math.atan2(-fy, fx); };
const limbs = p => p.obj.userData.limbs;
function run(p, ph, amp = 0.9) {
  const L = limbs(p), s = Math.sin(ph) * amp;
  L.legL.rotation.z = s; L.legR.rotation.z = -s; L.armL.rotation.z = -s; L.armR.rotation.z = s;
  p.obj.position.y += Math.abs(Math.cos(ph)) * 0.025;
}
function pose(p, legs, aL, aR) { const L = limbs(p); L.legL.rotation.z = L.legR.rotation.z = legs; L.armL.rotation.z = aL; L.armR.rotation.z = aR; }
function ball(t, color, r = 0.03) {
  const m = new THREE.Mesh(colorize(prep(new THREE.SphereGeometry(r, 10, 8)), color), t.ctx.toon);
  return t.addObject(m);
}
const setBall = (m, x, y, z) => m.position.set(x * K, z * K, y * K);
const kit = (r, shirt, legs = '#f6f1e6') => ({ shirt, legs, skin: SKINS[Math.floor(r() * SKINS.length)], hair: HAIR[Math.floor(r() * HAIR.length)], long: false });
const handOffset = (x = 0, y = -0.115, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z);

// ---- cricket --------------------------------------------------------------------------
// Pitch runs along y through (cx, cy). Every 7 s: run-up, delivery, the bat
// swings, the ball races to the boundary, a fielder chases and throws it back,
// sometimes the batters run two. `excite.v` lifts the stands when it's hit.
export function cricket(t, cx, cy, z, excite) {
  const C = t.crowd, r = t.ctx.r;
  const bat = kit(r, '#e8c33a', '#2f3d5a'), field = () => kit(r, '#3f7fae', '#2f3d5a');
  const striker = C.stand(cx, cy + 0.62, 0, -1, z, 'stand', { free: true, look: bat, role: 'player' });
  const runner = C.stand(cx + 0.14, cy - 0.7, 0, 1, z, 'stand', { free: true, look: kit(r, '#e8c33a', '#2f3d5a'), role: 'player' });
  const keeper = C.stand(cx, cy + 1.0, 0, -1, z, 'crouch', { free: true, look: field(), role: 'player' });
  const umpire = C.stand(cx - 0.18, cy - 0.98, 0, 1, z, 'stand', { free: true, look: { ...kit(r, '#f6f1e6', '#2b2527') }, role: 'player' });
  const bowler = C.stand(cx, cy - 2.0, 0, 1, z, 'stand', { free: true, look: field(), role: 'player' });
  const spots = [[-1.6, 0.4], [1.7, 0.2], [-1.3, -1.4], [1.4, -1.5], [0.2, 2.0], [-1.9, 1.5], [1.9, 1.4]].map(([dx, dy]) => [cx + dx, cy + dy]);
  const fielders = spots.map(([x, y]) => C.stand(x, y, cx - x, cy - y, z, 'crouch', { free: true, look: field(), role: 'player' }));
  // Bat in the striker's hands.
  C.hold(striker, 'armR', new THREE.BoxGeometry(0.035, 0.22, 0.065).translate(0, -0.1, 0), '#d9b071', handOffset());
  const b = ball(t, '#d9534f', 0.028);
  const game = { cyc: -1, tx: 0, ty: 0, lofted: false, runs: false, chaser: 0 };
  const sync = time => {
    const cyc = Math.floor(time / 7);
    if (cyc === game.cyc) return;
    game.cyc = cyc;
    const a = (r() - 0.5) * 4.2 - Math.PI / 2, d = 2.25 + r() * 0.15;
    game.tx = cx + Math.cos(a) * d; game.ty = cy - 0.2 + Math.sin(a) * d * 0.95;
    game.lofted = r() < 0.4; game.runs = r() < 0.6;
    let best = 1e9;
    spots.forEach(([x, y], i) => { const dd = Math.hypot(x - game.tx, y - game.ty); if (dd < best) { best = dd; game.chaser = i; } });
  };
  const mark = [cx, cy - 2.0], crease = [cx + 0.06, cy - 0.85];
  bowler.act = time => {
    sync(time); const k = time % 7;
    if (k < 2.0) { const u = k / 2; place(bowler, lerp(mark[0], crease[0], u), lerp(mark[1], crease[1], u), z); face(bowler, 0, 1); run(bowler, time * 15, 0.8); }
    else if (k < 2.35) { place(bowler, crease[0], crease[1], z); face(bowler, 0, 1); const u = (k - 2) / 0.35; pose(bowler, 0, 0.3, -0.8 + u * 5.2); limbs(bowler).legL.rotation.z = 0.5; limbs(bowler).legR.rotation.z = -0.4; }
    else if (k < 3.0) { const u = (k - 2.35) / 0.65; place(bowler, crease[0] + 0.05 * u, crease[1] + 0.35 * ease(u), z); run(bowler, time * 12, 0.6 * (1 - u)); }
    else if (k < 6.4) { const u = ease((k - 3.0) / 3.4); place(bowler, lerp(crease[0] + 0.05, mark[0], u), lerp(crease[1] + 0.35, mark[1], u), z); face(bowler, 0, -1); run(bowler, time * 10, 0.45); }
    else { place(bowler, mark[0], mark[1], z); face(bowler, 0, 1); pose(bowler, 0, 0.1, 0.1); }
  };
  const runBetween = (p, from, to, k) => {
    // two runs: there (3.0–4.2) and back (4.2–5.4)
    if (!game.runs || k < 3.0 || k > 5.4) { place(p, from[0], from[1], z); return false; }
    const first = k < 4.2, u = ease(((first ? k - 3.0 : k - 4.2)) / 1.2);
    const [ax, ay] = first ? from : to, [bx, by] = first ? to : from;
    place(p, lerp(ax, bx, u), lerp(ay, by, u), z); face(p, bx - ax, by - ay); run(p, k * 16, 0.85);
    return true;
  };
  striker.act = time => {
    sync(time); const k = time % 7;
    if (runBetween(striker, [cx, cy + 0.62], [cx, cy - 0.7], k)) return;
    face(striker, 0, -1);
    const swing = k > 2.55 && k < 3.2 ? ease((k - 2.55) / 0.25) - ease((k - 2.9) / 0.3) * 0.6 : 0;
    pose(striker, 0, -0.6 + swing * 2.6, -0.6 + swing * 2.6);
    limbs(striker).legL.rotation.z = 0.15; limbs(striker).legR.rotation.z = -0.1;
  };
  runner.act = time => {
    sync(time); const k = time % 7;
    if (runBetween(runner, [cx + 0.14, cy - 0.7], [cx + 0.14, cy + 0.62], k)) return;
    face(runner, 0, 1); pose(runner, 0, 0.15, 0.15);
  };
  keeper.act = time => {
    sync(time); const k = time % 7;
    if (k > 5.4 && k < 6.0) { pose(keeper, 0, 2.6, 2.6); }
  };
  umpire.act = time => {
    sync(time); const k = time % 7;
    if (game.lofted && k > 4.4 && k < 5.6) { const w = Math.sin(time * 8) * 0.4; pose(umpire, 0, 2.6 + w, 2.6 - w); }
  };
  fielders.forEach((p, i) => {
    const [hx, hy] = spots[i];
    p.act = time => {
      sync(time); const k = time % 7;
      if (i === game.chaser && k > 2.8 && k < 6.8) {
        const tx = game.tx + (hx - game.tx) * 0.12, ty = game.ty + (hy - game.ty) * 0.12;
        if (k < 4.4) { const u = ease((k - 2.8) / 1.6); place(p, lerp(hx, tx, u), lerp(hy, ty, u), z); face(p, tx - hx, ty - hy); run(p, k * 16, 0.9); }
        else if (k < 4.8) { place(p, tx, ty, z); face(p, cx - tx, cy + 1 - ty); pose(p, 0, 0.2, -1 + ((k - 4.4) / 0.4) * 3.8); }
        else { const u = ease((k - 4.8) / 2.0); place(p, lerp(tx, hx, u), lerp(ty, hy, u), z); face(p, hx - tx, hy - ty); run(p, k * 10, 0.45); }
      } else if (k > 2.8 && k < 5.2) { face(p, game.tx - hx, game.ty - hy); pose(p, 0, 0.1, 0.1); }
    };
  });
  t.onUpdate((dt, time) => {
    sync(time); const k = time % 7;
    if ((striker.out ?? 1) < 0.5) { b.visible = false; excite.v = 0; return; }  // no match on now
    excite.v = k > 2.8 && k < 5.0 ? (game.lofted ? 1 : 0.55) * Math.min(1, (k - 2.8) * 3, (5.0 - k) * 2) : 0;
    if (k < 2.32 || k > 6.0) { b.visible = false; return; }
    b.visible = true;
    const bat0 = [cx - 0.05, cy + 0.5];
    if (k < 2.75) {
      const u = (k - 2.32) / 0.43, x = lerp(crease[0], bat0[0], u), y = lerp(crease[1], bat0[1], u);
      const h = u < 0.72 ? lerp(0.5, 0.02, Math.pow(u / 0.72, 1.4)) : Math.sin(((u - 0.72) / 0.28) * Math.PI / 2) * 0.2;
      setBall(b, x, y, z + h);
    } else if (k < 4.4) {
      const u = 1 - Math.pow(1 - (k - 2.75) / 1.65, 2);
      setBall(b, lerp(bat0[0], game.tx, u), lerp(bat0[1], game.ty, u), z + 0.03 + (game.lofted ? 1.2 * Math.sin(Math.PI * u) : 0.08 * Math.abs(Math.sin(u * 9)) * (1 - u)));
    } else if (k < 4.75) {
      setBall(b, game.tx, game.ty, z + 0.25);
    } else {
      const u = (k - 4.75) / 1.25;
      setBall(b, lerp(game.tx, cx, u), lerp(game.ty, cy + 0.95, u), z + 0.25 + 0.6 * Math.sin(Math.PI * u));
    }
  });
}

// ---- tennis ----------------------------------------------------------------------------
// Court rect [x0, y0, w, d] with the net across y. Rally of 1.5 s shots.
export function tennis(t, x0, y0, w, d, z) {
  const C = t.crowd, r = t.ctx.r, T = 1.5;
  const near = C.stand(x0 + w / 2, y0 + d - 0.2, 0, -1, z, 'stand', { free: true, look: kit(r, '#f6f1e6', '#f6f1e6'), role: 'tennis' });
  const far = C.stand(x0 + w / 2, y0 + 0.2, 0, 1, z, 'stand', { free: true, look: kit(r, '#e88fb4', '#f6f1e6'), role: 'tennis' });
  for (const p of [near, far]) C.hold(p, 'armR', new THREE.TorusGeometry(0.05, 0.01, 6, 14).translate(0, -0.08, 0).rotateY(Math.PI / 2), '#2b2527', handOffset(0, -0.12));
  const b = ball(t, '#e4f05a', 0.022);
  const xs = i => x0 + 0.25 + ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * (w - 0.5);
  // Shot n: the ball leaves xs(n) and lands at xs(n + 1). Near hits odd shots.
  const at = (time, p, end) => {
    const shot = Math.floor(time / T), k = (time % T) / T;
    const hitter = (end === 'near') === (shot % 2 === 1);
    const yy = end === 'near' ? y0 + d - 0.2 : y0 + 0.2;
    face(p, 0, end === 'near' ? -1 : 1);
    if (hitter) {
      place(p, xs(shot), yy, z);
      pose(p, 0.1, 0.4, k < 0.15 ? lerp(1.8, 0.0, k / 0.15) : 0.0);
    } else {
      const u = ease(Math.min(1, k * 1.4));
      place(p, lerp(xs(shot - 1), xs(shot + 1), u), yy, z);
      if (k < 0.7 && Math.abs(xs(shot + 1) - xs(shot - 1)) > 0.15) run(p, time * 14, 0.5);
      else pose(p, 0.1, 0.4, k > 0.85 ? lerp(-0.8, 1.8, (k - 0.85) / 0.15) : -0.5);
    }
  };
  near.act = time => at(time, near, 'near');
  far.act = time => at(time, far, 'far');
  t.onUpdate((dt, time) => {
    b.visible = (near.out ?? 1) > 0.5;
    const shot = Math.floor(time / T), k = (time % T) / T, fromNear = shot % 2 === 1;
    const x = lerp(xs(shot), xs(shot + 1), k);
    const y = fromNear ? lerp(y0 + d - 0.3, y0 + 0.3, k) : lerp(y0 + 0.3, y0 + d - 0.3, k);
    const h = 0.18 + 0.32 * Math.sin(Math.PI * Math.min(1, k / 0.75)) * (k < 0.75 ? 1 : 0) + (k >= 0.75 ? 0.12 * Math.sin(Math.PI * (k - 0.75) / 0.25) : 0);
    setBall(b, x, y, z + h);
  });
}

// ---- kids on swings ---------------------------------------------------------------------
// Matches props.swings(B, x, y, z): two seats hanging from a bar at z + 0.5.
export function swingKids(t, x, y, z) {
  const C = t.crowd, r = t.ctx.r;
  [0.24, 0.54].forEach((sx, i) => {
    const kid = C.sit(x + sx, y + 0.16, 0, 1, z + 0.18, 'sit', { kid: true, role: 'kid' });
    const ph = i * 1.7 + r();
    kid.act = time => {
      const a = 0.55 * Math.sin(time * 2.4 + ph), L = 0.33;
      place(kid, x + sx, y + 0.16 + Math.sin(a) * L, z + 0.5 - Math.cos(a) * L - 0.12);
      face(kid, 0, 1);
      pose(kid, 1.3 - a * 0.6, 2.6, 2.6);
    };
  });
}

// ---- a game of catch ---------------------------------------------------------------------
export function playCatch(t, ax, ay, bx, by, z, color = '#d9534f') {
  const C = t.crowd, T = 1.8;
  const A = C.stand(ax, ay, bx - ax, by - ay, z, 'stand', { free: true, role: 'kid' });
  const Bp = C.stand(bx, by, ax - bx, ay - by, z, 'stand', { free: true, role: 'kid' });
  const b = ball(t, color, 0.035);
  const arms = (p, mine, k) => pose(p, 0, 0.2, mine ? (k < 0.15 ? lerp(-0.6, 2.4, k / 0.15) : 0.3) : (k > 0.75 ? 2.2 : 0.3));
  A.act = time => { const s = Math.floor(time / T), k = (time % T) / T; arms(A, s % 2 === 0, k); };
  Bp.act = time => { const s = Math.floor(time / T), k = (time % T) / T; arms(Bp, s % 2 === 1, k); };
  t.onUpdate((dt, time) => {
    b.visible = (A.out ?? 1) > 0.5;
    const s = Math.floor(time / T), k = (time % T) / T, fwd = s % 2 === 0;
    const [x0, y0, x1, y1] = fwd ? [ax, ay, bx, by] : [bx, by, ax, ay];
    setBall(b, lerp(x0, x1, k), lerp(y0, y1, k), z + 0.34 + 0.7 * Math.sin(Math.PI * k));
  });
}

// ---- fishing off a pier ---------------------------------------------------------------------
export function fishing(t, x, y, z, fx, fy) {
  const C = t.crowd;
  const p = C.stand(x, y, fx, fy, z, 'fish', { free: true, role: 'fisher' });
  C.hold(p, 'armR', new THREE.CylinderGeometry(0.006, 0.01, 0.75, 5).translate(0, 0.3, 0).rotateZ(-0.5), '#6b4a2a', handOffset(0, -0.1, -0.04));
}

// ---- dog walkers ------------------------------------------------------------------------------
export function dogWalk(t, path, z, o = {}) {
  const C = t.crowd, r = t.ctx.r, speed = 0.3 + r() * 0.1, offset = r();
  const owner = C.walk(path, z, { speed, offset, ...o });
  const total = owner.total;
  const dog = new PathMover({ path, z, mode: owner.mode, kind: 'dog', speed, offset: (offset + 0.35 / total) % 1, obj: makeDog(t.ctx.toon, ['#b07d55', '#f2efe6', '#2b2527', '#d9b071'][Math.floor(r() * 4)]) });
  dog.owner = owner;
  t.add(dog);
  return owner;
}

// ---- dawn yoga class -----------------------------------------------------------------------
export function yoga(t, cx, cy, z, rows = 2, cols = 3) {
  const C = t.crowd, B = t.B, mats = ['#e88fb4', '#9cc2e3', '#a9d4b3', '#e8c33a', '#b48fd9', '#f2d3a8'];
  const top = cy - (rows * 0.55) / 2;
  C.stand(cx, top - 0.35, 0, 1, z, 'stretch', { free: true, role: 'yoga', look: kit(t.ctx.r, '#f6f1e6', '#5f9c95') });
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const x = cx + (j - (cols - 1) / 2) * 0.5, y = top + i * 0.55 + 0.15;
    B.flat([[x - 0.09, y - 0.2], [x + 0.09, y - 0.2], [x + 0.09, y + 0.2], [x - 0.09, y + 0.2]], z + 0.006, mats[(i * cols + j) % mats.length]);
    C.stand(x, y, 0, -1, z + 0.006, 'stretch', { free: true, role: 'yoga' });
  }
}

// ---- chai stall: a vendor and people sipping from little cups --------------------------------
export function chaiStall(t, x, y, z, n = 4) {
  const C = t.crowd, B = t.B, r = t.ctx.r;
  B.box(x - 0.22, y - 0.12, z, 0.44, 0.24, 0.22, '#b07d55');
  B.box(x - 0.24, y - 0.14, z + 0.22, 0.48, 0.28, 0.025, '#e8c33a');
  B.cyl(x - 0.1, y, z + 0.245, 0.05, 0.09, '#9a948c', 10); B.cone(x - 0.1, y, z + 0.335, 0.05, 0.03, '#9a948c', 10);
  for (let i = 0; i < 4; i++) B.cyl(x + 0.04 + i * 0.04, y + 0.03, z + 0.245, 0.013, 0.03, '#f6f1e6', 8);
  B.box(x - 0.2, y + 0.11, z + 0.27, 0.4, 0.02, 0.12, '#d9534f');
  if (t.ctx.words?.tea) B.text('y', x, y + 0.13, z + 0.275, 0.36, 0.11, t.ctx.words.tea, { color: '#fbf7ee' });
  B.puff(x - 0.1, y, z + 0.37, { n: 3, size: 0.045, rise: 0.36 });   // steam off the kettle
  C.stand(x, y - 0.3, 0, 1, z, 'stand', { free: true, role: 'chai' });
  const cup = () => new THREE.CylinderGeometry(0.016, 0.012, 0.035, 8).translate(0, -0.125, 0.0);
  for (let i = 0; i < n; i++) {
    const a = -0.4 + (i / Math.max(1, n - 1)) * (Math.PI + 0.8), px = x + Math.cos(a) * 0.48, py = y + 0.12 + Math.sin(a) * 0.4;
    const p = C.stand(px, py, x - px, y - py, z, 'drink', { free: true, role: 'chai' });
    C.hold(p, 'armR', cup(), '#f6f1e6');
  }
  void r;
}

// ---- a parent and child walking together ------------------------------------------------------
export function family(t, path, z) {
  const C = t.crowd, r = t.ctx.r, speed = 0.24 + r() * 0.06, offset = r();
  const parent = C.walk(path, z, { speed, offset, role: 'family' });
  C.walk(path, z, { speed, offset: (offset + 0.22 / parent.total) % 1, role: 'family', kid: true });
  if (r() < 0.5) C.walk(path, z, { speed, offset: (offset + 0.45 / parent.total) % 1, role: 'family' });
}

// ---- local train ----------------------------------------------------------------------------
// A train of `n` coaches on an elevated track along x between x0 and x1 at
// plan height zDeck. It runs to a timetable: slides in from the tile edge,
// brakes into the platform, waits while people board, pulls out and leaves.
// At night only every other service runs.
export function localTrain(t, { x0, x1, y, zDeck, dir = 1, stopAt, n = 5, offset = 0, period = 24 }) {
  const coaches = [], L = 0.98;
  for (let i = 0; i < n; i++) {
    const m = makeCoach(t.ctx.toon, { lead: i === 0 || i === n - 1 });
    t.addObject(m); coaches.push(m);
  }
  const span = x1 - x0, trainLen = n * L;
  const sStop = (dir > 0 ? stopAt - x0 : x1 - stopAt) + trainLen / 2;
  const sIn = -0.2, sOut = span + trainLen + 0.3;
  t.onUpdate((dt, time) => {
    const tt = time + offset, k = tt % period, cyc = Math.floor(tt / period);
    const quiet = view.when[3] > 0.5 && cyc % 2 === 1;
    let s = -1;
    if (!quiet) {
      if (k < 4.5) { const u = k / 4.5; s = sIn + (sStop - sIn) * (1 - (1 - u) * (1 - u)); }       // brake in
      else if (k < 10) s = sStop;                                                                   // dwell
      else if (k < 15) { const u = (k - 10) / 5; s = sStop + (sOut - sStop) * u * u; }               // pull out
    }
    coaches.forEach((m, i) => {
      const cs = s - (i + 0.5) * L;                       // coach centre along travel
      const vis = s >= 0 && cs > L * 0.45 && cs < span - L * 0.45;
      m.visible = vis;
      if (!vis) return;
      const x = dir > 0 ? x0 + cs : x1 - cs;
      m.position.set(x * K, zDeck * K, y * K);
      m.rotation.y = dir > 0 ? 0 : Math.PI;
    });
  });
}

// ---- gully cricket ---------------------------------------------------------------------------
// A small street/maidan game: bowler, batter, keeper and a few fielders.
// Every 5 s: bowl, hit, a fielder catches, throws it back.
export function gullyCricket(t, cx, cy, z, { fielders = 3, kids = false, angle = 0 } = {}) {
  const C = t.crowd, r = t.ctx.r, T = 5;
  const rot = (dx, dy) => [cx + dx * Math.cos(angle) - dy * Math.sin(angle), cy + dx * Math.sin(angle) + dy * Math.cos(angle)];
  const look = () => kit(r, pickArr(r, ['#f6f1e6', '#3f7fae', '#e8c33a', '#d9534f', '#5e9a4a']), pickArr(r, ['#3b4a6b', '#efe6d4', '#2f3d5a']));
  const o = { free: true, role: 'gully', kid: kids };
  const [bx, by] = rot(0, 0.55), [kx, ky] = rot(0, 0.85), [wx, wy] = rot(0, -0.75);
  const batter = C.stand(bx, by, wx - bx, wy - by, z, 'stand', { ...o, look: look() });
  C.stand(kx, ky, wx - kx, wy - ky, z, 'crouch', { ...o, look: look() });
  const bowler = C.stand(wx, wy, bx - wx, by - wy, z, 'stand', { ...o, look: look() });
  const spots = [], fs = [];
  for (let i = 0; i < fielders; i++) {
    const a = -0.9 + (i / Math.max(1, fielders - 1)) * 1.8 + (r() - 0.5) * 0.3, d = 1.1 + r() * 0.4;
    const [fx, fy] = rot(Math.sin(a) * d, -Math.cos(a) * d * 0.4 + 0.3);
    spots.push([fx, fy]);
    fs.push(C.stand(fx, fy, bx - fx, by - fy, z, 'crouch', { ...o, look: look() }));
  }
  // A stump: three sticks.
  for (const dx of [-0.03, 0, 0.03]) { const [sx, sy] = rot(dx, 0.68); t.B.cyl(sx, sy, z, 0.007, 0.12, '#d9b071', 4); }
  C.hold(batter, 'armR', new THREE.BoxGeometry(0.03, 0.2, 0.05).translate(0, -0.1, 0), '#d9b071', handOffset());
  const b = ball(t, '#d9534f', 0.024);
  const game = { cyc: -1, f: 0 };
  const sync = time => { const c = Math.floor(time / T); if (c !== game.cyc) { game.cyc = c; game.f = Math.floor(r() * fielders); } };
  batter.act = time => { sync(time); const k = time % T, sw = k > 1.1 && k < 1.5 ? ease((k - 1.1) / 0.2) : 0; pose(batter, 0.1, -0.5 + sw * 2.3, -0.5 + sw * 2.3); };
  bowler.act = time => { sync(time); const k = time % T; if (k < 0.9) { run(bowler, time * 14, 0.6); } else if (k < 1.2) pose(bowler, 0.3, 0.2, -0.6 + ((k - 0.9) / 0.3) * 4.2); else if (k > 4.4) pose(bowler, 0, 2.2, 2.2); };
  fs.forEach((p, i) => { p.act = time => { sync(time); const k = time % T; if (i === game.f && k > 1.9 && k < 2.4) pose(p, 0, 2.6, 2.6); else if (i === game.f && k > 2.6 && k < 3.0) pose(p, 0, 0.2, -0.8 + ((k - 2.6) / 0.4) * 3.6); }; });
  t.onUpdate((dt, time) => {
    sync(time);
    b.visible = (batter.out ?? 1) > 0.5;
    const k = time % T, [fx, fy] = spots[game.f];
    if (k < 1.0) setBall(b, wx, wy, z + 0.35);
    else if (k < 1.35) { const u = (k - 1.0) / 0.35; setBall(b, lerp(wx, bx, u), lerp(wy, by, u), z + (u < 0.7 ? lerp(0.35, 0.02, u / 0.7) : 0.15 * (u - 0.7) / 0.3)); }
    else if (k < 2.2) { const u = (k - 1.35) / 0.85; setBall(b, lerp(bx, fx, u), lerp(by, fy, u), z + 0.15 + 0.7 * Math.sin(Math.PI * u)); }
    else if (k < 2.8) setBall(b, fx, fy, z + 0.4);
    else if (k < 3.6) { const u = (k - 2.8) / 0.8; setBall(b, lerp(fx, wx, u), lerp(fy, wy, u), z + 0.35 + 0.4 * Math.sin(Math.PI * u)); }
    else setBall(b, wx, wy, z + 0.35);
  });
}
const pickArr = (r, a) => a[Math.floor(r() * a.length)];

// People eating at a food cart: standing round it, some on stools.
export function eaters(t, x, y, z, seats = [], n = 3, role = 'nightout') {
  const C = t.crowd;
  for (let i = 0; i < n; i++) {
    const a = 0.6 + (i / Math.max(1, n)) * 2.0, px = x + Math.cos(a) * 0.5, py = y + Math.sin(a) * 0.45;
    const p = C.stand(px, py, x - px, y - py, z, 'drink', { free: true, role });
    C.hold(p, 'armR', new THREE.CylinderGeometry(0.03, 0.03, 0.01, 10).translate(0, -0.125, 0), '#e8c79a');
  }
  for (const [sx, sy, fx, fy] of seats) C.sit(sx, sy, -fx, -fy, z + 0.1, 'drink', { role });
}

// ---- birds ---------------------------------------------------------------------------------
// kind 'pigeon': a flock pecking round (cx, cy) that every so often lifts off
// in a swirl and settles again. kind 'gull': wheeling overhead all day.
// Birds roost at night.
let BIRD = null;
function birdGeo() {
  if (BIRD) return BIRD;
  const c = g => colorize(prep(g), '#ffffff');
  BIRD = {
    body: mergeGeometries([c(new THREE.SphereGeometry(1, 10, 8).scale(0.06, 0.035, 0.035)), c(new THREE.SphereGeometry(0.022, 8, 6).translate(0.055, 0.025, 0)), c(new THREE.ConeGeometry(0.02, 0.05, 4).rotateZ(Math.PI / 2).translate(-0.07, 0.005, 0))]),
    wing: c(new THREE.BoxGeometry(0.06, 0.006, 0.1).translate(0, 0, 0.05)),
  };
  return BIRD;
}
export function birds(t, { cx, cy, z, n = 16, kind = 'pigeon', R = 0.8 }) {
  const r = t.ctx.r, G = birdGeo(), gull = kind === 'gull', sz = gull ? 1.7 : 1.15;
  const body = new THREE.InstancedMesh(G.body, t.ctx.toon, n), wing = new THREE.InstancedMesh(G.wing, t.ctx.toon, n * 2);
  for (const m of [body, wing]) { m.frustumCulled = false; m.layers.set(2); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); t.addObject(m); }
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    c.set(gull ? '#f6f4ee' : ['#8e95a0', '#a7adb6', '#757c88', '#b9bec6'][i % 4]); body.setColorAt(i, c);
    c.set(gull ? '#d9dde2' : '#6f7680'); wing.setColorAt(2 * i, c); wing.setColorAt(2 * i + 1, c);
  }
  const st = Array.from({ length: n }, () => ({ a: r() * 6.283, d: R * Math.sqrt(r()), ph: r() * 10, h: 0.6 + r() * 0.7, sp: 0.6 + r() * 0.5, dir: r() < 0.5 ? 1 : -1 }));
  const M = new THREE.Matrix4(), W = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sc = new THREE.Vector3(sz, sz, sz);
  const FL = new THREE.Matrix4(), FR = new THREE.Matrix4(), MIR = new THREE.Matrix4().makeScale(1, 1, -1), UP = new THREE.Matrix4().makeTranslation(0, 0.012, 0);
  t.onUpdate((dt, time) => {
    const away = view.when[3] > 0.6 || (gull ? false : view.rain > 0.6);
    body.visible = wing.visible = !(view.when[3] > 0.6);
    st.forEach((b, i) => {
      let x, y, h, yaw, flap;
      const gx = cx + Math.cos(b.a) * b.d, gy = cy + Math.sin(b.a) * b.d;
      if (!gull) {
        const T = 15, k = (time + b.ph * 0.08) % T;
        if (k < 10 || away) {
          x = gx; y = gy; h = Math.abs(Math.sin(time * 5 + b.ph)) * 0.015;
          yaw = b.a + Math.sin(time * 0.6 + b.ph) * 1.5; flap = 0;
        } else {
          const u = (k - 10) / 5, env = Math.sin(Math.PI * u), ang = b.a + u * 5.5 * b.dir, rad = b.d + env * 1.3;
          x = cx + Math.cos(ang) * rad; y = cy + Math.sin(ang) * rad; h = env * b.h * 1.6;
          yaw = Math.atan2(-Math.cos(ang) * b.dir, -Math.sin(ang) * b.dir);
          flap = Math.sin(time * 32 + b.ph) * 0.9 * Math.min(1, env * 3);
        }
      } else {
        const ang = b.a + time * b.sp * 0.3 * b.dir, rad = R * (0.4 + b.d / R * 0.8);
        x = cx + Math.cos(ang) * rad; y = cy + Math.sin(ang) * rad; h = 1.6 + b.h + Math.sin(time * 0.8 + b.ph) * 0.2;
        yaw = Math.atan2(-Math.cos(ang) * b.dir, -Math.sin(ang) * b.dir);
        flap = Math.sin(time * 7 + b.ph) * 0.55;
      }
      P.set(x * K, (z + h) * K, y * K);
      Q.setFromEuler(E.set(0, yaw, 0));
      M.compose(P, Q, Sc);
      body.setMatrixAt(i, M);
      FL.makeRotationX(flap); FR.makeRotationX(-flap).multiply(MIR);
      wing.setMatrixAt(2 * i, W.multiplyMatrices(M, UP).multiply(FL));
      wing.setMatrixAt(2 * i + 1, W.multiplyMatrices(M, UP).multiply(FR));
    });
    body.instanceMatrix.needsUpdate = wing.instanceMatrix.needsUpdate = true;
  });
}

// ---- kites on the beach ------------------------------------------------------------------------
// People flying kites: each kite bobs high on the breeze, tethered by a line
// to the flier's raised hand.
// spots: [x, y] or [x, y, z] (rooftop flyers). o.role / o.kid override who flies.
export function kites(t, spots, z0, o = {}) {
  const C = t.crowd, r = t.ctx.r, cols = ['#d9534f', '#e8c33a', '#2f6fb3', '#e88fb4', '#5e9a4a', '#f28c28'];
  spots.forEach(([x, y, zs], i) => {
    const z = zs ?? z0;
    const p = C.stand(x, y, 0.3, 1, z, 'stand', { free: true, role: o.role ?? (i % 2 ? 'family' : 'kid'), kid: o.kid ?? i % 2 === 0 });
    // A proper paper kite: a big diamond with cross-spars and a tail of bows.
    const col = cols[i % cols.length], bow = cols[(i + 2) % cols.length];
    const kite = new THREE.Group();
    kite.add(new THREE.Mesh(colorize(prep(new THREE.OctahedronGeometry(0.24, 0).scale(1, 1.3, 0.08)), col), t.ctx.toon));
    kite.add(new THREE.Mesh(colorize(prep(new THREE.BoxGeometry(0.012, 0.6, 0.03)), '#3a3340'), t.ctx.toon));
    kite.add(new THREE.Mesh(colorize(prep(new THREE.BoxGeometry(0.46, 0.012, 0.03).translate(0, 0.06, 0)), '#3a3340'), t.ctx.toon));
    kite.add(new THREE.Mesh(colorize(prep(new THREE.BoxGeometry(0.008, 0.42, 0.008).translate(0, -0.52, 0)), '#3a3340'), t.ctx.toon));
    for (let k = 0; k < 3; k++) kite.add(new THREE.Mesh(colorize(prep(new THREE.OctahedronGeometry(0.045, 0).scale(1.6, 0.6, 0.3).translate(0, -0.42 - k * 0.13, 0)), bow), t.ctx.toon));
    const line = new THREE.Mesh(colorize(prep(new THREE.CylinderGeometry(0.004, 0.004, 1, 3).translate(0, 0.5, 0)), '#3a3340'), t.ctx.toon);
    t.addObject(kite); t.addObject(line);
    const ph = r() * 6, up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
    t.onUpdate((dt, time) => {
      const show = (p.out ?? 1) > 0.5 && view.rain < 0.5;
      kite.visible = line.visible = show;
      if (!show) return;
      const kx = x + 0.7 + Math.sin(time * 0.7 + ph) * 0.45, ky = y + 1.8 + Math.cos(time * 0.5 + ph) * 0.35, kz = z + 2.9 + Math.sin(time * 1.1 + ph) * 0.3;
      kite.position.set(kx * K, kz * K, ky * K); kite.rotation.set(0, Math.PI / 4 + Math.sin(time * 0.9 + ph) * 0.2, Math.sin(time * 1.3 + ph) * 0.35);   // faces the camera, swaying
      const hx = x * K, hy = (z + 0.45) * K, hz = y * K;
      dir.set(kx * K - hx, kz * K - hy, ky * K - hz);
      const L = dir.length();
      line.position.set(hx, hy, hz); line.quaternion.setFromUnitVectors(up, dir.normalize()); line.scale.set(1, L, 1);
    });
    p.act = () => { p.obj.userData.limbs.armR.rotation.z = 2.4; };   // holding the line up
  });
}

// Flocks crossing the whole city high up: each flock follows a long figure-
// of-eight over the map in a loose V, flapping as it goes. Black kites (the
// birds) soar in slow wide circles instead. Out by day, gone at night.
// kinds: [{ kind: 'gull' | 'pigeon' | 'crow' | 'parakeet' | 'kite', flocks, n }]
export function flyovers(t, { bounds: [x0, y0, x1, y1], z = 0, kinds }) {
  const r = t.ctx.r, G = birdGeo();
  const COLS = { gull: ['#f6f4ee', '#d9dde2'], pigeon: ['#8e95a0', '#6f7680'], crow: ['#3a3436', '#2b2527'], parakeet: ['#5e9a4a', '#3f7a3a'], kite: ['#6b4a2a', '#4a3424'] };
  const flocks = [];
  for (const k of kinds) for (let f = 0; f < k.flocks; f++) flocks.push({ kind: k.kind, n: k.kind === 'kite' ? 1 : k.n, ph: r() * 100, w: 0.018 + r() * 0.012, h: 3.0 + r() * 1.6, dir: r() < 0.5 ? 1 : -1, cx: x0 + (x1 - x0) * (0.3 + r() * 0.4), cy: y0 + (y1 - y0) * (0.3 + r() * 0.4), R: 2.5 + r() * 4 });
  const total = flocks.reduce((a, f) => a + f.n, 0);
  const body = new THREE.InstancedMesh(G.body, t.ctx.toon, total), wing = new THREE.InstancedMesh(G.wing, t.ctx.toon, total * 2);
  for (const m of [body, wing]) { m.frustumCulled = false; m.layers.set(2); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); t.addObject(m); }
  const c = new THREE.Color();
  let idx = 0;
  for (const f of flocks) { f.i0 = idx; for (let j = 0; j < f.n; j++, idx++) { const [b, w] = COLS[f.kind]; c.set(b); body.setColorAt(idx, c); c.set(w); wing.setColorAt(2 * idx, c); wing.setColorAt(2 * idx + 1, c); } }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) * 0.45, ry = (y1 - y0) * 0.45;
  const M = new THREE.Matrix4(), W = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sc = new THREE.Vector3();
  const FL = new THREE.Matrix4(), FR = new THREE.Matrix4(), MIR = new THREE.Matrix4().makeScale(1, 1, -1), UP = new THREE.Matrix4().makeTranslation(0, 0.012, 0);
  const at = (f, time) => {
    if (f.kind === 'kite') { const a = time * 0.12 * f.dir + f.ph; return [f.cx + Math.cos(a) * f.R, f.cy + Math.sin(a) * f.R]; }
    const a = time * f.w * f.dir + f.ph;
    return [cx + Math.sin(a) * rx, cy + Math.sin(2 * a + f.ph) * ry];
  };
  t.onUpdate((dt, time) => {
    const on = view.when[3] < 0.6;
    body.visible = wing.visible = on;
    if (!on) return;
    for (const f of flocks) {
      const [hx, hy] = at(f, time), [nx, ny] = at(f, time + 0.2);
      let tx = nx - hx, ty = ny - hy; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const yaw = Math.atan2(-ty, tx), soar = f.kind === 'kite', sz = soar ? 2.6 : f.kind === 'gull' ? 1.9 : 1.6;
      for (let j = 0; j < f.n; j++) {
        const rank = Math.ceil(j / 2), side = j === 0 ? 0 : (j % 2 ? 1 : -1);
        const back = rank * 0.42, lat = side * rank * 0.34;
        const x = hx - tx * back - ty * lat, y = hy - ty * back + tx * lat;
        const zz = z + f.h + Math.sin(time * 0.9 + f.ph + j) * 0.12 - rank * 0.05;
        P.set(x * K, zz * K, y * K); Sc.setScalar(sz);
        Q.setFromEuler(E.set(soar ? Math.sin(time * 0.5 + f.ph) * 0.25 : 0, yaw, 0));
        M.compose(P, Q, Sc);
        const i = f.i0 + j, flap = soar ? 0.15 + Math.sin(time * 1.2 + f.ph) * 0.08 : Math.sin(time * (f.kind === 'gull' ? 8 : 16) + f.ph + j * 0.7) * 0.75;
        body.setMatrixAt(i, M);
        FL.makeRotationX(flap); FR.makeRotationX(-flap).multiply(MIR);
        wing.setMatrixAt(2 * i, W.multiplyMatrices(M, UP).multiply(FL));
        wing.setMatrixAt(2 * i + 1, W.multiplyMatrices(M, UP).multiply(FR));
      }
    }
    body.instanceMatrix.needsUpdate = wing.instanceMatrix.needsUpdate = true;
  });
}
