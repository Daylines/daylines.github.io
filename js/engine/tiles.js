// District tiles and the "snap together" entrance.
//
// A city is a 3 x 3 grid of tiles (6 landmark tiles + filler districts) plus
// extras such as floating islands, on paper with roads between. Each tile owns
// its static geometry (one merged mesh), water, a crowd (instanced), vehicles,
// activities (scripted scenes like a cricket match) and a soft footprint
// shadow on the paper.
//
// On load the tiles drop onto the paper one after another, back to front:
// fall, land with a small hop and squash, and the shadow grows underneath.
// Press R to replay.

import * as THREE from 'three';
import { Builder, rect, ellipse, flatGeo, prep, colorize, obstacleGrid } from './build.js';
import { signMesh } from './signs.js';
import { sketchBits } from './sketchy.js';
import { Crowd } from './crowd.js';
import { K } from './world.js';

const SHADOW = '#cfc9bc';

export class Tile {
  // ctx: { toon, water, r }. Rect tile { x, y, w, d } or island { island: { cx, cy, rx, ry } }.
  constructor(ctx, { x = 0, y = 0, w = 8, d = 8, island = null, shadow = true, drop = 9, h = 0.4 } = {}) {
    Object.assign(this, { ctx, x, y, w, d, island, drop, h });
    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.body);
    this.B = new Builder();
    this.W = new Builder();
    // Thin overhead things (wires, strings, cables): drawn and inked, but they
    // cast no sun shadows (at city scale those only speckle the streets).
    this.N = new Builder();
    this.B.noShadow = this.N;
    this.crowd = new Crowd(ctx.toon, ctx.r);
    this.movers = [];
    this.objects = [];
    this.updaters = [];
    this.hasShadow = shadow;
    this.center = island ? [island.cx, island.cy] : [x + w / 2, y + d / 2];
  }

  add(mover) { this.movers.push(mover); return mover; }
  addObject(o) { o.userData.mover = true; this.objects.push(o); return o; }
  onUpdate(fn) { this.updaters.push(fn); }

  finish() {
    const { toon, water } = this.ctx;
    // Drop anyone whose walk would take them through a wall, post or stall.
    this.blocked = obstacleGrid(this.B.parts, this.h);
    this.crowd.validate(this.blocked, this.h);
    this.movers = this.movers.filter(m => !m.owner || this.crowd.people.includes(m.owner)); // dogs follow their owners
    if (this.B.parts.length) this.body.add(this.B.mesh(toon));
    if (this.W.parts.length) this.body.add(this.W.mesh(water));
    if (this.N.parts.length) { const n = this.N.mesh(toon); n.layers.set(3); this.body.add(n); }
    for (const T of this.B.texts) this.body.add(signMesh(T));   // painted signs with real words
    this.body.add(this.crowd.build());
    for (const m of this.movers) this.body.add(m.obj);
    for (const o of this.objects) this.body.add(o);
    for (const o of sketchBits(this)) this.body.add(o);   // fluttering flags, curling steam
    if (this.hasShadow) {
      const [cx, cy] = this.center, i = this.island;
      const pts = i ? ellipse(cx + 0.35, cy + 0.6, i.rx, i.ry, 36) : rect(this.x + 0.35, this.y + 0.6, this.w, this.d);
      const g = colorize(prep(flatGeo(pts, 0.002)), SHADOW).translate(-cx, 0, -cy).scale(K, K, K);
      this.shadow = new THREE.Mesh(g, toon);
      this.shadow.position.set(cx * K, 0, cy * K);
      this.shadow.layers.set(1); // colour pass only: no ink outline round a shadow
      this.root.add(this.shadow);
    }
    return this.root;
  }

  update(dt, t) {
    for (const f of this.updaters) f(dt, t);
    this.crowd.update(dt, t);
    for (const m of this.movers) m.update(dt, t);
  }
}

export class Assembly {
  // items: Tiles in arrival order.
  constructor(items, { start = 0.3, stagger = 0.16, dur = 0.8 } = {}) {
    this.items = items; this.start = start; this.stagger = stagger; this.dur = dur;
    this.t0 = null;
    this.done = false;
  }

  replay() { this.t0 = null; this.done = false; }

  update(t) {
    if (this.done) return;
    if (this.t0 === null) this.t0 = t;
    const el = t - this.t0;
    let all = true;
    this.items.forEach((it, i) => {
      const u = (el - this.start - i * this.stagger) / this.dur;
      const { body, shadow } = it;
      if (u <= 0) {
        body.visible = false;
        if (shadow) shadow.visible = false;
        all = false;
        return;
      }
      body.visible = true;
      if (shadow) shadow.visible = true;
      const k = Math.min(1, u);
      let y = 0, sq = 1;
      if (k < 0.6) {
        const f = k / 0.6;
        y = it.drop * (1 - f * f);
      } else {
        const b = (k - 0.6) / 0.4, e = Math.sin(b * Math.PI) * (1 - b);
        y = it.drop * 0.03 * e;
        sq = 1 - 0.07 * Math.sin(Math.min(1, b * 2.5) * Math.PI) * (1 - b);
      }
      body.position.y = y;
      body.scale.y = sq;
      if (shadow) { const s = 0.4 + 0.6 * (1 - Math.min(1, y / it.drop)); shadow.scale.set(s, 1, s); }
      if (k < 1) all = false;
      else { body.position.y = 0; body.scale.y = 1; if (shadow) shadow.scale.set(1, 1, 1); }
    });
    this.done = all;
  }
}
