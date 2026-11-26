// Crowds: hundreds of rounded, chunky people for a handful of draw calls.
// Each body part (legs, arms, torso, head, hair cap, long hair) is one
// InstancedMesh with a colour per person. Every person is a PathMover driving
// a lightweight proxy skeleton; each frame the proxies become instance
// matrices. People can also hold things (a bat, a racket, a rod).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { prep, colorize } from './build.js';
import { PathMover, randomLook } from './movers.js';
import { K, PERSON, view } from './world.js';

export const HIP = 0.15;
const W = '#ffffff';
let GEO = null;
function geos() {
  if (GEO) return GEO;
  const c = (g, color = W) => colorize(prep(g), color);
  GEO = {
    leg: c(new THREE.CapsuleGeometry(0.03, 0.09, 2, 6).translate(0, -0.075, 0)),
    arm: c(new THREE.CapsuleGeometry(0.024, 0.085, 2, 6).translate(0, -0.062, 0)),
    torso: c(new THREE.CapsuleGeometry(0.064, 0.07, 3, 10).scale(0.86, 1, 1.06).translate(0, HIP + 0.088, 0)),
    head: c(new THREE.SphereGeometry(0.078, 12, 9).translate(0, HIP + 0.272, 0)),
    hair: c(new THREE.SphereGeometry(0.083, 12, 5, 0, Math.PI * 2, 0, Math.PI * 0.5).rotateZ(0.18).translate(-0.01, HIP + 0.278, 0)),
    long: c(new THREE.CapsuleGeometry(0.058, 0.08, 2, 8).scale(0.75, 1, 1.25).translate(-0.045, HIP + 0.225, 0)),
    // Umbrella held over the head: canopy, ribs' tip, and the shaft.
    umbrella: mergeGeometries([
      c(new THREE.ConeGeometry(0.2, 0.08, 8).translate(0.04, HIP + 0.47, 0)),
      c(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 4).translate(0.04, HIP + 0.3, 0)),
      c(new THREE.SphereGeometry(0.012, 6, 4).translate(0.04, HIP + 0.52, 0)),
    ]),
  };
  return GEO;
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

// Daily rhythms: how likely each kind of person is to be out in the
// morning, afternoon, evening and night. Changing the time of day blends
// these, so the same bench is empty at dawn and full at dusk.
export const ROLES = {
  walker:  [0.6, 1.0, 0.8, 0.3],
  jogger:  [1.0, 0.2, 0.55, 0.08],
  sitter:  [0.3, 0.75, 1.0, 0.45],
  reader:  [0.75, 0.6, 0.4, 0.05],
  chatter: [0.3, 0.7, 1.0, 0.75],
  vendor:  [0.9, 1.0, 1.0, 0.85],
  shopper: [0.35, 1.0, 1.0, 0.65],
  worker:  [0.85, 1.0, 0.55, 0.15],
  fan:     [0.0, 0.55, 1.0, 0.0],   // the match is an afternoon / evening game; empty at night
  player:  [0.15, 0.9, 1.0, 0.0],
  tennis:  [0.95, 0.5, 0.85, 0.0],
  kid:     [0.4, 1.0, 0.7, 0.0],
  fisher:  [1.0, 0.45, 0.8, 0.15],
  event:   [0.0, 1.0, 0.8, 0.0],
  dusk:    [0.1, 0.15, 1.0, 0.35],
  yoga:    [1.0, 0.0, 0.08, 0.0],   // dawn class in the park
  chai:    [0.95, 0.45, 0.95, 0.25], // morning and evening tea
  diner:   [0.1, 0.95, 0.6, 0.95],  // lunch, then dinner out
  student: [1.0, 0.35, 0.3, 0.0],   // walking to school
  commuter:[1.0, 0.3, 1.0, 0.15],   // to work, then home
  family:  [0.2, 0.55, 1.0, 0.3],   // evening stroll with the kids
  nightout:[0.0, 0.15, 0.55, 1.0],  // night market, late food
  watchman:[0.0, 0.0, 0.1, 1.0],
  gully:   [0.55, 1.0, 1.0, 0.0],   // cricket on the maidan, all day till dark
  devotee: [0.95, 0.7, 0.9, 0.5],   // temple queues, busiest early and in the evening
  news:    [1.0, 0.15, 0.0, 0.0],   // newspaper sellers at dawn
  adda:    [0.3, 0.5, 1.0, 0.65],   // long talk over tea, evenings
  pandal:  [0.1, 0.45, 1.0, 1.0],   // puja crowds, all evening and night
  browser: [0.35, 1.0, 0.8, 0.0],   // book stalls, busy all afternoon
};
// How much each kind of person avoids the rain (1 = goes home entirely).
const RAIN_SHY = { devotee: 0.1, sitter: 0.7, reader: 0.9, dusk: 0.85, yoga: 1, gully: 1, kid: 0.8, fan: 0.9, player: 1, tennis: 1, family: 0.6, jogger: 0.6, fisher: 0.7, chatter: 0.35, nightout: 0.3, event: 0.8, walker: 0.15, commuter: 0, worker: 0.1, vendor: 0.2, shopper: 0.3, diner: 0, chai: 0.2, student: 0.1, watchman: 0, news: 0.3, adda: 0.2, pandal: 0.3, browser: 0.6 };

function defaultRole(m) {
  if (m.mode !== 'idle') return m.speed > 0.6 ? 'jogger' : 'walker';
  return { sit: 'sitter', read: 'reader', fan: 'fan', cheer: 'event', fish: 'fisher', drink: 'chai', stretch: 'yoga' }[m.pose] ?? 'chatter';
}

export class Crowd {
  constructor(mat, r) { this.mat = mat; this.r = r; this.people = []; this.held = []; this.group = null; }

  person(cfg) {
    const root = new THREE.Object3D();
    const lb = { legL: new THREE.Object3D(), legR: new THREE.Object3D(), armL: new THREE.Object3D(), armR: new THREE.Object3D() };
    lb.legL.position.set(0, HIP, -0.034); lb.legR.position.set(0, HIP, 0.034);
    lb.armL.position.set(0, HIP + 0.16, -0.083); lb.armR.position.set(0, HIP + 0.16, 0.083);
    root.userData.limbs = lb;
    const m = new PathMover({ speed: 0.26 + this.r() * 0.18, offset: this.r(), ...cfg, obj: root });
    m.look = cfg.look ?? randomLook(this.r);
    m.baseScale = PERSON * (cfg.kid ? 0.7 : 1);
    m.role = ROLES[cfg.role] ? cfg.role : defaultRole(m);
    m.presence = this.r() * 0.98; // who's out at quieter times of day
    root.scale.setScalar(m.baseScale);
    m.free = !!cfg.free;
    this.people.push(m);
    return m;
  }

  walk(path, z, o = {}) { return this.person({ path, z, ...o }); }
  stand(x, y, fx, fy, z, pose = 'stand', o = {}) { return this.person({ path: [[x, y], [x + fx * 0.01, y + fy * 0.01]], z, mode: 'idle', pose, ...o }); }
  // seatZ is the seat surface; sitters are exempt from wall checks (they sit on furniture).
  sit(x, y, fx, fy, seatZ, pose = 'sit', o = {}) { return this.stand(x, y, fx, fy, seatZ - (HIP * PERSON * (o.kid ? 0.7 : 1) - 0.02) / K, pose, { free: true, ...o }); }
  // A little circle of people chatting, facing the middle.
  cluster(cx, cy, n, z, rad = 0.22, role) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + this.r();
      this.stand(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, -Math.cos(a), -Math.sin(a), z, 'stand', role ? { role } : {});
    }
  }

  // Something held in a hand: geometry in the hand's frame (arm hangs along -y).
  hold(person, limb, geo, color, offset = new THREE.Matrix4()) {
    const mesh = new THREE.Mesh(colorize(prep(geo), color), this.mat);
    mesh.matrixAutoUpdate = false;
    this.held.push({ person, limb, mesh, offset });
    return mesh;
  }

  // Remove anyone whose spot or path runs through something solid.
  validate(blocked, groundZ) {
    const ok = p => {
      if (p.free || p.z > groundZ + 0.06) return true;
      const pts = p.pts;
      if (p.mode === 'idle') return !blocked(pts[0][0], pts[0][1]);
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.05));
        for (let k = 0; k <= n; k++) if (blocked(ax + (bx - ax) * k / n, ay + (by - ay) * k / n)) return false;
      }
      return true;
    };
    const keep = new Set(this.people.filter(ok));
    this.people = this.people.filter(p => keep.has(p));
    this.held = this.held.filter(h => keep.has(h.person));
  }

  build() {
    const n = this.people.length, g = new THREE.Group(), G = geos();
    g.userData.mover = true;
    this.group = g;
    if (!n) return g;
    const mk = (geo, count) => {
      const m = new THREE.InstancedMesh(geo, this.mat, count);
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.layers.set(2); // see renderer: silhouette-only outlines for people
      g.add(m);
      return m;
    };
    this.legs = mk(G.leg, 2 * n); this.arms = mk(G.arm, 2 * n);
    this.torso = mk(G.torso, n); this.head = mk(G.head, n); this.hair = mk(G.hair, n); this.long = mk(G.long, n);
    const c = new THREE.Color();
    this.people.forEach((p, i) => {
      const L = p.look;
      c.set(L.legs); this.legs.setColorAt(2 * i, c); this.legs.setColorAt(2 * i + 1, c);
      c.set(L.shirt); this.arms.setColorAt(2 * i, c); this.arms.setColorAt(2 * i + 1, c); this.torso.setColorAt(i, c);
      c.set(L.skin); this.head.setColorAt(i, c);
      c.set(L.hair); this.hair.setColorAt(i, c); this.long.setColorAt(i, c);
    });
    for (const h of this.held) g.add(h.mesh);
    // About half the people out walking carry an umbrella when it rains.
    this.brollies = this.people.filter(p => p.mode !== 'idle' && this.r() < 0.55);
    if (this.brollies.length) {
      this.umb = mk(G.umbrella, this.brollies.length);
      const cols = ['#2b2527', '#2f6fb3', '#c8372d', '#3a3340', '#7b3550', '#2f6b4f', '#e8c33a'];
      this.brollies.forEach((p, i) => { p.brolly = true; c.set(cols[Math.floor(this.r() * cols.length)]); this.umb.setColorAt(i, c); });
    }
    this.update(0, 0);
    return g;
  }

  update(dt, t) {
    if (!this.group || !this.people.length) return;
    const M = this._m ?? (this._m = new THREE.Matrix4());
    const ps = this.people;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.update(dt, t);
      if (p.act) p.act(t, dt);
      const root = p.obj, lb = root.userData.limbs;
      if (p.brolly && view.rain > 0.35) lb.armR.rotation.z = 1.25;   // holding the umbrella up
      const w = ROLES[p.role], wh = view.when, wet = 1 - (RAIN_SHY[p.role] ?? 0.3) * view.rain;
      // Steep ramp: each person is either out or not; only during a time change
      // (as the weights blend) do they shrink or grow, never stuck half-size.
      const out = Math.max(0, Math.min(1, ((w[0] * wh[0] + w[1] * wh[1] + w[2] * wh[2] + w[3] * wh[3]) * wet - p.presence) * 40 + 0.5));
      p.out = out;
      root.scale.setScalar(Math.max(0.0001, p.baseScale * view.boost * out));
      root.updateMatrix();
      lb.legL.updateMatrix(); this.legs.setMatrixAt(2 * i, M.multiplyMatrices(root.matrix, lb.legL.matrix));
      lb.legR.updateMatrix(); this.legs.setMatrixAt(2 * i + 1, M.multiplyMatrices(root.matrix, lb.legR.matrix));
      lb.armL.updateMatrix(); this.arms.setMatrixAt(2 * i, M.multiplyMatrices(root.matrix, lb.armL.matrix));
      lb.armR.updateMatrix(); this.arms.setMatrixAt(2 * i + 1, M.multiplyMatrices(root.matrix, lb.armR.matrix));
      this.torso.setMatrixAt(i, root.matrix); this.head.setMatrixAt(i, root.matrix); this.hair.setMatrixAt(i, root.matrix);
      this.long.setMatrixAt(i, p.look.long ? root.matrix : ZERO);
    }
    if (this.umb) {
      const show = view.rain > 0.35;
      this.umb.visible = show;
      if (show) {
        this.brollies.forEach((p, i) => this.umb.setMatrixAt(i, p.obj.matrix));
        this.umb.instanceMatrix.needsUpdate = true;
      }
    }
    for (const h of this.held) {
      const root = h.person.obj, limb = root.userData.limbs[h.limb];
      h.mesh.matrix.multiplyMatrices(root.matrix, limb.matrix).multiply(h.offset);
      h.mesh.matrixWorldNeedsUpdate = true;
    }
    this.legs.instanceMatrix.needsUpdate = this.arms.instanceMatrix.needsUpdate = true;
    this.torso.instanceMatrix.needsUpdate = this.head.instanceMatrix.needsUpdate = true;
    this.hair.instanceMatrix.needsUpdate = this.long.instanceMatrix.needsUpdate = true;
  }
}
