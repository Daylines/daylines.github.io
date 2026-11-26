// Geometry builder. City code works in world coordinates: x, y on the ground
// (tiles), z up. Three.js is y-up, so world (x, y, z) -> three (x, z, y).
//
// Everything static is collected here and merged into one mesh = one draw
// call for the whole city. Colour rides on vertex colours; the toon material
// adds the three-tone shading.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rgbOf } from './color.js';
import { K } from './world.js';

// Non-indexed, position + normal only (so everything merges).
export function prep(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

// Flat per-face normals: the low-poly, cut-paper facets of trees and towers.
export function faceted(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  return g;
}

// Surface kinds ride in the colour's 4th channel (see toon.js).
// leaf: foliage that sways in the wind (see toon.js WIND_GLSL).
export const KIND = { plain: 1, grass: 0.5, paving: 0.25, roof: 0.38, lamp: 0.67, leaf: 0.12 };
// Glass carries a 0..1 "lights on" threshold: at dusk windows light up one by one.
export const glassKind = (h = Math.random()) => 0.75 + Math.max(0, Math.min(1, h)) * 0.2;
const hash3 = (a, b, c) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };

export function colorize(geo, color, kind = 1) {
  const [r, g, b] = rgbOf(color);
  const n = geo.attributes.position.count, a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a[i * 4] = r / 255; a[i * 4 + 1] = g / 255; a[i * 4 + 2] = b / 255; a[i * 4 + 3] = kind; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 4));
  return geo;
}

// Two colours by facing: tops one colour, sides another (tile slabs).
function colorByNormal(geo, top, side, topKind = 1) {
  const T = [...rgbOf(top).map(v => v / 255), topKind], S = [...rgbOf(side).map(v => v / 255), 1];
  const nrm = geo.attributes.normal, n = nrm.count, a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set(nrm.getY(i) > 0.5 ? T : S, i * 4);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 4));
  return geo;
}

// A polyline widened into a polygon (winding paths, rivers).
export function ribbon(pts, width) {
  const L = [], R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    L.push([pts[i][0] - dy * width / 2, pts[i][1] + dx * width / 2]);
    R.push([pts[i][0] + dy * width / 2, pts[i][1] - dx * width / 2]);
  }
  return [...L, ...R.reverse()];
}

// Smooth a few control points into a curve (Catmull-Rom).
export function smooth(ctrl, perSeg = 8) {
  const out = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let k = 0; k < perSeg; k++) {
      const t = k / perSeg, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

// A convex-ish solid from world-space polygons. Normals are pointed away from
// the solid's centre, so winding order never matters.
export function solid(faces) {
  const C = new THREE.Vector3();
  let n = 0;
  for (const f of faces) for (const [x, y, z] of f) { C.x += x; C.y += z; C.z += y; n++; }
  C.divideScalar(n);
  const pos = [], nor = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), nm = new THREE.Vector3(), fc = new THREE.Vector3();
  for (const f of faces) {
    const P = f.map(([x, y, z]) => new THREE.Vector3(x, z, y));
    nm.crossVectors(a.subVectors(P[1], P[0]), b.subVectors(P[2], P[0])).normalize();
    fc.set(0, 0, 0); for (const p of P) fc.add(p); fc.divideScalar(P.length);
    if (nm.dot(fc.sub(C)) < 0) nm.negate();
    for (let i = 1; i < P.length - 1; i++) for (const p of [P[0], P[i], P[i + 1]]) { pos.push(p.x, p.y, p.z); nor.push(nm.x, nm.y, nm.z); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

export const rect = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
export const ellipse = (cx, cy, rx, ry, n = 28) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 6.2832) * rx, cy + Math.sin((i / n) * 6.2832) * ry]);

export const GLASS = '#33507f', TRIM = '#f6f1e6', DOOR = '#7a4a36', IRON = '#3a3340', INK = '#2a2124';

function slabFaces(top, t) {
  const bot = top.map(([x, y, z]) => [x, y, z - t]);
  return [top, bot, ...top.map((p, i) => [p, top[(i + 1) % 4], bot[(i + 1) % 4], bot[i]])];
}

export class Builder {
  constructor() { this.parts = []; this.lights = []; this.texts = []; this.flags = []; this.puffs = []; this.kind = 1; }

  // Hand-drawn ambient motion, animated in steps by sketchy.js once the tile
  // is finished. A flag on a pole (bottom of the pole at x, y, z; colours top
  // to bottom; tri = a pennant), and a curl of steam or smoke rising from x, y, z.
  flag(x, y, z, o = {}) {
    const h = o.h ?? 0.6;
    this.cyl(x, y, z, 0.012, h + 0.03, o.pole ?? '#6f6a66', 5);
    this.flags.push({ x, y, z, h, w: o.w ?? 0.3, fh: o.fh ?? 0.18, colors: o.colors ?? ['#e2732f'], tri: !!o.tri, chakra: !!o.chakra });
    return this;
  }
  puff(x, y, z, o = {}) {
    this.puffs.push({ x, y, z, n: o.n ?? 3, size: o.size ?? 0.04, rise: o.rise ?? 0.32, color: o.color ?? '#f6f1e6', speed: o.speed ?? 0.4 });
    return this;
  }

  // A painted sign with real words (see signs.js), on the wall plane of a
  // face: face 'y' = the plane y = b facing +y, 'x' = x = b facing +x. a is
  // the centre along the wall, z the bottom. o: { color, bg, glow }.
  text(face, a, b, z, w, h, text, o = {}) {
    const [x, y] = face === 'y' ? [a, b + 0.012] : [b + 0.012, a];
    this.texts.push({ face, x, y, z, w, h, text, color: o.color, bg: o.bg === undefined ? null : o.bg, glow: o.glow ?? 0 });
    return this;
  }

  push(geo, color, kind = this.kind) { this.parts.push(colorize(prep(geo), color, kind)); return this; }
  // Run fn with every part it adds tagged as a surface kind (lamp, glass, roof…).
  withKind(kind, fn) { const k = this.kind; this.kind = kind; fn(); this.kind = k; return this; }
  at(geo, x, y, z) { return geo.translate(x, z, y); }

  // Axis-aligned box from its min corner.
  box(x, y, z, w, d, h, color) {
    return this.push(this.at(new THREE.BoxGeometry(w, h, d), x + w / 2, y + d / 2, z + h / 2), color);
  }

  // Raised district tile: top in one colour, cut edges in another.
  slab(x, y, w, d, h, top, side, z = 0, topKind = 1) {
    this.parts.push(colorByNormal(prep(this.at(new THREE.BoxGeometry(w, h, d), x + w / 2, y + d / 2, z + h / 2)), top, side, topKind));
    return this;
  }

  cyl(x, y, z, r, h, color, seg = 12, rTop = r) {
    return this.push(this.at(faceted(new THREE.CylinderGeometry(rTop, r, h, seg)), x, y, z + h / 2), color);
  }
  cone(x, y, z, r, h, color, seg = 8) {
    return this.push(this.at(faceted(new THREE.ConeGeometry(r, h, seg)), x, y, z + h / 2), color);
  }
  pyramid(x, y, z, w, d, h, color) {
    const g = faceted(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4)).rotateY(Math.PI / 4).scale(w, h, d);
    return this.push(this.at(g, x + w / 2, y + d / 2, z + h / 2), color, this.kind === 1 ? KIND.roof : this.kind);
  }
  sphere(x, y, z, r, color, seg = 10) {
    return this.push(this.at(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), x, y, z), color);
  }
  ico(x, y, z, r, color, squash = 0.9) {
    return this.push(this.at(faceted(new THREE.IcosahedronGeometry(r, 1)).scale(1, squash, 1), x, y, z), color);
  }
  dome(x, y, z, r, h, color) {
    return this.push(this.at(new THREE.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, h / r, 1), x, y, z), color);
  }

  // A polygon extruded upward: shaped land, sea walls, causeways, decks.
  prism(pts, z0, h, top, side, topKind = 1) {
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, -y)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 2 }).rotateX(-Math.PI / 2).translate(0, z0, 0);
    this.parts.push(colorByNormal(prep(g), top, side, topKind));
    return this;
  }

  // Polygon lying flat at height z (roads, grass, paving, water). World [x, y].
  flat(pts, z, color, holes = [], kind = 1) {
    this.parts.push(colorize(prep(flatGeo(pts, z, holes)), color, kind));
    return this;
  }

  gable(x, y, z, w, d, h, roof, wall, axis = 'x', over = 0.07) {
    const X = x - over, Y = y - over, Wd = w + over * 2, Dd = d + over * 2;
    let slopes, ends;
    if (axis === 'x') {
      const A = [X, Y, z], B = [X + Wd, Y, z], Cc = [X + Wd, Y + Dd, z], D = [X, Y + Dd, z];
      const R0 = [X, y + d / 2, z + h], R1 = [X + Wd, y + d / 2, z + h];
      slopes = [[D, Cc, R1, R0], [A, B, R1, R0], [A, B, Cc, D]];
      ends = [[[x, y, z], [x, y + d, z], [x, y + d / 2, z + h * 0.98]], [[x + w, y, z], [x + w, y + d, z], [x + w, y + d / 2, z + h * 0.98]]];
    } else {
      const A = [X, Y, z], B = [X + Wd, Y, z], Cc = [X + Wd, Y + Dd, z], D = [X, Y + Dd, z];
      const R0 = [x + w / 2, Y, z + h], R1 = [x + w / 2, Y + Dd, z + h];
      slopes = [[A, D, R1, R0], [B, Cc, R1, R0], [A, B, Cc, D]];
      ends = [[[x, y, z], [x + w, y, z], [x + w / 2, y, z + h * 0.98]], [[x, y + d, z], [x + w, y + d, z], [x + w / 2, y + d, z + h * 0.98]]];
    }
    this.push(solid(ends), wall);
    return this.push(solid(slopes), roof, KIND.roof);
  }

  // ---- facade detail ------------------------------------------------------
  // Facade parts work on the two faces the camera sees. face 'y' = the wall
  // plane y = b facing +y; face 'x' = the wall plane x = b facing +x.
  // u runs along the wall, v is the absolute position out from it.
  rel(face, u, v, z, du, dv, dz, color) {
    return face === 'y' ? this.box(u, v, z, du, dv, dz, color) : this.box(v, u, z, dv, du, dz, color);
  }

  // One framed window: trim, glass, sill, optional arch and shutters.
  window(face, a, b, zc, ww, wh, o = {}) {
    const glass = o.glass ?? GLASS, trim = o.trim ?? TRIM, ah = o.arch ? ww / 2 : 0;
    if (o.frame !== false) this.rel(face, a - ww / 2 - 0.025, b - 0.005, zc - wh / 2 - 0.025, ww + 0.05, 0.03, wh + 0.05 + ah, trim);
    this.withKind(glassKind(o.lightsAt ?? hash3(a, b, zc)), () => {
      this.rel(face, a - ww / 2, b - 0.005, zc - wh / 2, ww, 0.045, wh, glass);
      if (o.arch) {
        const g = new THREE.CylinderGeometry(ww / 2, ww / 2, 0.045, 12, 1, false, face === 'y' ? Math.PI / 2 : 0, Math.PI);
        if (face === 'y') this.push(this.at(g.rotateX(Math.PI / 2), a, b + 0.0175, zc + wh / 2), glass);
        else this.push(this.at(g.rotateZ(Math.PI / 2), b + 0.0175, a, zc + wh / 2), glass);
      }
    });
    // Mullion cross on bigger windows.
    if (o.mullions !== false && ww > 0.13 && wh > 0.2) {
      this.rel(face, a - 0.008, b + 0.03, zc - wh / 2, 0.016, 0.02, wh, trim);
      this.rel(face, a - ww / 2, b + 0.03, zc + wh * 0.12, ww, 0.02, 0.016, trim);
    }
    if (o.sill !== false) this.rel(face, a - ww / 2 - 0.045, b - 0.005, zc - wh / 2 - 0.055, ww + 0.09, 0.075, 0.03, trim);
    if (o.shutters) {
      this.rel(face, a - ww / 2 - 0.075, b - 0.005, zc - wh / 2, 0.055, 0.04, wh, o.shutters);
      this.rel(face, a + ww / 2 + 0.02, b - 0.005, zc - wh / 2, 0.055, 0.04, wh, o.shutters);
    }
    // Hood over the window: triangular pediment, arch or flat cap.
    const top = zc + wh / 2 + ah + 0.03;
    if (o.hood === 'flat') this.rel(face, a - ww / 2 - 0.05, b - 0.005, top, ww + 0.1, 0.07, 0.035, trim);
    else if (o.hood === 'tri') {
      const P = (u, v, zz) => (face === 'y' ? [u, v, zz] : [v, u, zz]);
      const u0 = a - ww / 2 - 0.06, u1 = a + ww / 2 + 0.06, h = 0.09;
      const F = v => [P(u0, v, top), P(u1, v, top), P(a, v, top + h)];
      const f0 = F(b - 0.005), f1 = F(b + 0.06);
      this.push(solid([f0, f1, [f0[0], f0[1], f1[1], f1[0]], [f0[1], f0[2], f1[2], f1[1]], [f0[2], f0[0], f1[0], f1[2]]]), trim);
    } else if (o.hood === 'arch') {
      const g = new THREE.CylinderGeometry(ww / 2 + 0.06, ww / 2 + 0.06, 0.06, 14, 1, false, face === 'y' ? Math.PI / 2 : 0, Math.PI);
      if (face === 'y') this.push(this.at(g.rotateX(Math.PI / 2), a, b + 0.025, top - 0.02), trim);
      else this.push(this.at(g.rotateZ(Math.PI / 2), b + 0.025, a, top - 0.02), trim);
    }
    // Flower box under the window.
    if (o.box) {
      const bz = zc - wh / 2 - 0.13;
      this.rel(face, a - ww / 2 - 0.02, b - 0.005, bz, ww + 0.04, 0.1, 0.07, o.box === true ? '#c86a4c' : o.box);
      const cols = ['#e88fb4', '#d9534f', '#f6f1e6', '#b48fd9', '#e8c33a'];
      for (let i = 0; i < 4; i++) {
        const u = a - ww / 2 + 0.02 + (i + 0.5) * (ww / 4), v = b + 0.05, c = i % 2 ? '#6b9a4c' : cols[Math.floor(hash3(a, i, zc) * cols.length)];
        if (face === 'y') this.ico(u, v, bz + 0.09, 0.035, c); else this.ico(v, u, bz + 0.09, 0.035, c);
      }
    }
    this.lights.push(face === 'y' ? [a, b + 0.06, zc] : [b + 0.06, a, zc]);
    return this;
  }

  // Corner pilasters on the three visible vertical edges.
  pilasters(x, y, z, w, d, h, color = TRIM, t = 0.07) {
    this.box(x - 0.02, y + d - t + 0.02, z, t, t, h, color);
    this.box(x + w - t + 0.02, y + d - t + 0.02, z, t, t, h, color);
    this.box(x + w - t + 0.02, y - 0.02, z, t, t, h, color);
    return this;
  }

  // Cornice with a row of dentils under it on the two visible faces.
  cornice(x, y, z, w, d, color = TRIM) {
    this.band(x, y, z, w, d, color, 0.07, 0.06);
    for (let u = x + 0.04; u < x + w - 0.03; u += 0.075) this.box(u, y + d, z - 0.04, 0.035, 0.035, 0.04, color);
    for (let u = y + 0.04; u < y + d - 0.03; u += 0.075) this.box(x + w, u, z - 0.04, 0.035, 0.035, 0.04, color);
    this.band(x, y, z + 0.07, w, d, color, 0.03, 0.03);
    return this;
  }

  // Grid of windows over a box's visible faces (o.faces), plus optional door.
  windows(x, y, z, w, d, h, o = {}) {
    const rowH = o.rowH ?? 0.45, colW = o.colW ?? 0.4, ww = o.ww ?? 0.15, wh = o.wh ?? 0.22;
    const ground = o.ground ?? (o.door ? 0.46 : 0.12), top = o.top ?? 0.08;
    const rows = Math.max(1, Math.floor((h - ground - top) / rowH));
    const faces = o.faces ?? ['y', 'x'];
    for (let r = 0; r < rows; r++) {
      const zc = z + ground + ((r + 0.5) * (h - ground - top)) / rows;
      if (faces.includes('y')) { const n = Math.max(1, Math.floor(w / colW)); for (let c = 0; c < n; c++) this.window('y', x + ((c + 0.5) * w) / n, y + d, zc, ww, wh, o); }
      if (faces.includes('x')) { const n = Math.max(1, Math.floor(d / colW)); for (let c = 0; c < n; c++) this.window('x', y + ((c + 0.5) * d) / n, x + w, zc, ww, wh, o); }
    }
    if (o.door) this.door('y', x + w * (o.doorAt ?? 0.3), y + d, z, o);
    return this;
  }

  door(face, a, b, z, o = {}) {
    const trim = o.trim ?? TRIM;
    this.rel(face, a - 0.11, b - 0.005, z, 0.22, 0.03, 0.42, trim);
    this.rel(face, a - 0.08, b - 0.005, z, 0.16, 0.045, 0.36, o.doorColor ?? DOOR);
    this.rel(face, a - 0.14, b - 0.005, z + 0.42, 0.28, 0.13, 0.035, trim);
    if (o.fanlight !== false) this.withKind(glassKind(0.1), () => this.disc(face, a, b, z + 0.36, 0.075, GLASS, 0.03));
    this.rel(face, a - 0.13, b, z, 0.26, 0.11, 0.035, '#d8cbb3');
    return this;
  }

  // String course / cornice: a band that sticks out around the whole box.
  band(x, y, z, w, d, color = TRIM, t = 0.05, out = 0.035) {
    return this.box(x - out, y - out, z, w + out * 2, d + out * 2, t, color);
  }

  // Striped, sloping shop awning with a little valance.
  awning(face, a0, a1, b, z, depth = 0.28, colors = ['#d9534f', TRIM], stripe = 0.1) {
    const n = Math.max(1, Math.round((a1 - a0) / stripe)), sw = (a1 - a0) / n, drop = 0.13, t = 0.02;
    const P = (u, out, zz) => (face === 'y' ? [u, b + out, zz] : [b + out, u, zz]);
    for (let i = 0; i < n; i++) {
      const u0 = a0 + i * sw, u1 = u0 + sw, c = colors[i % colors.length];
      this.push(solid(slabFaces([P(u0, 0, z), P(u1, 0, z), P(u1, depth, z - drop), P(u0, depth, z - drop)], t)), c);
      this.rel(face, u0, b + depth - 0.012, z - drop - 0.075, sw, 0.02, 0.075, c);
    }
    return this;
  }

  // Blank shop sign with abstract "lettering" marks (no real names).
  sign(face, a, b, z, w, h, color) {
    this.rel(face, a - w / 2, b - 0.005, z, w, 0.05, h, color);
    for (const [f0, f1] of [[0.12, 0.36], [0.44, 0.58], [0.66, 0.88]]) this.rel(face, a - w / 2 + w * f0, b + 0.04, z + h * 0.3, w * (f1 - f0), 0.015, h * 0.4, TRIM);
    return this;
  }

  balcony(face, a0, a1, b, z, trim = TRIM, rail = IRON) {
    this.rel(face, a0, b - 0.005, z, a1 - a0, 0.2, 0.035, trim);
    for (let u = a0 + 0.02; u < a1 - 0.01; u += 0.075) this.rel(face, u, b + 0.18, z + 0.035, 0.012, 0.012, 0.13, rail);
    this.rel(face, a0, b + 0.175, z + 0.165, a1 - a0, 0.025, 0.02, rail);
    this.rel(face, a0, b, z + 0.165, 0.02, 0.2, 0.02, rail);
    this.rel(face, a1 - 0.02, b, z + 0.165, 0.02, 0.2, 0.02, rail);
    return this;
  }

  // Disc on a facade: clock faces, round attic windows.
  disc(face, a, b, zc, r, color, t = 0.03) {
    const g = new THREE.CylinderGeometry(r, r, t, 20);
    if (face === 'y') return this.push(this.at(g.rotateX(Math.PI / 2), a, b + t / 2, zc), color);
    return this.push(this.at(g.rotateZ(Math.PI / 2), b + t / 2, a, zc), color);
  }

  clock(face, a, b, zc, r) {
    this.disc(face, a, b, zc, r * 1.15, TRIM, 0.03);
    this.disc(face, a, b + 0.01, zc, r, '#fbf7ee', 0.04);
    this.rel(face, a - 0.012, b + 0.04, zc - 0.01, 0.024, 0.012, r * 0.75, INK);
    this.rel(face, a - 0.01, b + 0.04, zc - 0.012, r * 0.55, 0.012, 0.024, INK);
    return this;
  }

  // Gold ribs running up a dome.
  ribs(cx, cy, z, r, h, color = '#e2b64a', n = 8) {
    for (let i = 0; i < n; i++) {
      const g = new THREE.TorusGeometry(r * 1.004, 0.017, 4, 14, Math.PI / 2).scale(1, h / r, 1).rotateY((i / n) * Math.PI * 2);
      this.push(this.at(g, cx, cy, z), color);
    }
    return this;
  }

  // Rounded "island" slab (the floating extras around a city).
  island(cx, cy, rx, ry, h, top, side, z = 0, topKind = 1) {
    const g = prep(this.at(new THREE.CylinderGeometry(1, 1, h, 40).scale(rx, 1, ry), cx, cy, z + h / 2));
    this.parts.push(colorByNormal(g, top, side, topKind));
    return this;
  }

  // Build something with fn() and scale just those parts by s about the
  // anchor (plan units). Used to give buildings bigger, fewer windows/doors
  // while keeping the footprint the caller asked for.
  scaled(ax, ay, az, s, fn) {
    const n0 = this.parts.length, l0 = this.lights.length, t0 = this.texts.length, f0 = this.flags.length, p0 = this.puffs.length;
    fn();
    for (let i = n0; i < this.parts.length; i++) this.parts[i].translate(-ax, -az, -ay).scale(s, s, s).translate(ax, az, ay);
    for (let i = l0; i < this.lights.length; i++) { const l = this.lights[i]; this.lights[i] = [ax + (l[0] - ax) * s, ay + (l[1] - ay) * s, az + (l[2] - az) * s]; }
    for (let i = t0; i < this.texts.length; i++) { const T = this.texts[i]; T.x = ax + (T.x - ax) * s; T.y = ay + (T.y - ay) * s; T.z = az + (T.z - az) * s; T.w *= s; T.h *= s; }
    const move = P => { P.x = ax + (P.x - ax) * s; P.y = ay + (P.y - ay) * s; P.z = az + (P.z - az) * s; };
    for (let i = f0; i < this.flags.length; i++) { const F = this.flags[i]; move(F); F.h *= s; F.w *= s; F.fh *= s; }
    for (let i = p0; i < this.puffs.length; i++) { const P = this.puffs[i]; move(P); P.size *= s; P.rise *= s; }
    return this;
  }

  mesh(material) {
    const g = mergeGeometries(this.parts);
    g.scale(K, K, K); // plan units -> scene (see world.js)
    const m = new THREE.Mesh(g, material);
    m.matrixAutoUpdate = false;
    return m;
  }
}

export function flatGeo(pts, z, holes = []) {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, -y)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, -y))));
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, z, 0);
}

// Where people can't walk: every part that stands at body height on the
// ground (walls, posts, trunks, counters, benches) blocks its footprint plus
// a body-width margin. Returns blocked(x, y) in plan units.
export function obstacleGrid(parts, groundZ, cell = 0.08, margin = 0.09) {
  const set = new Set(), key = (i, j) => i * 200003 + j;
  for (const g of parts) {
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox, probe = groundZ + 0.08;
    if (b.min.y > probe || b.max.y < probe) continue;
    if ((b.max.x - b.min.x) * (b.max.z - b.min.z) > 40) continue; // slabs
    const i0 = Math.floor((b.min.x - margin) / cell), i1 = Math.floor((b.max.x + margin) / cell);
    const j0 = Math.floor((b.min.z - margin) / cell), j1 = Math.floor((b.max.z + margin) / cell);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) set.add(key(i, j));
  }
  return (x, y) => set.has(key(Math.floor(x / cell), Math.floor(y / cell)));
}
