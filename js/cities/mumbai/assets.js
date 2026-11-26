// Mumbai's own structures, drawn in the Daylines kit. Stylised after the
// real places (no names or brands on any sign). Each is registered in the
// asset catalogue, so it shows in ?gallery and can be placed by name.
//
// All coordinates are plan units: x, y on the ground, z up. The camera sees
// the +y and +x faces, so that's where the detail goes.

import * as THREE from 'three';
import * as P from '../../engine/props.js';
import { TRIM, IRON, GLASS, KIND, glassKind } from '../../engine/build.js';
import { PALETTE as C } from '../../engine/palette.js';
import { defineAsset } from '../../engine/assets.js';
import { DETAIL } from '../../engine/world.js';

const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---- Chhatrapati Shivaji Terminus–style station: Victorian Gothic ----------------------
// Footprint 6.2 x 3.8. Stone with red-brown banding, slate roofs, turrets with
// spires, three great arched entrances, a gabled centre with a rose window
// and clock, and the big ribbed dome with a statue on top.
export function cst(B, x, y, z) {
  const STONE = '#ead9b6', BAND = '#b9663f', LITE = '#f4ead6', ROOF = '#76808f', DOME = '#a9b9a6';
  const W = 6.2, D = 3.8, cx = x + W / 2;
  B.box(x - 0.12, y - 0.12, z, W + 0.24, D + 0.24, 0.14, '#d8c6a2');
  const z0 = z + 0.14;
  // Wings with steep slate roofs.
  for (const wx of [x, x + W - 1.9]) {
    const wy = y + 0.5, wd = D - 0.5, wh = 1.75;
    B.box(wx, wy, z0, 1.9, wd, wh, STONE);
    B.pilasters(wx, wy, z0, 1.9, wd, wh, BAND, 0.08);
    for (const zz of [0.58, 1.18]) B.band(wx, wy, z0 + zz, 1.9, wd, BAND, 0.05, 0.02);
    B.windows(wx, wy, z0, 1.9, wd, wh, { rowH: 0.58, colW: 0.38, ww: 0.13, wh: 0.3, arch: true, hood: 'arch', trim: LITE, ground: 0.1, top: 0.1 });
    B.cornice(wx, wy, z0 + wh - 0.08, 1.9, wd, LITE);
    B.gable(wx, wy, z0 + wh, 1.9, wd, 0.95, ROOF, STONE, 'y');
    B.disc('y', wx + 0.95, wy + wd, z0 + wh + 0.33, 0.13, LITE);
    B.withKind(glassKind(0.3), () => B.disc('y', wx + 0.95, wy + wd + 0.01, z0 + wh + 0.33, 0.1, GLASS));
  }
  // Turrets with spires on the visible corners.
  for (const [tx, ty] of [[x + 0.05, y + D - 0.05], [x + W - 0.05, y + D - 0.05], [x + W - 0.05, y + 0.55], [cx - 1.3, y + D - 0.05], [cx + 1.3, y + D - 0.05]]) {
    B.cyl(tx, ty, z0, 0.2, 2.3, STONE, 10);
    for (const zz of [0.6, 1.2, 1.8]) B.cyl(tx, ty, z0 + zz, 0.215, 0.05, BAND, 10);
    B.cyl(tx, ty, z0 + 2.3, 0.24, 0.07, LITE, 10);
    B.cone(tx, ty, z0 + 2.37, 0.2, 0.7, ROOF, 10);
    B.sphere(tx, ty, z0 + 3.08, 0.035, '#e2b64a', 6);
  }
  // Central block.
  const bx = cx - 1.3, by = y + 0.2, bw = 2.6, bd = D - 0.2, bh = 2.3;
  B.box(bx, by, z0, bw, bd, bh, STONE);
  for (const zz of [0.75, 1.45]) B.band(bx, by, z0 + zz, bw, bd, BAND, 0.05, 0.02);
  for (let i = 0; i < 3; i++) B.window('y', cx - 0.8 + i * 0.8, by + bd, z0 + 0.32, 0.34, 0.44, { arch: true, hood: 'arch', glass: '#3a3340', trim: LITE, sill: false, mullions: false, lightsAt: 0.02 });
  for (let i = 0; i < 4; i++) B.window('y', cx - 0.9 + i * 0.6, by + bd, z0 + 1.1, 0.16, 0.36, { arch: true, hood: 'tri', trim: LITE });
  B.clock('y', cx, by + bd, z0 + 1.8, 0.2);
  B.windows(bx, by, z0, bw, bd, bh, { faces: ['x'], rowH: 0.7, colW: 0.45, ww: 0.14, wh: 0.34, arch: true, hood: 'arch', trim: LITE, ground: 0.15 });
  B.cornice(bx, by, z0 + bh - 0.08, bw, bd, LITE);
  B.gable(bx, by + bd - 0.9, z0 + bh, bw, 0.9, 0.95, ROOF, STONE, 'y');
  B.disc('y', cx, by + bd, z0 + bh + 0.36, 0.22, LITE);
  B.withKind(glassKind(0.25), () => B.disc('y', cx, by + bd + 0.01, z0 + bh + 0.36, 0.17, GLASS));
  B.cyl(cx, by + bd - 0.05, z0 + bh + 0.95, 0.09, 0.3, LITE, 8);
  // Tower, octagonal drum, ribbed dome and statue.
  const tx = cx, ty = y + 1.45;
  B.box(tx - 0.75, ty - 0.75, z0 + bh, 1.5, 1.5, 0.75, STONE);
  B.windows(tx - 0.75, ty - 0.75, z0 + bh, 1.5, 1.5, 0.75, { rowH: 0.6, colW: 0.5, ww: 0.14, wh: 0.34, arch: true, trim: LITE, ground: 0.12 });
  B.band(tx - 0.75, ty - 0.75, z0 + bh + 0.7, 1.5, 1.5, BAND, 0.06, 0.04);
  B.cyl(tx, ty, z0 + bh + 0.76, 0.66, 0.38, STONE, 8);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; B.cyl(tx + Math.cos(a) * 0.68, ty + Math.sin(a) * 0.68, z0 + bh + 0.76, 0.05, 0.42, LITE, 6); }
  B.dome(tx, ty, z0 + bh + 1.14, 0.64, 0.95, DOME);
  B.ribs(tx, ty, z0 + bh + 1.14, 0.64, 0.95, LITE, 8);
  B.cyl(tx, ty, z0 + bh + 2.08, 0.1, 0.18, LITE, 8);
  B.cyl(tx, ty, z0 + bh + 2.26, 0.04, 0.2, '#8fa08f', 6);
  B.sphere(tx, ty, z0 + bh + 2.5, 0.05, '#8fa08f', 8);
  B.box(tx - 0.12, ty - 0.012, z0 + bh + 2.35, 0.24, 0.024, 0.03, '#8fa08f');
  // Steps up to the arches.
  for (let i = 0; i < 3; i++) B.box(bx + 0.2 - i * 0.1, by + bd + i * 0.12, z, bw - 0.4 + i * 0.2, 0.14, 0.14 - i * 0.045, '#e3d3b0');
}

// ---- Gateway of India–style arch: honey basalt, facing +x towards the sea ---------------
// Footprint 1.4 (x) by 3.0 (y).
export function gateway(B, x, y, z) {
  const S = '#d8b37c', T = '#c79c63', L = '#ecd3a4';
  B.box(x - 0.12, y - 0.12, z, 1.64, 3.24, 0.14, '#cfb68f');
  const z0 = z + 0.14;
  for (const py of [y, y + 1.95]) {
    B.box(x, py, z0, 1.4, 1.05, 1.7, S);
    for (const zz of [0.62, 1.24]) B.band(x, py, z0 + zz, 1.4, 1.05, T, 0.05, 0.03);
    B.window('x', py + 0.52, x + 1.4, z0 + 0.95, 0.22, 0.4, { arch: true, hood: 'arch', glass: '#b08d62', trim: L, mullions: false });
    B.window('x', py + 0.52, x + 1.4, z0 + 0.32, 0.16, 0.18, { arch: true, glass: '#b08d62', trim: L, mullions: false, sill: false });
    B.window('y', x + 0.7, py + 1.05, z0 + 0.95, 0.2, 0.36, { arch: true, hood: 'arch', glass: '#b08d62', trim: L, mullions: false });
  }
  // The great arch between the piers.
  B.box(x, y + 1.05, z0 + 1.25, 1.4, 0.9, 0.45, S);
  B.push(B.at(new THREE.TorusGeometry(0.45, 0.07, 8, 20, Math.PI).rotateY(Math.PI / 2), x + 1.42, y + 1.5, z0 + 0.8), L);
  for (const sy of [y + 1.05, y + 1.75]) B.box(x, sy, z0 + 0.95, 1.4, 0.2, 0.3, S);
  B.cornice(x, y, z0 + 1.62, 1.4, 3.0, L);
  // Four corner turrets with domes, and the low central dome.
  for (const [px, py] of [[x + 0.18, y + 0.18], [x + 1.22, y + 0.18], [x + 0.18, y + 2.82], [x + 1.22, y + 2.82]]) {
    B.cyl(px, py, z0 + 1.72, 0.16, 0.42, S, 8);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; B.cyl(px + Math.cos(a) * 0.15, py + Math.sin(a) * 0.15, z0 + 1.72, 0.022, 0.42, L, 5); }
    B.dome(px, py, z0 + 2.14, 0.18, 0.2, L);
    B.sphere(px, py, z0 + 2.36, 0.03, '#e2b64a', 6);
  }
  B.box(x + 0.32, y + 0.95, z0 + 1.72, 0.76, 1.1, 0.22, S);
  for (let u = y + 1.0; u < y + 2.0; u += 0.1) B.box(x + 1.08, u, z0 + 1.76, 0.02, 0.05, 0.14, L);
  B.dome(x + 0.7, y + 1.5, z0 + 1.94, 0.34, 0.2, L);
}

// ---- chawl: galleried tenement --------------------------------------------------------
// A gallery (shared balcony) runs the whole front at every floor, doors open
// onto it, laundry hangs over the railings. Returns the gallery floor heights.
export function chawl(B, r, { x, y, z, w, d, floors = 4, wall = '#9cc2e3' }) {
  const FH = 0.5, h = floors * FH + 0.1, LAUNDRY = ['#d9534f', '#e8c33a', '#3f7fae', '#f6f1e6', '#5e9a4a', '#e88fb4', '#7b5ea7'];
  B.box(x, y, z, w, d, h, wall);
  B.windows(x, y, z, w, d, h, { faces: ['x'], rowH: FH, colW: 0.45, ww: 0.12, wh: 0.18, ground: 0.12, top: 0.1, trim: '#f2ead8', mullions: false });
  const levels = [];
  for (let f = 0; f < floors; f++) {
    const zf = z + f * FH;
    levels.push(zf + (f ? 0.04 : 0));
    if (f > 0) {
      B.box(x - 0.03, y + d - 0.005, zf, w + 0.06, 0.26, 0.04, '#d8cbb3');
      for (let u = x + 0.02; u < x + w - 0.01; u += 0.09) B.box(u, y + d + 0.235, zf + 0.04, 0.012, 0.012, 0.17, IRON);
      B.box(x - 0.03, y + d + 0.23, zf + 0.2, w + 0.06, 0.02, 0.02, IRON);
      for (let u = x + 0.1; u < x + w - 0.15; u += 0.14 + r() * 0.25) if (r() < 0.55) B.box(u, y + d + 0.25, zf + 0.05, 0.08 + r() * 0.06, 0.01, 0.12 + r() * 0.05, pick(r, LAUNDRY));
    }
    for (let u = x + 0.25; u < x + w - 0.2; u += 0.55) {
      B.rel('y', u - 0.07, y + d - 0.005, zf + (f ? 0.04 : 0), 0.14, 0.03, 0.32, pick(r, ['#7a4a36', '#5f9c95', '#3f7fae', '#a8533f']));
      B.window('y', u + 0.2, y + d, zf + 0.27, 0.1, 0.13, { trim: '#f2ead8', mullions: false, sill: false });
    }
  }
  B.box(x - 0.03, y + d - 0.005, z + h - 0.02, w + 0.06, 0.28, 0.04, '#d8cbb3');
  B.band(x, y, z + h - 0.04, w, d, '#e9e0cf', 0.06, 0.03);
  // The building's name, painted on a board along the roof's front edge.
  const bw = Math.min(1.3, w * 0.55);
  B.box(x + w / 2 - bw / 2, y + d - 0.06, z + h, bw, 0.04, 0.24, '#f2ead8');
  B.text('y', x + w / 2, y + d - 0.02, z + h + 0.025, bw * 0.95, 0.19, pick(r, ['शांति निवास', 'साई कृपा', 'गणेश भवन', 'लक्ष्मी सदन', 'आशा निवास', 'जय हिंद चाल']), { bg: '#f2ead8', color: '#8a2a22' });
  P.waterTank(B, x + w * 0.2, y + d * 0.35, z + h + 0.02, 0.9);
  if (w > 2.5) P.waterTank(B, x + w * 0.7, y + d * 0.3, z + h + 0.02, 0.8);
  P.roofClutter(B, r, x + 0.1, y + 0.1, z + h + 0.02, w - 0.2, d - 0.2, 3);
  P.laundry(B, x + w * 0.35, y + d * 0.6, x + w * 0.6, y + d * 0.6, z + h + 0.02, r);
  return levels;
}

// ---- Art Deco apartment: rounded corner, eyebrow ledges, ribbon windows, ------------------
// portholes, a stepped crown and a vertical fin.
export function deco(B, r, { x, y, z, w, d, h, wall = '#f1e2c6', accent = '#5f9c95' }) {
  const R = Math.min(0.45, w * 0.22, d * 0.3), L = '#fbf6ec';
  B.box(x, y, z, w - R, d, h, wall);
  B.box(x + w - R, y, z, R, d - R, h, wall);
  B.push(B.at(new THREE.CylinderGeometry(R, R, h, 12, 1, false, 0, Math.PI / 2), x + w - R, y + d - R, z + h / 2), wall);
  const floors = Math.max(2, Math.floor((h - 0.2) / 0.5));
  for (let f = 1; f <= floors; f++) {
    const zf = z + 0.1 + f * ((h - 0.2) / floors) - 0.08;
    B.box(x - 0.04, y + d - 0.005, zf, w - R + 0.04, 0.09, 0.025, L);
    B.box(x + w - 0.005, y - 0.04, zf, 0.09, d - R + 0.04, 0.025, L);
    B.push(B.at(new THREE.CylinderGeometry(R + 0.085, R + 0.085, 0.025, 12, 1, false, 0, Math.PI / 2), x + w - R, y + d - R, zf + 0.0125), L);
    const zc = zf - 0.15;
    B.withKind(glassKind(), () => {
      B.box(x + 0.18, y + d - 0.005, zc - 0.08, w - R - 0.5, 0.035, 0.15, GLASS);
      B.box(x + w - 0.005, y + 0.18, zc - 0.08, 0.035, d - R - 0.4, 0.15, GLASS);
    });
    for (let u = x + 0.18 + 0.3; u < x + w - R - 0.32; u += 0.3) B.box(u, y + d + 0.02, zc - 0.08, 0.02, 0.02, 0.15, L);
  }
  // Vertical fin on the street face rising past the roofline.
  const fx = x + (w - R) * 0.35;
  B.box(fx - 0.07, y + d - 0.02, z + 0.25, 0.14, 0.12, h + 0.3, accent);
  for (let k = 0; k < 4; k++) B.box(fx - 0.09, y + d + 0.08, z + h - 0.15 + k * 0.1, 0.18, 0.02, 0.03, L);
  B.disc('y', x + 0.18, y + d, z + h - 0.25, 0.07, L);
  B.withKind(glassKind(), () => B.disc('y', x + 0.18, y + d + 0.01, z + h - 0.25, 0.05, GLASS));
  B.door('y', x + (w - R) * 0.72, y + d, z, { trim: L, doorColor: accent });
  // Stepped crown.
  B.box(x, y, z + h, w - R, d, 0.07, L);
  B.box(x + 0.2, y + 0.2, z + h + 0.07, w - R - 0.5, d - 0.4, 0.18, wall);
  B.box(x + 0.4, y + 0.35, z + h + 0.25, w - R - 0.9, d - 0.7, 0.1, L);
  if (r() < 0.6) P.roofGarden(B, r, x + 0.1, y + 0.1, z + h + 0.07, (w - R) * 0.45, d * 0.5);
}

// ---- Fort-district colonial building: a shaded arcade at street level, gothic ----------
// windows with hoods, wrought-iron balconies, a steep roof and a corner turret.
export function colonial(B, r, { x, y, z, w, d, h, wall = '#e2c9a0', roof = '#76808f' }) {
  const L = '#f4ead6', A = 0.32;
  B.box(x, y, z, w, d - A, 0.55, shadeHex(wall));
  B.box(x, y, z + 0.55, w, d, h - 0.55, wall);
  const n = Math.max(2, Math.round(w / 0.42));
  for (let i = 0; i <= n; i++) {
    const u = x + 0.04 + (i * (w - 0.08)) / n;
    B.cyl(u, y + d - 0.05, z, 0.04, 0.55, L, 8);
    if (i < n) {
      const s = (w - 0.08) / n;
      B.push(B.at(new THREE.TorusGeometry(s / 2, 0.025, 6, 12, Math.PI), u + s / 2, y + d - 0.03, z + 0.55 - s / 2 - 0.02), L);
    }
  }
  for (let i = 0; i < n; i++) { const u = x + 0.04 + ((i + 0.5) * (w - 0.08)) / n; B.withKind(glassKind(0.1 + r() * 0.2), () => B.box(u - 0.1, y + d - A - 0.005, z + 0.05, 0.2, 0.04, 0.32, GLASS)); }
  B.band(x, y, z + 0.55, w, d, L, 0.05, 0.03);
  B.windows(x, y, z + 0.6, w, d, h - 0.6, { rowH: 0.5, colW: 0.42, ww: 0.13, wh: 0.28, arch: true, hood: r() < 0.5 ? 'tri' : 'arch', trim: L, ground: 0.05, shutters: r() < 0.4 ? '#5f9c95' : undefined });
  if (h > 1.4) B.balcony('y', x + w * 0.15, x + w * 0.85, y + d, z + 0.62 + 0.5 * Math.floor((h - 1.1) / 0.5), L, IRON);
  B.cornice(x, y, z + h - 0.08, w, d, L);
  B.gable(x, y, z + h, w, d, 0.55, roof, wall, 'x');
  B.cyl(x + w - 0.05, y + d - 0.05, z + 0.55, 0.17, h - 0.4, wall, 10);
  B.cone(x + w - 0.05, y + d - 0.05, z + h + 0.15, 0.2, 0.55, roof, 10);
}

// ---- Irani café: corner café with big arched openings, a blank sign, ----------------------
// bentwood chairs and marble tables spilling onto the pavement.
export function irani(B, r, { x, y, z, w, d, h = 1.25, wall = '#efe3c8' }) {
  const G = '#2f6b4f', L = '#fbf6ec';
  B.box(x, y, z, w, d, h, wall);
  B.pilasters(x, y, z, w, d, h, L, 0.06);
  for (let u = x + 0.35; u < x + w - 0.2; u += 0.55) B.window('y', u, y + d, z + 0.3, 0.32, 0.42, { arch: true, glass: '#3a3340', trim: G, sill: false, mullions: false, lightsAt: 0.05 });
  for (let u = y + 0.35; u < y + d - 0.2; u += 0.55) B.window('x', u, x + w, z + 0.3, 0.32, 0.42, { arch: true, glass: '#3a3340', trim: G, sill: false, mullions: false, lightsAt: 0.05 });
  B.rel('y', x + w * 0.15, y + d - 0.005, z + 0.74, w * 0.7, 0.05, 0.14, '#c8372d');
  B.text('y', x + w / 2, y + d + 0.045, z + 0.74, w * 0.7, 0.14, 'ईरानी कैफ़े', { bg: '#c8372d', color: '#fbf7ee', glow: 0.5 });
  B.band(x, y, z + 0.9, w, d, L, 0.04, 0.03);
  B.windows(x, y, z + 0.92, w, d, h - 0.92, { ground: 0.04, rowH: 0.3, colW: 0.45, ww: 0.13, wh: 0.18, trim: L, shutters: G, mullions: false });
  B.cornice(x, y, z + h - 0.06, w, d, L);
  P.roofLights(B, x, y, z + h + 0.02, w, d);
  return [[x + w * 0.3, y + d + 0.45], [x + w * 0.75, y + d + 0.45], [x + w + 0.45, y + d * 0.4]];
}

// ---- street food carts --------------------------------------------------------------------
// kind: vadapav | panipuri | pavbhaji | juice | kulfi | bhutta. Each has a
// little canopy with a bulb that glows at night.
export function foodCart(B, x, y, z, kind = 'vadapav') {
  const body = { vadapav: '#e8c33a', panipuri: '#3f7fae', pavbhaji: '#d9534f', juice: '#5e9a4a', kulfi: '#c8372d', bhutta: '#b07d55' }[kind];
  B.box(x - 0.26, y - 0.15, z + 0.07, 0.52, 0.3, 0.2, body);
  B.box(x - 0.28, y - 0.17, z + 0.27, 0.56, 0.34, 0.025, '#b07d55');
  B.text('y', x, y + 0.15, z + 0.11, 0.46, 0.13, CART_WORDS[kind], { bg: '#f6f1e6', color: '#3a3340' });
  for (const dx of [-0.17, 0.17]) B.cyl(x + dx, y + 0.16, z, 0.065, 0.025, '#2b2527', 10);
  const top = z + 0.295;
  if (kind === 'vadapav') { B.cyl(x - 0.1, y, top, 0.1, 0.05, '#3a3340', 14); for (let i = 0; i < 6; i++) B.sphere(x + 0.08 + (i % 3) * 0.05, y - 0.04 + Math.floor(i / 3) * 0.06, top + 0.025, 0.025, '#d9a441', 6); }
  if (kind === 'panipuri') { B.withKind(glassKind(0.05), () => B.box(x - 0.18, y - 0.1, top, 0.22, 0.2, 0.12, '#cfe0ee')); for (let i = 0; i < 5; i++) B.sphere(x - 0.12 + i * 0.03, y, top + 0.03, 0.022, '#e8c79a', 6); B.cyl(x + 0.12, y, top, 0.06, 0.1, '#c86a4c', 10); }
  if (kind === 'pavbhaji') { B.cyl(x, y, top, 0.2, 0.02, '#2b2527', 18); B.cyl(x - 0.05, y, top + 0.02, 0.11, 0.025, '#c8372d', 14); B.box(x + 0.1, y - 0.06, top + 0.02, 0.08, 0.12, 0.03, '#efcf8f'); }
  if (kind === 'juice') { for (let i = 0; i < 8; i++) B.sphere(x - 0.18 + (i % 4) * 0.06, y - 0.05 + Math.floor(i / 4) * 0.07, top + 0.03, 0.03, i % 2 ? '#f29a3a' : '#9ccf5a', 6); B.cyl(x + 0.14, y, top, 0.04, 0.12, '#f6f1e6', 8); }
  if (kind === 'kulfi') { B.box(x - 0.2, y - 0.12, top, 0.4, 0.24, 0.1, '#f6f1e6'); B.cyl(x, y, top + 0.1, 0.06, 0.03, '#c8372d', 10); }
  if (kind === 'bhutta') { B.box(x - 0.14, y - 0.08, top, 0.28, 0.16, 0.06, '#3a3340'); B.withKind(KIND.lamp, () => B.box(x - 0.12, y - 0.06, top + 0.06, 0.24, 0.12, 0.005, '#ff7a3a')); for (let i = 0; i < 4; i++) B.push(B.at(new THREE.CapsuleGeometry(0.018, 0.08, 2, 6).rotateZ(Math.PI / 2), x - 0.06 + i * 0.04, y, top + 0.085), '#f2c14e'); }
  // Steam off the frying and the tawa; coal smoke off the corn.
  if (kind === 'vadapav') B.puff(x - 0.1, y, top + 0.06, { n: 3, size: 0.03, rise: 0.24 });
  if (kind === 'pavbhaji') B.puff(x - 0.05, y, top + 0.05, { n: 2, size: 0.03, rise: 0.24 });
  if (kind === 'bhutta') B.puff(x, y, top + 0.08, { n: 3, size: 0.028, rise: 0.24, color: '#c9c2b8', speed: 0.5 });
  // Canopy on two poles with a bulb.
  B.cyl(x - 0.24, y - 0.13, z + 0.27, 0.01, 0.38, IRON, 4); B.cyl(x + 0.24, y - 0.13, z + 0.27, 0.01, 0.38, IRON, 4);
  B.awning('y', x - 0.3, x + 0.3, y - 0.13, z + 0.68, 0.28, [body, '#f6f1e6'], 0.1);
  B.withKind(KIND.lamp, () => B.sphere(x, y, z + 0.6, 0.03, '#f4dc94', 8));
  B.lights.push([x, y, z + 0.6]);
}

// Plastic stools around a stall.
export function stools(B, r, x, y, z, n = 4) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = 0.35 + r() * 0.2, sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d;
    B.cyl(sx, sy, z, 0.045, 0.1, pick(r, ['#d9534f', '#3f7fae', '#5e9a4a', '#e8c33a']), 8);
    out.push([sx, sy, Math.cos(a), Math.sin(a)]);
  }
  return out;
}

// Concrete tetrapods piled against a sea wall.
export function tetrapods(B, r, pts, z = 0) {
  for (const [x, y] of pts) {
    const g = new THREE.TetrahedronGeometry(0.09 + r() * 0.03, 0).rotateY(r() * 6.28).rotateX(r() * 0.6);
    B.push(B.at(g, x, y, z + 0.05 + r() * 0.04), '#b9b3aa');
  }
}

// Small wayside shrine with a saffron flag.
export function shrine(B, x, y, z) {
  B.box(x - 0.2, y - 0.2, z, 0.4, 0.4, 0.08, '#e3d8c4');
  B.box(x - 0.15, y - 0.15, z + 0.08, 0.3, 0.3, 0.3, '#f6f1e6');
  B.window('y', x, y + 0.15, z + 0.2, 0.1, 0.16, { arch: true, glass: '#c86a4c', mullions: false, sill: false, lightsAt: 0.05 });
  B.pyramid(x - 0.15, y - 0.15, z + 0.38, 0.3, 0.3, 0.34, '#e8a33a');
  B.flag(x, y, z + 0.72, { h: 0.22, w: 0.15, fh: 0.1, colors: ['#f28c28'], tri: true });
}

// Haji Ali–style shrine on its islet: white hall, big dome, minarets.
export function hajiAli(B, cx, cy, z) {
  const W = '#f7f4ec', G = '#3f8f6b';
  B.box(cx - 0.7, cy - 0.7, z, 1.4, 1.4, 0.65, W);
  for (const f of ['y', 'x']) for (const u of [-0.4, 0, 0.4]) B.window(f, (f === 'y' ? cx : cy) + u, f === 'y' ? cy + 0.7 : cx + 0.7, z + 0.33, 0.14, 0.26, { arch: true, hood: 'arch', trim: G, glass: '#4c7a6a', mullions: false });
  B.cornice(cx - 0.7, cy - 0.7, z + 0.6, 1.4, 1.4, W);
  B.cyl(cx, cy, z + 0.67, 0.42, 0.22, W, 16);
  B.dome(cx, cy, z + 0.89, 0.44, 0.55, W);
  B.cyl(cx, cy, z + 1.44, 0.03, 0.2, '#e2b64a', 6); B.sphere(cx, cy, z + 1.66, 0.035, '#e2b64a', 6);
  for (const [dx, dy] of [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]]) {
    B.cyl(cx + dx, cy + dy, z, 0.08, 1.25, W, 10);
    for (const zz of [0.5, 0.95]) B.cyl(cx + dx, cy + dy, z + zz, 0.11, 0.04, W, 10);
    B.dome(cx + dx, cy + dy, z + 1.25, 0.09, 0.14, W);
    B.sphere(cx + dx, cy + dy, z + 1.4, 0.02, '#e2b64a', 6);
  }
  B.cyl(cx + 0.95, cy - 0.2, z, 0.1, 1.7, W, 10);
  for (const zz of [0.6, 1.2]) B.cyl(cx + 0.95, cy - 0.2, z + zz, 0.13, 0.05, W, 10);
  B.dome(cx + 0.95, cy - 0.2, z + 1.7, 0.11, 0.18, W);
  B.flag(cx + 0.95, cy - 0.2, z + 1.82, { h: 0.34, w: 0.24, fh: 0.15, colors: ['#3f8f4f'], tri: true });
  B.withKind(KIND.lamp, () => { for (const [dx, dy] of [[-0.75, 0.75], [0.75, 0.75], [0.75, -0.75]]) B.sphere(cx + dx, cy + dy, z + 1.3, 0.03, '#bfe8d0', 6); });
}

// Cable-stayed pylon of a sea bridge (Bandra–Worli style): an inverted Y with
// a fan of stays down to the deck on both sides along x.
export function seaLinkPylon(B, x, y, deckZ, h = 3.2) {
  const S = '#d9d4ca', CB = '#f2efe6';
  // An inverted-Y tower standing in the median: its legs splay along the
  // bridge (not across it), so both carriageways pass clear either side.
  for (const s of [-1, 1]) B.push(B.at(new THREE.CylinderGeometry(0.07, 0.1, deckZ + 0.9, 8).rotateZ(s * 0.2), x + s * 0.19, y, (deckZ + 0.9) / 2), S);
  B.cyl(x, y, deckZ + 0.85, 0.08, h - 0.85, S, 8);
  B.box(x - 0.1, y - 0.1, deckZ + h - 0.35, 0.2, 0.2, 0.35, S);
  for (let i = 1; i <= 8; i++) {
    const top = deckZ + h - 0.08 - i * 0.12;
    for (const s of [-1, 1]) {
      const dx = 0.55 + i * 0.42, len = Math.hypot(dx, top - deckZ), ang = Math.atan2(top - deckZ, dx);
      const g = new THREE.BoxGeometry(len, 0.012, 0.012).rotateZ(s > 0 ? -ang : ang);
      B.push(B.at(g, x + s * dx / 2, y, (top + deckZ) / 2), CB);
    }
  }
  B.withKind(KIND.lamp, () => B.sphere(x, y, deckZ + h + 0.04, 0.04, '#ff6b5a', 6));
}

// ---- Mumbai mid-rise: the everyday building of the city ---------------------------------
// Weathered concrete, window grills, chajjas (sunshade slabs), split-AC boxes,
// rolling shutters with stacked signboards at street level, a painted wall,
// black tanks and a blue tarp on the roof.
const MUMBAI_WALLS = ['#e9dfcc', '#f0e6d2', '#d9e4e6', '#efd9c6', '#e3e6d2', '#f2e2b6', '#d6dfe8'];
const SIGN_COLS = ['#d9534f', '#e8c33a', '#2f6fb3', '#2f6b4f', '#f28c28', '#c8372d', '#6e4a8a'];
// Shop signs in Hindi (Devanagari): everyday trades, no names or brands.
export const SHOP_WORDS = ['किराना', 'चाय', 'दवाखाना', 'मिठाई', 'होटल', 'कपड़े', 'मोबाइल', 'बेकरी', 'जनरल स्टोर', 'दर्ज़ी', 'जूते', 'फ़रसाण', 'मेडिकल', 'सैलून'];
const CART_WORDS = { vadapav: 'वड़ा पाव', panipuri: 'पानी पूरी', pavbhaji: 'पाव भाजी', juice: 'जूस', kulfi: 'कुल्फ़ी', bhutta: 'भुट्टा' };
export function mumbaiBlock(B, r, { x, y, z, w, d, h, wall }) {
  wall = wall ?? pick(r, MUMBAI_WALLS);
  const stain = shadeHex(wall, 0.86), L = '#f6f1e6', SH = 0.5, FH = 0.42;
  B.box(x, y, z, w, d, h, wall);
  // Weathering: dark streaks running down from the roofline.
  for (let u = x + 0.15; u < x + w - 0.1; u += 0.35 + r() * 0.4) B.rel('y', u, y + d - 0.004, z + h - 0.5 - r() * 0.6, 0.05 + r() * 0.05, 0.008, 0.4 + r() * 0.5, stain);
  // Street level: shops behind rolling shutters, signs stacked above.
  const shops = Math.max(1, Math.round(w / 0.75));
  for (let i = 0; i < shops; i++) {
    const u0 = x + 0.05 + (i * (w - 0.1)) / shops, sw = (w - 0.1) / shops - 0.06, up = r() < 0.7;
    B.rel('y', u0, y + d - 0.005, z, sw, 0.03, SH - 0.08, '#3a3340');
    if (up) { B.withKind(glassKind(0.03 + r() * 0.1), () => B.rel('y', u0 + 0.03, y + d - 0.002, z, sw - 0.06, 0.03, SH - 0.14, '#5d6d88')); B.rel('y', u0, y + d, z + SH - 0.2, sw, 0.04, 0.1, '#9a948c'); }
    else for (let k = 0; k < 6; k++) B.rel('y', u0, y + d, z + 0.02 + k * 0.06, sw, 0.035, 0.035, k % 2 ? '#a9a39a' : '#8f8a82');
    const sc = pick(r, SIGN_COLS);
    B.rel('y', u0, y + d - 0.005, z + SH - 0.06, sw, 0.06, 0.12, sc);
    B.text('y', u0 + sw / 2, y + d + 0.055, z + SH - 0.055, sw * 0.96, 0.11, pick(r, SHOP_WORDS), { bg: sc, color: '#fbf7ee', glow: 0.5 });
    if (r() < 0.5) { B.rel('y', u0 + sw - 0.04, y + d, z + SH + 0.05, 0.03, 0.18, 0.28, pick(r, SIGN_COLS)); }
  }
  B.rel('y', x - 0.03, y + d - 0.005, z + SH + 0.0, w + 0.06, 0.04, 0.03, stain);   // a slim ledge, so the shop signs below it show
  // Upper floors: windows with grill cages, chajjas, AC units.
  const floors = Math.max(1, Math.floor((h - SH - 0.1) / FH));
  const win = (face, a, b, zc) => {
    B.window(face, a, b, zc, 0.15, 0.2, { trim: L, sill: false, mullions: false });
    B.rel(face, a - 0.12, b - 0.005, zc + 0.14, 0.24, 0.11, 0.025, stain);                 // chajja
    if (r() < 0.6) {                                                                     // grill cage
      const c = r() < 0.5 ? '#3a3340' : '#2f6b4f';
      B.rel(face, a - 0.1, b, zc - 0.13, 0.2, 0.1, 0.018, c);
      B.rel(face, a - 0.1, b, zc + 0.11, 0.2, 0.1, 0.015, c);
      for (const k of [-0.1, -0.035, 0.035, 0.09]) B.rel(face, a + k, b + 0.085, zc - 0.12, 0.012, 0.012, 0.23, c);
      if (r() < 0.4) B.rel(face, a - 0.08, b + 0.02, zc - 0.12, 0.16, 0.07, 0.05, '#c86a4c');
    } else if (r() < 0.5) {                                                             // split AC
      B.rel(face, a - 0.09, b, zc - 0.2, 0.18, 0.07, 0.09, '#eeeae2');
      B.rel(face, a - 0.06, b + 0.07, zc - 0.19, 0.07, 0.004, 0.07, '#b9b3aa');
    }
  };
  for (let f = 0; f < floors; f++) {
    const zc = z + SH + 0.1 + (f + 0.5) * FH;
    for (let u = x + 0.3; u < x + w - 0.2; u += 0.48) win('y', u, y + d, zc);
    for (let u = y + 0.3; u < y + d - 0.2; u += 0.48) win('x', u, x + w, zc);
  }
  // Painted wall: a blank mural block on the side.
  if (r() < 0.4 && d > 1.1) B.rel('x', y + 0.2, x + w - 0.003, z + h - 0.75, d - 0.4, 0.008, 0.45, pick(r, SIGN_COLS));
  // Roof: parapet, black tanks, a blue tarp, a dish, maybe a hoarding.
  B.band(x, y, z + h - 0.03, w, d, stain, 0.06, 0.02);
  blackTankAt(B, x + w * 0.25, y + d * 0.35, z + h + 0.03);
  if (w > 1.4) blackTankAt(B, x + w * 0.45, y + d * 0.3, z + h + 0.03);
  if (r() < 0.6) B.push(B.at(new THREE.BoxGeometry(w * 0.35, 0.02, d * 0.4).rotateZ(0.18), x + w * 0.7, y + d * 0.35, z + h + 0.12), '#2f6fb3');
  P.roofClutter(B, r, x + 0.1, y + d * 0.55, z + h + 0.03, w - 0.2, d * 0.35, 2);
  if (r() < 0.35 && w > 1.3) hoarding(B, r, x + 0.15, y + d * 0.62, z + h + 0.03, Math.min(1.1, w * 0.6));
}
function blackTankAt(B, x, y, z) { P.blackTank(B, x, y, z, 1); }

// Rooftop hoarding: a big blank billboard (abstract art, no text) on a steel
// frame, floodlit at night.
export function hoarding(B, r, x, y, z, w = 1.2, face = 'y') {
  const h = w * 0.45, cols = SIGN_COLS;
  const legs = face === 'y' ? [[x + 0.1, y], [x + w - 0.1, y]] : [[x, y + 0.1], [x, y + w - 0.1]];
  for (const [lx, ly] of legs) B.box(lx - 0.02, ly - 0.02, z, 0.04, 0.04, 0.35, IRON);
  const R = (u, v, zz, du, dv, dz, c) => (face === 'y' ? B.box(x + u, y + v, zz, du, dv, dz, c) : B.box(x + v, y + u, zz, dv, du, dz, c));
  R(0, 0, z + 0.35, w, 0.05, h, '#f6f1e6');
  const bg = pick(r, cols); R(0.04, 0.05, z + 0.39, w - 0.08, 0.008, h - 0.08, bg);
  R(0.08, 0.058, z + 0.39 + h * 0.62, w * 0.18, 0.008, h * 0.22, pick(r, cols.filter(c => c !== bg)));
  // A slogan in Hindi (no brands): letters painted on the board.
  const slogan = pick(r, ['मुंबई मेरी जान', 'स्वागत है', 'पानी बचाओ', 'चाय पियो, मस्त जियो', 'हँसते रहो', 'शुभ यात्रा']);
  if (face === 'y') B.text('y', x + w / 2, y + 0.058, z + 0.39 + h * 0.12, w * 0.84, h * 0.42, slogan, { color: '#fbf7ee', glow: 0.5 });
  else B.text('x', y + w / 2, x + 0.058, z + 0.39 + h * 0.12, w * 0.84, h * 0.42, slogan, { color: '#fbf7ee', glow: 0.5 });
  B.withKind(KIND.lamp, () => R(0.05, 0.12, z + 0.33, w - 0.1, 0.03, 0.025, '#f4dc94'));
}

// Kabutar khana: a little railed platform where people feed the pigeons.
export function kabutarKhana(B, x, y, z) {
  B.cyl(x, y, z, 0.6, 0.06, '#e3d8c4', 20);
  B.flat(Array.from({ length: 20 }, (_, i) => [x + Math.cos(i / 20 * 6.283) * 0.5, y + Math.sin(i / 20 * 6.283) * 0.5]), z + 0.064, '#e8d39a');
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; B.cyl(x + Math.cos(a) * 0.58, y + Math.sin(a) * 0.58, z + 0.06, 0.008, 0.12, IRON, 4); }
  B.cyl(x, y, z + 0.06, 0.05, 0.55, '#efe6d4', 8);
  B.pyramid(x - 0.2, y - 0.2, z + 0.6, 0.4, 0.4, 0.16, '#2f6b4f');
}

// ---- Rajabai-style clock tower: a tall Gothic tower in stages -------------------------------
// Footprint 1.1 x 1.1, about 5.8 tall: buttressed base, a stage of niches,
// clock faces, an open octagonal lantern and a slender spire with pinnacles.
export function rajabai(B, x, y, z) {
  const S = '#e6d3a8', T = '#c9a86e', L = '#f4ead6', R = '#8f8a7c', cx = x + 0.55, cy = y + 0.55;
  const stage = (inset, z0, h, fn) => { const w = 1.1 - inset * 2; B.box(x + inset, y + inset, z0, w, w, h, S); B.band(x + inset, y + inset, z0 + h - 0.05, w, w, T, 0.06, 0.04); if (fn) fn(x + inset, y + inset, w); for (const [px, py] of [[x + inset, y + inset + w], [x + inset + w, y + inset + w], [x + inset + w, y + inset]]) { B.cyl(px, py, z0 + h, 0.05, 0.12, S, 6); B.cone(px, py, z0 + h + 0.12, 0.06, 0.24, R, 6); } };
  B.box(x - 0.15, y - 0.15, z, 1.4, 1.4, 0.18, '#d8c6a2');
  stage(0, z + 0.18, 1.6, (sx, sy, w) => { for (const f of ['y', 'x']) { B.window(f, (f === 'y' ? sx : sy) + w / 2, f === 'y' ? sy + w : sx + w, z + 0.6, 0.3, 0.5, { arch: true, hood: 'tri', trim: L, glass: '#3a3340', mullions: false, lightsAt: 0.05 }); B.window(f, (f === 'y' ? sx : sy) + w / 2, f === 'y' ? sy + w : sx + w, z + 1.3, 0.18, 0.34, { arch: true, hood: 'tri', trim: L }); } B.pilasters(sx, sy, z + 0.18, w, w, 1.6, T, 0.09); });
  stage(0.08, z + 1.78, 1.3, (sx, sy, w) => { for (const f of ['y', 'x']) for (const u of [-0.25, 0, 0.25]) B.window(f, (f === 'y' ? sx : sy) + w / 2 + u, f === 'y' ? sy + w : sx + w, z + 2.35, 0.1, 0.5, { arch: true, trim: L, glass: '#b08d62', mullions: false, sill: false }); });
  stage(0.14, z + 3.08, 0.8, (sx, sy, w) => { B.clock('y', sx + w / 2, sy + w, z + 3.45, 0.24); B.clock('x', sy + w / 2, sx + w, z + 3.45, 0.24); });
  B.cyl(cx, cy, z + 3.88, 0.34, 0.6, S, 8);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; B.cyl(cx + Math.cos(a) * 0.35, cy + Math.sin(a) * 0.35, z + 3.88, 0.035, 0.6, L, 6); }
  B.cyl(cx, cy, z + 3.92, 0.26, 0.5, '#3a3340', 8);
  B.cyl(cx, cy, z + 4.48, 0.38, 0.06, T, 8);
  B.cone(cx, cy, z + 4.54, 0.34, 1.25, R, 8);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; B.cone(cx + Math.cos(a) * 0.36, cy + Math.sin(a) * 0.36, z + 4.54, 0.04, 0.3, R, 5); }
  B.sphere(cx, cy, z + 5.82, 0.04, '#e2b64a', 6);
  B.withKind(KIND.lamp, () => { B.disc('y', cx, cy + 0.42, z + 3.45, 0.2, '#fff3c4', 0.012); B.disc('x', cy, cx + 0.42, z + 3.45, 0.2, '#fff3c4', 0.012); });
}

// ---- Gothic university / high-court front: long, steep-roofed, banded ------------------------
export function gothicHall(B, r, { x, y, z, w, d, h = 2.1 }) {
  const S = '#e6d3a8', T = '#b9663f', L = '#f4ead6', R = '#76808f';
  B.box(x, y, z, w, d, h, S);
  for (const zz of [0.55, 1.25]) B.band(x, y, z + zz, w, d, T, 0.04, 0.02);
  B.windows(x, y, z, w, d, h, { rowH: 0.62, colW: 0.4, ww: 0.13, wh: 0.34, arch: true, hood: 'tri', trim: L, ground: 0.12, top: 0.12 });
  B.cornice(x, y, z + h - 0.08, w, d, L);
  B.gable(x, y, z + h, w, d, 0.75, R, S, 'x');
  for (let u = x + 0.5; u < x + w - 0.3; u += 1.0) { B.box(u - 0.17, y + d - 0.35, z + h, 0.34, 0.3, 0.35, S); B.gable(u - 0.17, y + d - 0.35, z + h + 0.35, 0.34, 0.3, 0.22, R, S, 'y'); B.window('y', u, y + d - 0.05, z + h + 0.17, 0.1, 0.16, { arch: true, trim: L, sill: false }); }
  for (const [px, py] of [[x + 0.05, y + d - 0.05], [x + w - 0.05, y + d - 0.05], [x + w - 0.05, y + 0.05]]) { B.cyl(px, py, z, 0.16, h + 0.4, S, 8); B.cone(px, py, z + h + 0.4, 0.17, 0.55, R, 8); }
  B.window('y', x + w / 2, y + d, z + 0.3, 0.32, 0.46, { arch: true, hood: 'arch', glass: '#3a3340', trim: L, mullions: false, lightsAt: 0.04 });
}

// ---- Taj-style palace hotel: big red dome, corner domes, arcaded floors ----------------------
export function tajHotel(B, x, y, z, w = 3.2, d = 2.8, h = 2.9) {
  const S = '#efe3c8', T = '#c86a4c', L = '#fbf6ec', DOME = '#c8372d';
  B.box(x, y, z, w, d, h, S);
  B.pilasters(x, y, z, w, d, h, T, 0.09);
  for (let f = 1; f < 5; f++) B.band(x, y, z + f * (h / 5), w, d, T, 0.03, 0.02);
  B.windows(x, y, z, w, d, h, { rowH: h / 5, colW: 0.36, ww: 0.13, wh: 0.26, arch: true, hood: 'arch', trim: L, ground: 0.1, top: 0.08 });
  for (let f = 1; f < 5; f += 2) { B.balcony('y', x + w * 0.1, x + w * 0.9, y + d, z + f * (h / 5) + 0.03, L, '#3a3340'); B.balcony('x', y + d * 0.1, y + d * 0.9, x + w, z + f * (h / 5) + 0.03, L, '#3a3340'); }
  B.cornice(x, y, z + h - 0.08, w, d, L);
  const cx = x + w / 2, cy = y + d / 2;
  B.cyl(cx, cy, z + h, 0.7, 0.4, S, 16);
  B.dome(cx, cy, z + h + 0.4, 0.72, 0.85, DOME);
  B.ribs(cx, cy, z + h + 0.4, 0.72, 0.85, '#f2c14e', 10);
  B.cyl(cx, cy, z + h + 1.23, 0.1, 0.15, L, 8); B.sphere(cx, cy, z + h + 1.43, 0.06, '#e2b64a', 8);
  for (const [px, py] of [[x + 0.25, y + 0.25], [x + w - 0.25, y + 0.25], [x + 0.25, y + d - 0.25], [x + w - 0.25, y + d - 0.25]]) {
    B.cyl(px, py, z + h, 0.24, 0.35, S, 10);
    B.dome(px, py, z + h + 0.35, 0.26, 0.32, DOME);
    B.sphere(px, py, z + h + 0.7, 0.04, '#e2b64a', 6);
  }
  P.roofLights(B, x, y, z + h, w, d);
}

// ---- skyline tower: tall residential / office tower ------------------------------------------
// Ribbon glass that lights up at night, balcony slabs, a fin, a crown and mast.
export function skyTower(B, r, { x, y, z, w, d, h, wall = '#e9e7e1', glass = '#7fa6cf', accent = '#2f6fb3', balconies = true }) {
  B.box(x - 0.15, y - 0.15, z, w + 0.3, d + 0.3, 0.5, '#dcd7cc');
  B.withKind(glassKind(0.02), () => { B.box(x - 0.15, y + d + 0.149, z + 0.06, w + 0.3, 0.02, 0.34, GLASS); B.box(x + w + 0.149, y - 0.15, z + 0.06, 0.02, d + 0.3, 0.34, GLASS); });
  B.box(x, y, z + 0.5, w, d, h - 0.5, wall);
  let f = 0;
  for (let zb = z + 0.62; zb < z + h - 0.45; zb += 0.36, f++) {
    B.withKind(glassKind(r()), () => { B.box(x + 0.06, y + d - 0.004, zb, w - 0.12, 0.03, 0.2, glass); });
    B.withKind(glassKind(r()), () => { B.box(x + w - 0.004, y + 0.06, zb, 0.03, d - 0.12, 0.2, glass); });
    if (balconies && f % 2 === 0) { B.box(x + w * 0.15, y + d, zb - 0.05, w * 0.55, 0.14, 0.03, '#f6f4ee'); B.box(x + w * 0.15, y + d + 0.13, zb - 0.02, w * 0.55, 0.012, 0.09, '#cfe0ee'); B.box(x + w, y + d * 0.2, zb - 0.05, 0.14, d * 0.5, 0.03, '#f6f4ee'); }
  }
  B.box(x + w * 0.82, y + d - 0.02, z + 0.5, 0.1, 0.1, h - 0.3, accent);
  B.box(x + w - 0.02, y + d * 0.15, z + 0.5, 0.1, 0.1, h - 0.3, accent);
  B.box(x + 0.12, y + 0.12, z + h, w - 0.24, d - 0.24, 0.35, wall);
  B.box(x + 0.25, y + 0.25, z + h + 0.35, w - 0.5, d - 0.5, 0.15, accent);
  B.cyl(x + w / 2, y + d / 2, z + h + 0.5, 0.03, 0.9, '#3a3340', 6);
  B.withKind(KIND.lamp, () => B.sphere(x + w / 2, y + d / 2, z + h + 1.42, 0.05, '#ff5a4a', 6));
}

// ---- Siddhivinayak-style temple: white marble, golden domes, saffron flags -------------------
export function temple(B, x, y, z) {
  const M = '#f6f2ea', G = '#e2b64a', T = '#c86a4c';
  B.box(x - 0.15, y - 0.15, z, 3.3, 3.3, 0.18, '#e3d8c4');
  B.box(x, y, z + 0.18, 3.0, 3.0, 1.05, M);
  B.pilasters(x, y, z + 0.18, 3.0, 3.0, 1.05, G, 0.08);
  for (const f of ['y', 'x']) for (const u of [0.6, 1.5, 2.4]) B.window(f, (f === 'y' ? x : y) + u, f === 'y' ? y + 3.0 : x + 3.0, z + 0.62, 0.32, 0.5, { arch: true, hood: 'arch', trim: G, glass: '#c86a4c', mullions: false, lightsAt: 0.05 });
  B.cornice(x, y, z + 1.15, 3.0, 3.0, G);
  B.box(x + 0.5, y + 0.5, z + 1.23, 2.0, 2.0, 0.5, M);
  B.band(x + 0.5, y + 0.5, z + 1.68, 2.0, 2.0, G, 0.05, 0.04);
  const cx = x + 1.5, cy = y + 1.5;
  B.cyl(cx, cy, z + 1.73, 0.72, 0.3, M, 16);
  B.dome(cx, cy, z + 2.03, 0.75, 1.05, G);
  B.ribs(cx, cy, z + 2.03, 0.75, 1.05, '#c99a2e', 12);
  B.cyl(cx, cy, z + 3.05, 0.1, 0.12, G, 8); B.sphere(cx, cy, z + 3.25, 0.09, G, 8); B.cone(cx, cy, z + 3.32, 0.05, 0.2, G, 8);
  for (const [px, py] of [[x + 0.7, y + 0.7], [x + 2.3, y + 0.7], [x + 0.7, y + 2.3], [x + 2.3, y + 2.3]]) { B.cyl(px, py, z + 1.73, 0.2, 0.18, M, 10); B.dome(px, py, z + 1.91, 0.22, 0.34, G); B.sphere(px, py, z + 2.27, 0.035, G, 6); }
  for (const [px, py] of [[x + 0.15, y + 2.85], [x + 2.85, y + 2.85], [x + 2.85, y + 0.15]]) { B.flag(px, py, z + 1.23, { h: 1.12, w: 0.27, fh: 0.17, colors: ['#f28c28'], tri: true }); }
  B.withKind(KIND.lamp, () => { for (let i = 0; i < 10; i++) B.sphere(x + 0.15 + i * 0.3, y + 3.03, z + 1.18, 0.025, '#ffd27a', 6); });
  void T;
}

// Marigold / garland stall.
export function flowerStall(B, r, x, y, z) {
  B.box(x - 0.3, y - 0.18, z, 0.6, 0.36, 0.2, '#b07d55');
  for (let i = 0; i < 12; i++) B.ico(x - 0.24 + (i % 6) * 0.095, y - 0.1 + Math.floor(i / 6) * 0.16, z + 0.24, 0.05, ['#f28c28', '#f2c14e', '#d9534f', '#f6f1e6'][Math.floor(r() * 4)], 1);
  for (let i = 0; i < 4; i++) B.push(B.at(new THREE.TorusGeometry(0.07, 0.02, 4, 10, Math.PI).rotateZ(Math.PI), x - 0.2 + i * 0.13, y + 0.19, z + 0.42), i % 2 ? '#f28c28' : '#f2c14e');
  B.cyl(x - 0.28, y + 0.16, z, 0.01, 0.5, IRON, 4); B.cyl(x + 0.28, y + 0.16, z, 0.01, 0.5, IRON, 4);
  B.box(x - 0.32, y + 0.12, z + 0.48, 0.64, 0.08, 0.02, '#c86a4c');
  B.text('y', x, y + 0.2, z + 0.5, 0.42, 0.11, pick(r, ['फूल', 'फूल माला', 'गजरा']), { bg: '#c86a4c', color: '#fbf7ee' });
}

// Banganga-style tank: a sunken square of water ringed by stone steps that
// drop in terraces, with lamp pillars (deepstambh) at the corners. (x, y) is
// the hole's corner; the floor is at zFloor, the surrounding ground at zTop.
export function bangangaTank(B, t, x, y, zFloor, zTop, w = 3.4, d = 3.0) {
  const S = '#d9cbb0', D = '#c4b494', ring = 0.2, n = 4;
  for (let i = 0; i < n; i++) {
    const ix = x + i * ring, iy = y + i * ring, iw = w - i * ring * 2, id = d - i * ring * 2, top = zTop - (i + 1) * ((zTop - zFloor) / (n + 1)), c = i % 2 ? S : D;
    B.box(ix, iy, zFloor, iw, ring, top - zFloor, c); B.box(ix, iy + id - ring, zFloor, iw, ring, top - zFloor, c);
    B.box(ix, iy + ring, zFloor, ring, id - ring * 2, top - zFloor, c); B.box(ix + iw - ring, iy + ring, zFloor, ring, id - ring * 2, top - zFloor, c);
  }
  t.W.flat([[x + n * ring, y + n * ring], [x + w - n * ring, y + n * ring], [x + w - n * ring, y + d - n * ring], [x + n * ring, y + d - n * ring]], zFloor + 0.04, '#000');
  for (const [px, py] of [[x - 0.25, y + d + 0.25], [x + w + 0.25, y - 0.25], [x + w + 0.25, y + d + 0.25]]) {
    B.cyl(px, py, zTop, 0.12, 0.9, '#efe6d4', 8);
    for (let k = 0; k < 6; k++) { B.cyl(px, py, zTop + 0.12 + k * 0.13, 0.17, 0.025, '#d8c6a2', 8); B.withKind(KIND.lamp, () => { for (let a = 0; a < 6; a++) B.sphere(px + Math.cos(a) * 0.16, py + Math.sin(a) * 0.16, zTop + 0.16 + k * 0.13, 0.018, '#ffd27a', 4); }); }
  }
}

// ---- registrations ----------------------------------------------------------------------
const detail = fn => (t, x, y, o) => t.B.scaled(x, y, o.z, DETAIL, () => fn(t.B, o.r, { ...o, x, y, w: o.w / DETAIL, d: o.d / DETAIL, h: (o.h ?? 2) / DETAIL }));
defineAsset('mumbai.cst', { tags: ['landmark', 'mumbai'], size: [6.2, 3.8], build: (t, x, y, o) => cst(t.B, x, y, o.z) });
defineAsset('mumbai.gateway', { tags: ['landmark', 'mumbai'], size: [1.4, 3.0], build: (t, x, y, o) => gateway(t.B, x, y, o.z) });
defineAsset('mumbai.hajiAli', { tags: ['landmark', 'mumbai'], size: [2.2, 2.0], build: (t, x, y, o) => hajiAli(t.B, x + 1.0, y + 1.0, o.z) });
defineAsset('mumbai.chawl', { tags: ['building', 'mumbai'], size: [3.0, 1.5], build: (t, x, y, o) => chawl(t.B, o.r, { x, y, z: o.z, w: o.w, d: o.d, floors: o.floors ?? 4, wall: o.wall ?? pick(o.r, ['#9cc2e3', '#a9d4b3', '#f2d3a8', '#e8b48f']) }) });
defineAsset('mumbai.deco', { tags: ['building', 'mumbai'], size: [2.4, 1.7], build: detail((B, r, o) => deco(B, r, { ...o, h: o.h, wall: o.wall ?? pick(r, ['#f1e2c6', '#cfe3d0', '#f0cfc4', '#cfe0ee']), accent: pick(r, ['#5f9c95', '#d9534f', '#3f7fae']) })) });
defineAsset('mumbai.colonial', { tags: ['building', 'mumbai'], size: [2.4, 1.6], build: detail((B, r, o) => colonial(B, r, { ...o, wall: o.wall ?? pick(r, ['#e2c9a0', '#d9b98e', '#eadcc0']) })) });
defineAsset('mumbai.irani', { tags: ['building', 'mumbai'], size: [2.0, 1.6], build: (t, x, y, o) => irani(t.B, o.r, { x, y, z: o.z, w: o.w, d: o.d }) });
for (const k of ['vadapav', 'panipuri', 'pavbhaji', 'juice', 'kulfi', 'bhutta']) defineAsset(`mumbai.cart.${k}`, { tags: ['street', 'mumbai', 'food'], size: [0.6, 0.35], build: (t, x, y, o) => foodCart(t.B, x + 0.3, y + 0.17, o.z, k) });
defineAsset('mumbai.block', { tags: ['building', 'mumbai'], size: [2.2, 1.6], build: detail((B, r, o) => mumbaiBlock(B, r, o)) });
defineAsset('mumbai.hoarding', { tags: ['street', 'mumbai'], size: [1.2, 0.2], build: (t, x, y, o) => hoarding(t.B, o.r, x, y, o.z) });
defineAsset('mumbai.kabutarKhana', { tags: ['street', 'mumbai'], size: [1.2, 1.2], build: (t, x, y, o) => kabutarKhana(t.B, x + 0.6, y + 0.6, o.z) });
defineAsset('mumbai.rajabai', { tags: ['landmark', 'mumbai'], size: [1.1, 1.1], build: (t, x, y, o) => rajabai(t.B, x, y, o.z) });
defineAsset('mumbai.gothicHall', { tags: ['landmark', 'mumbai'], size: [4.4, 1.8], build: (t, x, y, o) => gothicHall(t.B, o.r, { x, y, z: o.z, w: o.w, d: o.d }) });
defineAsset('mumbai.taj', { tags: ['landmark', 'mumbai'], size: [3.2, 2.8], build: (t, x, y, o) => tajHotel(t.B, x, y, o.z, o.w, o.d) });
defineAsset('mumbai.skyTower', { tags: ['building', 'mumbai'], size: [1.8, 1.8], build: (t, x, y, o) => skyTower(t.B, o.r, { x, y, z: o.z, w: o.w, d: o.d, h: o.h ?? 6 }) });
defineAsset('mumbai.temple', { tags: ['landmark', 'mumbai'], size: [3.0, 3.0], build: (t, x, y, o) => temple(t.B, x, y, o.z) });
defineAsset('mumbai.flowerStall', { tags: ['street', 'mumbai'], size: [0.6, 0.4], build: (t, x, y, o) => flowerStall(t.B, o.r, x + 0.3, y + 0.2, o.z) });
defineAsset('mumbai.shrine', { tags: ['street', 'mumbai'], size: [0.4, 0.4], build: (t, x, y, o) => shrine(t.B, x + 0.2, y + 0.2, o.z) });

function shadeHex(hex, f = 0.9) {
  const n = parseInt(hex.slice(1), 16);
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v * f).toString(16).padStart(2, '0')).join('');
}
