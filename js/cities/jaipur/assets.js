// Jaipur's own structures, drawn in the Daylines kit: the Pink City's
// terracotta-pink walls outlined in white, Rajput domes and chhatris,
// projecting jharokha windows and crenellated parapets. Stylised after the
// real places, with no names or brands on any sign. Each is registered in the
// asset catalogue, so it shows in ?gallery and can be placed by name.
//
// Plan units: x, y on the ground, z up. The camera sees the +y and +x faces.

import * as THREE from 'three';
import * as P from '../../engine/props.js';
import { KIND, glassKind, GLASS } from '../../engine/build.js';
import { defineAsset } from '../../engine/assets.js';
import { DETAIL } from '../../engine/world.js';

export const PINK = '#e59a85', PINK_D = '#cd7f6b', PINK_L = '#f0b49f', WHITE = '#f8eee0';
export const OCHRE = '#e4b86f', OCHRE_D = '#c99a55', RED = '#c4673f', MARBLE = '#f6f2ea', GOLD = '#e2b64a';
const JALI = '#7a4f4c', SHUT = '#4f9a95';
const pick = (r, a) => a[Math.floor(r() * a.length)];
// Shop words for the boards, in Hindi.
const SHOP_WORDS = ['कपड़ा', 'चूड़ी', 'जूती', 'मिठाई', 'साड़ी', 'लस्सी', 'पान', 'बंधेज', 'रज़ाई', 'चाँदी', 'इत्र', 'किराना'];
const BOARDS = ['#2f6fb3', '#c8372d', '#3f7d4f', '#7b5ea7', '#b5651d'];
const STALL_WORDS = { cloth: 'कपड़ा', bangles: 'चूड़ियाँ', pottery: 'ब्लू पॉटरी', mojari: 'मोजड़ी' };
const at = (face, u, v) => (face === 'y' ? [u, v] : [v, u]);

// ---- small parts ---------------------------------------------------------------------------
// Chhatri: an open domed pavilion on four slim posts. s scales it.
export function chhatri(B, x, y, z, s = 1, col = PINK, dome = PINK_L) {
  const r = 0.2 * s, h = 0.3 * s;
  B.box(x - r - 0.03 * s, y - r - 0.03 * s, z, 2 * r + 0.06 * s, 2 * r + 0.06 * s, 0.05 * s, col);
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(x + dx * r * 0.78, y + dy * r * 0.78, z + 0.05 * s, 0.026 * s, h, WHITE, 6);
  B.box(x - r - 0.05 * s, y - r - 0.05 * s, z + 0.05 * s + h, 2 * r + 0.1 * s, 2 * r + 0.1 * s, 0.04 * s, col);
  B.dome(x, y, z + 0.09 * s + h, r * 0.95, r * 1.05, dome);
  B.cone(x, y, z + 0.09 * s + h + r * 1.0, 0.03 * s, 0.12 * s, GOLD, 6);
}

// Jharokha: a projecting balcony window with arched jali openings, a little
// dome and a bracket. On face 'y' (wall plane y = b) or 'x'.
export function jharokha(B, face, a, b, zc, w = 0.3, col = PINK, trim = WHITE) {
  const out = 0.13, h = w * 1.05;
  B.rel(face, a - w / 2 + 0.03, b - 0.005, zc - h / 2 - 0.12, w - 0.06, out * 0.7, 0.08, col);          // bracket
  B.rel(face, a - w / 2 - 0.03, b - 0.005, zc - h / 2 - 0.04, w + 0.06, out + 0.03, 0.04, trim);        // sill
  B.rel(face, a - w / 2, b - 0.005, zc - h / 2, w, out, h, col);
  const n = w > 0.27 ? 3 : 2;
  for (let k = 0; k < n; k++) {
    const u = a - w / 2 + ((k + 0.5) * w) / n;
    B.window(face, u, b + out, zc - 0.01, w / n - 0.035, h * 0.52, { arch: true, trim, glass: JALI, sill: false, mullions: false, frame: false });
  }
  B.rel(face, a - w / 2 - 0.04, b - 0.005, zc + h / 2, w + 0.08, out + 0.05, 0.035, trim);              // chajja
  const [cx, cy] = at(face, a, b + out / 2);
  B.dome(cx, cy, zc + h / 2 + 0.035, w * 0.42, w * 0.38, col);
  B.sphere(cx, cy, zc + h / 2 + 0.035 + w * 0.38, 0.018, GOLD, 5);
}

// Kanguras: a row of small battlements round the top of a box.
export function merlons(B, x, y, z, w, d, col, { size = 0.09, gap = 0.1, h = 0.13, sides = 'all' } = {}) {
  const step = size + gap;
  const run = (n, f) => { for (let i = 0; i < n; i++) f(i * step); };
  const nw = Math.max(1, Math.floor((w + gap) / step)), nd = Math.max(1, Math.floor((d + gap) / step));
  const ow = (w - (nw * step - gap)) / 2, od = (d - (nd * step - gap)) / 2;
  if (sides === 'all' || sides.includes('y')) run(nw, u => B.box(x + ow + u, y + d - size, z, size, size, h, col));
  if (sides === 'all' || sides.includes('-y')) run(nw, u => B.box(x + ow + u, y, z, size, size, h, col));
  if (sides === 'all' || sides.includes('x')) run(nd, u => B.box(x + w - size, y + od + u, z, size, size, h, col));
  if (sides === 'all' || sides.includes('-x')) run(nd, u => B.box(x, y + od + u, z, size, size, h, col));
}

// White painted outline round an arch or panel on a pink wall.
function outline(B, face, a, b, z0, w, h, trim = WHITE) {
  B.rel(face, a - w / 2, b - 0.004, z0, 0.025, 0.012, h, trim);
  B.rel(face, a + w / 2 - 0.025, b - 0.004, z0, 0.025, 0.012, h, trim);
  B.rel(face, a - w / 2, b - 0.004, z0 + h, w, 0.012, 0.025, trim);
}

// ---- pink bazaar shophouse -------------------------------------------------------------------
// Ground floor: an arcade of shops with cloth and goods hung at the openings;
// above: arched windows outlined in white with jharokhas between; on top a
// crenellated parapet, and a chhatri on some corners.
export function shophouse(B, r, { x, y, z, w, d, h, wall = PINK }) {
  const AR = 0.62, FH = 0.5, T = WHITE;
  B.box(x, y, z, w, d, h, wall);
  const GOODS = ['#d9534f', '#e8c33a', '#2f6fb3', '#e88fb4', '#5e9a4a', '#f28c28', '#7b5ea7', '#f6f1e6'];
  const n = Math.max(2, Math.round(w / 0.48));
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) * w) / n, aw = w / n - 0.12;
    B.window('y', u, y + d, z + AR * 0.4, aw, AR * 0.52, { arch: true, trim: T, glass: '#5a3a36', sill: false, mullions: false, lightsAt: 0.02 + r() * 0.06 });
    // Goods hung at the shop front: bolts of cloth, bangles, quilts.
    for (let k = 0; k < 3; k++) B.rel('y', u - aw / 2 + 0.03 + k * (aw / 3), y + d + 0.03, z + 0.08 + r() * 0.1, aw / 3 - 0.03, 0.015, 0.22 + r() * 0.1, pick(r, GOODS));
    // A painted board over the shop, in Hindi.
    if (i % 2 === 0 || n <= 3) B.text('y', u, y + d + 0.03, z + AR * 0.82, Math.min(0.5, aw + 0.06), 0.12, pick(r, SHOP_WORDS), { bg: pick(r, BOARDS), color: '#fbf7ee', glow: 0.4 });
  }
  B.band(x, y, z + AR + 0.04, w, d, T, 0.035, 0.02);
  const floors = Math.max(1, Math.floor((h - AR - 0.2) / FH));
  for (let f = 0; f < floors; f++) {
    const zc = z + AR + 0.08 + (f + 0.5) * FH;
    for (const face of ['y', 'x']) {
      const len = face === 'y' ? w : d, a0 = face === 'y' ? x : y, b = face === 'y' ? y + d : x + w;
      const m = Math.max(1, Math.round(len / 0.5));
      for (let i = 0; i < m; i++) {
        const u = a0 + ((i + 0.5) * len) / m;
        if ((i + f) % 3 === 1 && len > 1.0) jharokha(B, face, u, b, zc, 0.28, wall);
        else {
          B.window(face, u, b, zc - 0.02, 0.15, 0.24, { arch: true, trim: T, glass: JALI, mullions: false, sill: false, frame: false, shutters: r() < 0.3 ? SHUT : undefined });
          outline(B, face, u, b, zc - 0.17, 0.26, 0.3, T);
        }
      }
    }
    if (f < floors - 1) B.band(x, y, z + AR + 0.08 + (f + 1) * FH - 0.02, w, d, T, 0.02, 0.012);
  }
  B.band(x, y, z + h - 0.02, w, d, T, 0.04, 0.03);
  merlons(B, x, y, z + h + 0.02, w, d, wall, { size: 0.08, gap: 0.09, h: 0.11 });
  if (r() < 0.55) chhatri(B, x + w - 0.3, y + d - 0.3, z + h + 0.02, 0.75, wall);
  if (r() < 0.4) P.roofClutter(B, r, x + 0.15, y + 0.15, z + h, w * 0.5, d * 0.5, 2);
}

// ---- Hawa Mahal ------------------------------------------------------------------------------
// The Palace of Winds: a thin, five-storey honeycomb of a facade, narrowing
// into a pyramid, every bay a jharokha with its own little dome.
export function hawaMahal(B, x, y, z) {
  const W = 5.4, D = 1.3;
  B.box(x - 0.1, y - 0.1, z, W + 0.2, D + 0.2, 0.1, '#d7a48f');
  const tiers = [{ w: W, h: 0.78 }, { w: W, h: 0.7 }, { w: 4.0, h: 0.64 }, { w: 2.7, h: 0.62 }, { w: 1.5, h: 0.58 }];
  let zz = z + 0.1;
  tiers.forEach((tr, i) => {
    const tx = x + (W - tr.w) / 2, td = D - i * 0.14, ty = y + (D - td);
    B.box(tx, ty, zz, tr.w, td, tr.h, i % 2 ? PINK : PINK_D);
    const n = Math.max(1, Math.round(tr.w / 0.36));
    for (let k = 0; k < n; k++) {
      const u = tx + ((k + 0.5) * tr.w) / n;
      if (i === 0 && Math.abs(u - (x + W / 2)) < 0.4) continue;            // the gateway bay
      jharokha(B, 'y', u, y + D, zz + tr.h * 0.5, 0.25, i % 2 ? PINK_L : PINK);
    }
    // Side bays on the visible end.
    for (let k = 0; k < Math.max(1, Math.round(td / 0.42)); k++) jharokha(B, 'x', ty + (k + 0.5) * (td / Math.max(1, Math.round(td / 0.42))), tx + tr.w, zz + tr.h * 0.5, 0.22, PINK);
    B.band(tx, ty, zz + tr.h - 0.03, tr.w, td, WHITE, 0.035, 0.03);
    // Little cupolas along the top of each tier.
    for (let k = 0; k < n; k++) {
      const u = tx + ((k + 0.5) * tr.w) / n;
      B.dome(u, y + D - 0.08, zz + tr.h + 0.005, 0.07, 0.09, PINK_L);
      B.sphere(u, y + D - 0.08, zz + tr.h + 0.1, 0.014, GOLD, 4);
    }
    zz += tr.h;
  });
  // The crown: a small curved gable with a chhatri on top and finials either side.
  const cx = x + W / 2, cy = y + D - 0.3;
  B.box(cx - 0.45, cy - 0.25, zz, 0.9, 0.5, 0.16, PINK_D);
  B.band(cx - 0.45, cy - 0.25, zz + 0.14, 0.9, 0.5, WHITE, 0.03, 0.02);
  chhatri(B, cx, cy, zz + 0.17, 1.05, PINK, PINK_L);
  for (const dx of [-0.36, 0.36]) { B.cyl(cx + dx, cy + 0.2, zz + 0.16, 0.025, 0.16, PINK_L, 6); B.sphere(cx + dx, cy + 0.2, zz + 0.36, 0.035, GOLD, 6); }
  // The gateway at street level.
  B.window('y', cx, y + D, z + 0.42, 0.42, 0.42, { arch: true, trim: WHITE, glass: '#5a3a36', mullions: false, sill: false, hood: 'arch', lightsAt: 0.05 });
  B.text('y', cx, y + D + 0.03, z + 0.72, 0.64, 0.13, 'हवा महल', { bg: WHITE, color: '#b03a2e', glow: 0.3 });
  return { top: zz };
}

// ---- Amer-style fort on its hill ---------------------------------------------------------------
// Terraced hill, ochre palace on top, ramparts with bastions round the
// terraces, lamps along the walls that light the whole fort up at night.
// Returns the terrace path the elephants walk along.
export function amerFort(B, r, x, y, z) {
  const ROCK = '#c4a06c', ROCK_S = '#a8855a', SCRUB = '#b9b57d';
  const lvl = [
    { h: 0.55, pts: [[0.2, 0.2], [7.8, 0.2], [7.8, 5.6], [5.4, 6.0], [2.8, 5.5], [0.2, 5.8]] },
    { h: 1.15, pts: [[0.7, 0.5], [7.1, 0.5], [7.2, 4.4], [4.6, 4.7], [0.9, 4.5]] },
    { h: 1.7, pts: [[1.4, 0.8], [6.2, 0.8], [6.3, 3.5], [1.5, 3.6]] },
  ];
  const off = pts => pts.map(([a, b]) => [x + a, y + b]);
  lvl.forEach(L => B.prism(off(L.pts), z, L.h, SCRUB, ROCK_S, KIND.grass));
  // Ramparts along the front edges of the lower terraces, with bastions.
  const wallAlong = (pts, zb, h = 0.32) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay), n = Math.ceil(len / 0.3);
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n, px = ax + (bx - ax) * u, py = ay + (by - ay) * u;
        B.box(px - 0.16, py - 0.16, zb, 0.32, 0.32, h, OCHRE);
        if (k % 2 === 0) B.box(px - 0.05, py - 0.05, zb + h, 0.1, 0.1, 0.1, OCHRE);
        if (k % 4 === 0) B.withKind(KIND.lamp, () => B.sphere(px, py, zb + h + 0.16, 0.035, '#ffd27a', 6));
      }
      B.cyl(bx, by, zb, 0.32, h + 0.12, OCHRE_D, 12);
      merlons(B, bx - 0.28, by - 0.28, zb + h + 0.12, 0.56, 0.56, OCHRE_D, { size: 0.08, gap: 0.08, h: 0.1 });
    }
  };
  wallAlong(off([[0.2, 5.8], [2.8, 5.5], [5.4, 6.0], [7.8, 5.6]]), z + 0.55);
  wallAlong(off([[0.9, 4.5], [4.6, 4.7], [7.2, 4.4], [7.1, 0.5]]), z + 1.15);
  // The palace on top: courtyard wings, arcaded front, chhatris.
  const pz = z + 1.7, px = x + 1.7, py = y + 1.0;
  B.box(px, py, pz, 4.2, 2.3, 0.95, OCHRE);
  for (let i = 0; i < 9; i++) B.window('y', px + 0.25 + i * 0.46, py + 2.3, pz + 0.38, 0.18, 0.32, { arch: true, trim: WHITE, glass: JALI, mullions: false, sill: false, frame: false });
  for (let i = 0; i < 4; i++) B.window('x', py + 0.3 + i * 0.55, px + 4.2, pz + 0.38, 0.18, 0.32, { arch: true, trim: WHITE, glass: JALI, mullions: false, sill: false, frame: false });
  B.band(px, py, pz + 0.72, 4.2, 2.3, WHITE, 0.04, 0.03);
  for (let i = 0; i < 4; i++) jharokha(B, 'y', px + 0.7 + i * 0.95, py + 2.3, pz + 0.72, 0.28, OCHRE);
  merlons(B, px, py, pz + 0.95, 4.2, 2.3, OCHRE_D, { size: 0.09, gap: 0.1 });
  // Upper palace block (the mirror palace in marble) and the great gate.
  B.box(px + 0.5, py + 0.2, pz + 0.95, 2.0, 1.3, 0.62, MARBLE);
  for (let i = 0; i < 5; i++) B.window('y', px + 0.7 + i * 0.4, py + 1.5, pz + 1.24, 0.14, 0.26, { arch: true, trim: GOLD, glass: '#8fb3d9', mullions: false, sill: false, frame: false });
  B.band(px + 0.5, py + 0.2, pz + 1.55, 2.0, 1.3, GOLD, 0.035, 0.02);
  for (const [cx, cy] of [[px + 0.7, py + 0.4], [px + 2.3, py + 0.4], [px + 0.7, py + 1.3], [px + 2.3, py + 1.3]]) chhatri(B, cx, cy, pz + 1.57, 0.8, MARBLE, MARBLE);
  B.dome(px + 1.5, py + 0.85, pz + 1.57, 0.36, 0.42, MARBLE); B.cone(px + 1.5, py + 0.85, pz + 1.98, 0.04, 0.16, GOLD, 6);
  for (const [cx, cy] of [[px + 3.3, py + 0.5], [px + 3.9, py + 1.9], [px + 0.25, py + 2.0]]) chhatri(B, cx, cy, pz + 0.95, 0.9, OCHRE, OCHRE);
  // Suraj Pol: the gate in the front rampart.
  const gx = x + 4.4, gy = y + 5.9;
  B.box(gx - 0.55, gy - 0.35, z + 0.55, 1.1, 0.55, 0.85, OCHRE_D);
  B.window('y', gx, gy + 0.2, z + 0.85, 0.38, 0.42, { arch: true, trim: WHITE, glass: '#5a3a36', mullions: false, sill: false, frame: false });
  chhatri(B, gx - 0.35, gy - 0.1, z + 1.4, 0.7, OCHRE, OCHRE); chhatri(B, gx + 0.35, gy - 0.1, z + 1.4, 0.7, OCHRE, OCHRE);
  // A flag on the palace.
  B.flag(px + 3.9, py + 0.3, pz + 0.95, { h: 0.85, w: 0.32, fh: 0.2, colors: ['#e2732f'] });
  // The terrace walk between the walls (elephant route).
  return off([[0.6, 5.2], [2.8, 5.0], [5.2, 5.35], [7.3, 5.1]]).map(([a, b]) => [a, b]);
}

// ---- City Palace -----------------------------------------------------------------------------
// The tall cream palace with pink borders and a flag on top, and the
// lace-white reception hall in the courtyard before it.
export function cityPalace(B, x, y, z) {
  const CREAM = '#f3e2b8', BORDER = '#d9826b';
  const W = 3.4;
  let zz = z, tw = W, td = 1.8;
  for (let i = 0; i < 6; i++) {
    const tx = x + (W - tw) / 2, h = i < 2 ? 0.55 : 0.42;
    B.box(tx, y, zz, tw, td, h, CREAM);
    B.band(tx, y, zz + h - 0.03, tw, td, BORDER, 0.035, 0.02);
    const n = Math.max(1, Math.round(tw / 0.42));
    for (let k = 0; k < n; k++) {
      const u = tx + ((k + 0.5) * tw) / n;
      B.window('y', u, y + td, zz + h * 0.48, 0.14, h * 0.5, { arch: true, trim: BORDER, glass: JALI, mullions: false, sill: false, frame: false });
    }
    for (let k = 0; k < Math.round(td / 0.45); k++) B.window('x', y + (k + 0.5) * 0.45, tx + tw, zz + h * 0.48, 0.14, h * 0.5, { arch: true, trim: BORDER, glass: JALI, mullions: false, sill: false, frame: false });
    if (i === 2) for (let k = 0; k < 3; k++) jharokha(B, 'y', tx + 0.6 + k * (tw - 1.2) / 2, y + td, zz + h * 0.5, 0.3, CREAM, BORDER);
    zz += h;
    if (i >= 2) tw -= 0.5;
  }
  merlons(B, x + (W - tw - 0.5) / 2, y, zz, tw + 0.5, td, BORDER, { size: 0.08, gap: 0.09 });
  chhatri(B, x + W / 2, y + td / 2, zz, 1.0, CREAM, CREAM);
  B.flag(x + W / 2, y + td / 2, zz + 0.65, { h: 0.77, w: 0.4, fh: 0.22, colors: ['#e2732f', '#5e9a4a', '#e8c33a', '#2f6fb3', '#d9534f'] });   // the five-coloured flag
}

// Mubarak-Mahal-style reception hall: white with lacy carved balconies.
export function receptionHall(B, x, y, z, s = 1.6) {
  const W = s, H = 0.95;
  B.box(x - 0.08, y - 0.08, z, W + 0.16, W + 0.16, 0.1, '#e8dcc6');
  B.box(x, y, z + 0.1, W, W, H, MARBLE);
  for (const face of ['y', 'x']) {
    const b = face === 'y' ? y + W : x + W, a0 = face === 'y' ? x : y;
    for (let k = 0; k < 3; k++) {
      const u = a0 + (k + 0.5) * (W / 3);
      B.window(face, u, b, z + 0.38, 0.22, 0.38, { arch: true, trim: '#d9826b', glass: '#8fb3d9', mullions: false, sill: false, hood: 'arch' });
      jharokha(B, face, u, b, z + 0.86, 0.26, MARBLE, '#d9826b');
    }
  }
  B.band(x, y, z + 0.1 + H, W, W, '#d9826b', 0.05, 0.04);
  merlons(B, x, y, z + 0.15 + H, W, W, MARBLE, { size: 0.07, gap: 0.08, h: 0.1 });
}

// ---- Jantar Mantar instruments ---------------------------------------------------------------
// The great sundial: a stepped triangular gnomon with quadrant arcs either side.
export function samratYantra(B, x, y, z, L = 3.4, H = 2.4) {
  const STONE = '#e6c9a0', MARK = MARBLE, w = 0.5, steps = 18;
  // Gnomon: slabs rising step by step to the north, a stair up its slope.
  for (let i = 0; i < steps; i++) {
    const u = i / steps, sx = x + u * L, sh = (u + 1 / steps) * H;
    B.box(sx, y - w / 2, z, L / steps + 0.002, w, sh, STONE);
    B.box(sx, y - 0.08, z + sh, (L / steps) * 0.55, 0.16, 0.012, '#c99a6a');
  }
  B.box(x, y + w / 2 - 0.01, z, L, 0.02, 0.06, MARK);
  // Quadrant arcs either side: a curved marble face with hour marks.
  for (const side of [-1, 1]) {
    const cx = x + L * 0.52, R = 1.25, y0 = side > 0 ? y + w / 2 + 0.04 : y - w / 2 - 0.54;
    for (let k = 0; k <= 16; k++) {
      const a = Math.PI * (k / 16), px = cx - Math.cos(a) * R, top = z + 0.95 - Math.sin(a) * 0.8;
      B.box(px - 0.1, y0, z, 0.2, 0.5, top - z, STONE);
      B.box(px - 0.1, y0, top, 0.2, 0.5, 0.02, MARK);
      if (k % 2 === 0) B.box(px - 0.01, y0 + 0.47, top, 0.02, 0.03, 0.03, '#3a3340');
    }
  }
}

// Jai Prakash: a hemispherical bowl sunk in a platform, marble-lined.
export function jaiPrakash(B, x, y, z, R = 0.9) {
  B.cyl(x, y, z, R + 0.12, 0.22, '#e6c9a0', 28);
  B.push(B.at(new THREE.TorusGeometry(R, 0.05, 6, 32).rotateX(Math.PI / 2), x, y, z + 0.22), MARBLE);
  B.flat(Array.from({ length: 28 }, (_, i) => [x + Math.cos((i / 28) * 6.283) * (R - 0.04), y + Math.sin((i / 28) * 6.283) * (R - 0.04)]), z + 0.222, '#d8c3a5');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; B.box(x + Math.cos(a) * R * 0.55 - 0.01, y + Math.sin(a) * R * 0.55 - 0.01, z + 0.224, 0.02, 0.02, 0.005, '#3a3340'); }
  B.cyl(x, y, z + 0.22, 0.015, 0.3, '#3a3340', 4);
}

// Ram Yantra: an open cylinder of pillars round a central post.
export function ramYantra(B, x, y, z, R = 0.75) {
  B.cyl(x, y, z, R + 0.05, 0.08, '#e6c9a0', 24);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; B.box(x + Math.cos(a) * R - 0.06, y + Math.sin(a) * R - 0.06, z + 0.08, 0.12, 0.12, 0.7, i % 2 ? '#e6c9a0' : '#d8b98c'); }
  B.push(B.at(new THREE.TorusGeometry(R, 0.06, 6, 24).rotateX(Math.PI / 2), x, y, z + 0.78), '#e6c9a0');
  B.cyl(x, y, z + 0.08, 0.08, 0.75, MARBLE, 10);
  B.flat(Array.from({ length: 24 }, (_, i) => [x + Math.cos((i / 24) * 6.283) * (R - 0.08), y + Math.sin((i / 24) * 6.283) * (R - 0.08)]), z + 0.085, MARBLE);
}

// ---- Albert Hall–style museum -----------------------------------------------------------------
export function museum(B, x, y, z) {
  const S = '#ead2a8', R = RED;
  const W = 5.0, D = 2.0;
  B.box(x - 0.1, y - 0.1, z, W + 0.2, D + 0.2, 0.12, '#dcc6a0');
  const z0 = z + 0.12;
  B.box(x, y, z0, W, D, 0.95, S);
  // Arcade of cusped arches, red sandstone banding.
  for (let i = 0; i < 10; i++) B.window('y', x + 0.25 + i * 0.5, y + D, z0 + 0.35, 0.26, 0.42, { arch: true, trim: R, glass: '#6b4c50', mullions: false, sill: false, hood: 'arch' });
  for (let i = 0; i < 3; i++) B.window('x', y + 0.4 + i * 0.6, x + W, z0 + 0.35, 0.26, 0.42, { arch: true, trim: R, glass: '#6b4c50', mullions: false, sill: false, hood: 'arch' });
  B.band(x, y, z0 + 0.72, W, D, R, 0.05, 0.03);
  // A name plaque on a low stand at the entrance.
  B.box(x + W / 2 - 0.8, y + D + 0.03, z0, 1.6, 0.05, 0.24, '#dcc6a0');
  B.text('y', x + W / 2, y + D + 0.08, z0 + 0.02, 1.5, 0.2, 'संग्रहालय', { bg: RED, color: '#fbf7ee' });
  for (let i = 0; i < 6; i++) jharokha(B, 'y', x + 0.45 + i * 0.82, y + D, z0 + 0.95, 0.26, S, R);
  B.band(x, y, z0 + 0.95, W, D, WHITE, 0.04, 0.04);
  merlons(B, x, y, z0 + 0.99, W, D, S, { size: 0.08, gap: 0.09 });
  for (const [cx, cy] of [[x + 0.3, y + D - 0.3], [x + W - 0.3, y + D - 0.3], [x + W - 0.3, y + 0.3], [x + 0.3, y + 0.3]]) chhatri(B, cx, cy, z0 + 0.99, 0.9, S, WHITE);
  // The central tower with its tiers of chhatris.
  const cx = x + W / 2, cy = y + D / 2;
  B.box(cx - 0.6, cy - 0.6, z0 + 0.95, 1.2, 1.2, 0.8, S);
  for (const face of ['y', 'x']) B.window(face, face === 'y' ? cx : cy, face === 'y' ? cy + 0.6 : cx + 0.6, z0 + 1.3, 0.3, 0.42, { arch: true, trim: R, glass: GLASS, mullions: false, hood: 'arch' });
  B.band(cx - 0.6, cy - 0.6, z0 + 1.75, 1.2, 1.2, R, 0.05, 0.04);
  for (const [dx, dy] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) chhatri(B, cx + dx, cy + dy, z0 + 1.8, 0.65, S, WHITE);
  B.cyl(cx, cy, z0 + 1.8, 0.3, 0.35, S, 12);
  B.dome(cx, cy, z0 + 2.15, 0.36, 0.45, WHITE); B.cone(cx, cy, z0 + 2.58, 0.04, 0.18, GOLD, 6);
}

// ---- the walled city's gate ------------------------------------------------------------------
// A pink gate tower straddling the road, its arch tall enough for buses,
// with chhatris and battlements on top. axis: 'x' = road runs along y
// (the gate's long side faces +y).
export function cityGate(B, x, y, z, { span = 2.4, depth = 0.6, axis = 'x', big = false } = {}) {
  const PH = big ? 1.7 : 1.3, pier = 0.45, W = span + pier * 2;
  const box = (u, v, zz, w, d, h, c) => (axis === 'x' ? B.box(x + u, y + v, zz, w, d, h, c) : B.box(x + v, y + u, zz, d, w, h, c));
  const face = axis === 'x' ? 'y' : 'x', b = axis === 'x' ? y + depth : x + depth, a0 = axis === 'x' ? x : y;
  box(0, 0, z, pier, depth, PH, PINK);
  box(pier + span, 0, z, pier, depth, PH, PINK);
  box(0, 0, z + PH - 0.45, W, depth, 0.45 + (big ? 0.5 : 0.25), PINK);
  // Shape the opening into an arch: fill the corners under the lintel, and
  // outline the arch in white.
  const R = span / 2, lintel = z + PH - 0.45, spring = lintel - R * 0.62;
  for (let i = 0; i < 12; i++) {
    const u0 = (i / 12) * span, u1 = ((i + 1) / 12) * span, um = (u0 + u1) / 2 - R;
    const az = spring + Math.sqrt(Math.max(0, R * R - um * um)) * 0.62;
    if (lintel - az > 0.01) box(pier + u0, 0, az, u1 - u0 + 0.002, depth, lintel - az, PINK);
  }
  const [ax, ay] = at(face, a0 + W / 2, b + 0.005);
  const g = new THREE.TorusGeometry(R, 0.05, 6, 20, Math.PI).scale(1, 0.62, 1);
  B.push(B.at(axis === 'x' ? g : g.rotateY(Math.PI / 2), ax, ay, spring), WHITE);
  for (const u of [pier / 2, W - pier / 2]) {
    B.window(face, a0 + u, b, z + 0.55, 0.16, 0.3, { arch: true, trim: WHITE, glass: JALI, mullions: false, sill: false, frame: false });
    outline(B, face, a0 + u, b, z + 0.25, 0.3, 0.68);
  }
  const top = z + PH + (big ? 0.05 : -0.2);
  // The big gate welcomes you in Rajasthani.
  if (big) B.text(face, a0 + W / 2, b + 0.01, lintel + 0.06, 2.0, 0.22, 'पधारो म्हारे देस', { bg: '#f6f1e6', color: '#b03a2e', glow: 0.3 });
  for (let k = 0; k < (big ? 5 : 3); k++) jharokha(B, face, a0 + 0.55 + k * ((W - 1.1) / ((big ? 5 : 3) - 1)), b, top + (big ? 0.12 : -0.18), 0.26, PINK_L);   // raised on the big gate to clear its sign
  const [mx, my] = axis === 'x' ? [x, y] : [x, y];
  const mw = axis === 'x' ? W : depth, md = axis === 'x' ? depth : W;
  B.band(mx, my, top, mw, md, WHITE, 0.04, 0.03);
  merlons(B, mx, my, top + 0.04, mw, md, PINK, { size: 0.09, gap: 0.1 });
  const c1 = at(face, a0 + 0.3, (axis === 'x' ? y : x) + depth / 2), c2 = at(face, a0 + W - 0.3, (axis === 'x' ? y : x) + depth / 2);
  chhatri(B, c1[0], c1[1], top + 0.04, big ? 0.9 : 0.7); chhatri(B, c2[0], c2[1], top + 0.04, big ? 0.9 : 0.7);
  if (big) { const c3 = at(face, a0 + W / 2, (axis === 'x' ? y : x) + depth / 2); chhatri(B, c3[0], c3[1], top + 0.04, 1.15, PINK, PINK_L); }
  // Saffron pennants at both ends of the battlements.
  for (const u of [0.08, W - 0.08]) { const f = at(face, a0 + u, (axis === 'x' ? y : x) + 0.08); B.flag(f[0], f[1], top + 0.04, { h: 0.6, w: 0.28, fh: 0.17, colors: ['#e2732f'], tri: true }); }
  B.withKind(KIND.lamp, () => { const l = at(face, a0 + W / 2, b + 0.05); B.sphere(l[0], l[1], z + PH - 0.55, 0.05, '#ffd27a', 8); });
}

// A run of city wall with battlements between two points (axis-aligned).
export function cityWall(B, x0, y0, x1, y1, z, { h = 0.75, t = 0.32 } = {}) {
  const w = Math.max(t, x1 - x0), d = Math.max(t, y1 - y0);
  B.box(x0, y0, z, w, d, h, PINK_D);
  B.band(x0, y0, z + h - 0.04, w, d, PINK, 0.04, 0.02);
  merlons(B, x0, y0, z + h, w, d, PINK_D, { size: 0.1, gap: 0.12, h: 0.14, sides: w > d ? ['y', '-y'] : ['x', '-x'] });
}

// A round bastion at a corner of the wall.
export function bastion(B, x, y, z, R = 0.55, h = 1.0) {
  B.cyl(x, y, z, R, h, PINK_D, 18, R * 0.9);
  B.cyl(x, y, z + h, R * 0.98, 0.06, PINK, 18);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; B.box(x + Math.cos(a) * R * 0.85 - 0.05, y + Math.sin(a) * R * 0.85 - 0.05, z + h + 0.06, 0.1, 0.1, 0.13, PINK_D); }
  chhatri(B, x, y, z + h + 0.06, 0.8);
}

// ---- temple: white marble with a tall curved spire -------------------------------------------
export function marbleTemple(B, x, y, z) {
  const M = MARBLE, G = GOLD;
  B.box(x - 0.2, y - 0.2, z, 3.0, 3.0, 0.2, '#e8dcc6');
  B.box(x - 0.1, y - 0.1, z + 0.2, 2.8, 2.8, 0.18, M);
  const z0 = z + 0.38;
  // Mandapa (hall) in front, sanctum behind, the shikhara above the sanctum.
  B.box(x + 0.3, y + 1.2, z0, 1.8, 1.2, 0.7, M);
  for (let i = 0; i < 5; i++) B.cyl(x + 0.42 + i * 0.39, y + 2.35, z0, 0.045, 0.7, M, 10);
  B.box(x + 0.25, y + 1.15, z0 + 0.7, 1.9, 1.3, 0.08, M);
  for (let i = 0; i < 3; i++) B.dome(x + 0.7 + i * 0.5, y + 1.8, z0 + 0.78, 0.22, 0.26, M);
  B.box(x + 0.6, y + 0.15, z0, 1.2, 1.1, 0.95, M);
  const cx = x + 1.2, cy = y + 0.7;
  // Shikhara: stacked, narrowing, slightly bulging layers with a gold crown.
  for (let i = 0; i < 9; i++) {
    const u = i / 9, r = 0.62 * (1 - u * 0.75) * (1 + 0.15 * Math.sin(u * Math.PI));
    B.cyl(cx, cy, z0 + 0.95 + i * 0.2, r, 0.2, i % 2 ? M : '#efe7da', 8, r * 0.93);
  }
  B.cyl(cx, cy, z0 + 2.75, 0.16, 0.08, M, 12); B.sphere(cx, cy, z0 + 2.88, 0.1, G, 8); B.cone(cx, cy, z0 + 2.96, 0.04, 0.18, G, 6);
  B.flag(cx + 0.06, cy, z0 + 2.9, { h: 0.42, w: 0.3, fh: 0.18, colors: ['#e2732f'], tri: true });
  B.cyl(cx + 0.1, cy, z0 + 2.8, 0.012, 0.5, '#3a3436', 4); B.box(cx + 0.11, cy, z0 + 3.12, 0.22, 0.01, 0.14, '#e2732f');
  for (const [px, py] of [[x + 0.15, y + 2.55], [x + 2.45, y + 2.55], [x + 2.45, y + 0.05]]) chhatri(B, px, py, z0, 0.7, M, M);
}

// ---- Jal Mahal: the palace in the lake -----------------------------------------------------
export function jalMahal(B, x, y, z) {
  const S = '#e8c793', T = '#c9a06a';
  const W = 2.8;
  B.box(x, y, z, W, W, 0.62, S);
  for (const face of ['y', 'x']) {
    const b = face === 'y' ? y + W : x + W, a0 = face === 'y' ? x : y;
    for (let k = 0; k < 6; k++) B.window(face, a0 + 0.3 + k * 0.44, b, z + 0.3, 0.16, 0.28, { arch: true, trim: WHITE, glass: JALI, mullions: false, sill: false, frame: false });
    jharokha(B, face, a0 + W / 2, b, z + 0.72, 0.3, S);
  }
  B.band(x, y, z + 0.6, W, W, WHITE, 0.04, 0.03);
  merlons(B, x, y, z + 0.64, W, W, S, { size: 0.08, gap: 0.09 });
  // Octagonal corner towers with domes, and a pavilion on the roof garden.
  for (const [cx, cy] of [[x, y], [x + W, y], [x, y + W], [x + W, y + W]]) {
    B.cyl(cx, cy, z, 0.3, 0.95, S, 8);
    B.band(cx - 0.3, cy - 0.3, z + 0.9, 0.6, 0.6, WHITE, 0.03, 0);
    chhatri(B, cx, cy, z + 0.95, 0.9, S, '#f2dcae');
  }
  B.flat([[x + 0.4, y + 0.4], [x + W - 0.4, y + 0.4], [x + W - 0.4, y + W - 0.4], [x + 0.4, y + W - 0.4]], z + 0.645, '#a9cf86', [], KIND.grass);
  B.box(x + 0.9, y + 0.9, z + 0.62, 1.0, 1.0, 0.45, S);
  B.push(B.at(new THREE.CylinderGeometry(0.5, 0.5, 1.0, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.55, 1), x + 1.4, y + 1.4, z + 1.07), T);
}

// ---- stepwell ----------------------------------------------------------------------------------
// Panna-Meena-style kund: a square well sunk in criss-crossing flights of
// steps, water at the bottom. Built as concentric terraces going down.
export function stepwell(B, t, x, y, zTop, W = 3.2) {
  const S = '#e2c294', D = '#cfa978', levels = 6, step = 0.12;
  for (let i = 0; i < levels; i++) {
    const inset = 0.2 + i * 0.2, zz = zTop - (i + 1) * step;
    const x0 = x + inset, y0 = y + inset, w = W - inset * 2;
    // Each level is a ring of slabs; the diagonal stair pattern is painted on.
    B.box(x0, y0, zz, w, 0.2, step, i % 2 ? S : D);
    B.box(x0, y0 + w - 0.2, zz, w, 0.2, step, i % 2 ? S : D);
    B.box(x0, y0 + 0.2, zz, 0.2, w - 0.4, step, i % 2 ? S : D);
    B.box(x0 + w - 0.2, y0 + 0.2, zz, 0.2, w - 0.4, step, i % 2 ? S : D);
    for (let k = 0; k < Math.floor(w / 0.3); k++) {
      if ((k + i) % 2) continue;
      B.box(x0 + 0.05 + k * 0.3, y0 + w - 0.2, zz + step, 0.15, 0.2, 0.005, '#f2dcb2');
      B.box(x0 + w - 0.2, y0 + 0.05 + k * 0.3, zz + step, 0.2, 0.15, 0.005, '#f2dcb2');
    }
  }
  const inner = 0.2 + levels * 0.2, zw = zTop - levels * step - 0.02;
  t.W.flat([[x + inner, y + inner], [x + W - inner, y + inner], [x + W - inner, y + W - inner], [x + inner, y + W - inner]], zw, '#000');
  return { zBottom: zw };
}

// ---- haveli -------------------------------------------------------------------------------------
// A painted courtyard mansion: four wings round an open court, frescoed
// bands (elephants, horses, flowers) on the outer walls, jharokhas, a blue
// door, a chhatri on the roof. Returns { roof, court: [x0, y0, x1, y1] }.
export function haveli(B, r, { x, y, z, w, d, h = 1.4, wall = '#e9c27a', trim = WHITE, accent = '#2f6fb3' }) {
  const WD = 0.9;
  B.box(x, y, z, w, WD, h, wall);
  B.box(x, y + d - WD, z, w, WD, h, wall);
  B.box(x, y + WD, z, WD, d - 2 * WD, h, wall);
  B.box(x + w - WD, y + WD, z, WD, d - 2 * WD, h, wall);
  // Court floor, a tulsi planter and a charpai.
  B.flat([[x + WD, y + WD], [x + w - WD, y + WD], [x + w - WD, y + d - WD], [x + WD, y + d - WD]], z + 0.005, '#e8dcc6', [], KIND.paving);
  const cx = x + w / 2, cy = y + d / 2;
  B.box(cx - 0.12, cy - 0.12, z, 0.24, 0.24, 0.22, '#c86a4c'); B.ico(cx, cy, z + 0.3, 0.1, '#5e9a4a');
  B.box(cx + 0.3, cy - 0.15, z + 0.12, 0.5, 0.28, 0.03, '#d8c3a0'); for (const [dx, dy] of [[0.31, -0.14], [0.77, -0.14], [0.31, 0.1], [0.77, 0.1]]) B.box(cx + dx, cy + dy, z, 0.03, 0.03, 0.12, '#8a5a3a');
  // Inner galleries looking onto the court (visible from above).
  for (const face of ['y', 'x']) {
    const b = face === 'y' ? y + WD : x + WD, a0 = face === 'y' ? x + WD : y + WD, len = face === 'y' ? w - 2 * WD : d - 2 * WD;
    for (let k = 0; k < Math.max(1, Math.round(len / 0.4)); k++) B.window(face, a0 + (k + 0.5) * (len / Math.max(1, Math.round(len / 0.4))), b, z + 0.3, 0.16, 0.34, { arch: true, trim, glass: JALI, mullions: false, sill: false });
  }
  // Outer facades: frescoed bands, windows and jharokhas, the door.
  const FRESCO = ['#c8372d', '#2f6fb3', '#5e9a4a', '#e2732f', '#7b5ea7'];
  for (const face of ['y', 'x']) {
    const b = face === 'y' ? y + d : x + w, a0 = face === 'y' ? x : y, len = face === 'y' ? w : d;
    B.rel(face, a0 + 0.05, b - 0.004, z + 0.5, len - 0.1, 0.012, 0.04, trim);
    B.rel(face, a0 + 0.05, b - 0.004, z + 0.68, len - 0.1, 0.012, 0.04, trim);
    for (let u = a0 + 0.15; u < a0 + len - 0.25; u += 0.32) {
      const c = pick(r, FRESCO);
      B.rel(face, u, b - 0.002, z + 0.555, 0.18, 0.01, 0.1, c);                 // a painted elephant, roughly
      B.rel(face, u + 0.03, b, z + 0.575, 0.04, 0.012, 0.06, WHITE);
    }
    const n = Math.max(1, Math.round(len / 0.55));
    for (let k = 0; k < n; k++) {
      const u = a0 + (k + 0.5) * (len / n);
      if (k % 2 === 1 && len > 1.5) jharokha(B, face, u, b, z + h - 0.38, 0.28, wall, trim);
      else B.window(face, u, b, z + h - 0.38, 0.15, 0.26, { arch: true, trim, glass: JALI, mullions: false, shutters: accent, sill: false });
      if (k !== Math.floor(n / 2) || face !== 'y') B.window(face, u, b, z + 0.25, 0.12, 0.2, { trim, glass: JALI, mullions: false, sill: false });
    }
    if (face === 'y') { B.text('y', a0 + len / 2, b + 0.006, z + 0.53, 0.62, 0.15, pick(r, ['हवेली', 'राम निवास', 'सेठ जी की हवेली', 'गोयल हवेली']), { bg: '#f6e7c4', color: '#8a2a22' }); B.door('y', a0 + len / 2, b, z, { doorColor: accent, trim }); B.rel('y', a0 + len / 2 - 0.22, b - 0.004, z, 0.04, 0.02, 0.5, '#e8c33a'); B.rel('y', a0 + len / 2 + 0.18, b - 0.004, z, 0.04, 0.02, 0.5, '#e8c33a'); }
  }
  // Cornice as a ring over the four wings (a full band would roof the court over).
  const zt = z + h - 0.03, o = 0.03;
  B.box(x - o, y - o, zt, w + 2 * o, WD + o, 0.04, trim);
  B.box(x - o, y + d - WD, zt, w + 2 * o, WD + o, 0.04, trim);
  B.box(x - o, y + WD, zt, WD + o, d - 2 * WD, 0.04, trim);
  B.box(x + w - WD, y + WD, zt, WD + o, d - 2 * WD, 0.04, trim);
  merlons(B, x, y, z + h + 0.01, w, d, wall, { size: 0.08, gap: 0.1, h: 0.11 });
  chhatri(B, x + w - 0.45, y + d - 0.45, z + h + 0.01, 0.85, wall, PINK_L);
  return { roof: z + h + 0.01, court: [x + WD, y + WD, x + w - WD, y + d - WD] };
}

// ---- street props ---------------------------------------------------------------------------
// A textile / bangle / pottery stall: a low platform with goods and a cloth canopy.
export function bazaarStall(B, r, x, y, z, kind = 'cloth') {
  const COLS = ['#d9534f', '#e8c33a', '#2f6fb3', '#e88fb4', '#5e9a4a', '#f28c28', '#7b5ea7'];
  B.box(x - 0.3, y - 0.18, z, 0.6, 0.36, 0.16, '#8a5a3a');
  if (kind === 'cloth') for (let i = 0; i < 4; i++) B.box(x - 0.26 + i * 0.13, y - 0.14, z + 0.16, 0.11, 0.28, 0.05 + i * 0.015, pick(r, COLS));
  else if (kind === 'pottery') for (let i = 0; i < 5; i++) { B.sphere(x - 0.22 + i * 0.11, y - 0.02, z + 0.21, 0.05, i % 2 ? '#2f6fb3' : '#f6f1e6', 8); }
  else if (kind === 'bangles') for (let i = 0; i < 6; i++) B.push(B.at(new THREE.TorusGeometry(0.035, 0.012, 4, 10), x - 0.24 + i * 0.095, y + 0.1, z + 0.22), pick(r, COLS));
  else for (let i = 0; i < 6; i++) B.box(x - 0.25 + i * 0.09, y - 0.1, z + 0.16, 0.07, 0.12, 0.04, pick(r, ['#c8372d', '#e2b64a', '#2f6b4f']));   // mojari shoes
  for (const [dx, dy] of [[-0.28, -0.16], [0.28, -0.16], [-0.28, 0.16], [0.28, 0.16]]) B.cyl(x + dx, y + dy, z, 0.012, 0.62, '#8a6a45', 4);
  const c = pick(r, COLS);
  B.box(x - 0.34, y - 0.22, z + 0.62, 0.68, 0.44, 0.03, c);
  B.box(x - 0.34, y + 0.2, z + 0.5, 0.68, 0.02, 0.12, c);
  B.text('y', x, y + 0.22, z + 0.505, 0.62, 0.11, STALL_WORDS[kind] ?? 'बाज़ार', { bg: c, color: '#fbf7ee' });
  // A bolt of cloth hung from the canopy.
  if (kind === 'cloth') B.box(x - 0.2, y + 0.2, z + 0.22, 0.16, 0.012, 0.3, pick(r, COLS));
}

// Lassi / kachori shop counter with a big kadhai.
export function sweetCounter(B, x, y, z) {
  B.box(x - 0.35, y - 0.15, z, 0.7, 0.3, 0.28, '#e8dcc6');
  B.box(x - 0.36, y - 0.16, z + 0.28, 0.72, 0.32, 0.03, '#c9a476');
  B.cyl(x - 0.15, y, z + 0.31, 0.12, 0.05, '#3a3436', 12);
  B.puff(x - 0.15, y, z + 0.37, { n: 3, size: 0.035, rise: 0.22 });   // steam off the kadhai
  for (let i = 0; i < 4; i++) B.cyl(x + 0.08 + i * 0.07, y - 0.05, z + 0.31, 0.03, 0.07, '#c86a4c', 8);
  B.box(x - 0.36, y - 0.16, z + 0.62, 0.72, 0.36, 0.03, '#e2732f');
  B.text('y', x, y + 0.2, z + 0.65, 0.62, 0.15, 'मिठाई', { bg: '#f6e7c4', color: '#b03a2e', glow: 0.4 });
  for (const dx of [-0.34, 0.34]) B.cyl(x + dx, y + 0.16, z, 0.012, 0.62, '#8a6a45', 4);
}

// ---- catalogue --------------------------------------------------------------------------------
const detail = fn => (t, x, y, o) => t.B.scaled(x, y, o.z, DETAIL, () => fn(t.B, o.r, { ...o, x, y, w: o.w / DETAIL, d: o.d / DETAIL, h: (o.h ?? 2) / DETAIL }));
const PINKS = [PINK, '#e3a08a', '#df9379', '#e9a68f', '#d98c76'];
defineAsset('jaipur.shophouse', { tags: ['building', 'jaipur'], size: [2.4, 1.6], build: detail((B, r, o) => shophouse(B, r, { ...o, wall: o.wall ?? pick(r, PINKS) })) });
defineAsset('jaipur.hawaMahal', { tags: ['landmark', 'jaipur'], size: [5.4, 1.3], build: (t, x, y, o) => hawaMahal(t.B, x, y, o.z) });
defineAsset('jaipur.fort', { tags: ['landmark', 'jaipur'], size: [8, 6.2], build: (t, x, y, o) => amerFort(t.B, o.r, x, y, o.z) });
defineAsset('jaipur.cityPalace', { tags: ['landmark', 'jaipur'], size: [3.4, 1.8], build: (t, x, y, o) => cityPalace(t.B, x, y, o.z) });
defineAsset('jaipur.receptionHall', { tags: ['landmark', 'jaipur'], size: [1.6, 1.6], build: (t, x, y, o) => receptionHall(t.B, x, y, o.z) });
defineAsset('jaipur.samratYantra', { tags: ['landmark', 'jaipur'], size: [3.4, 3.2], build: (t, x, y, o) => samratYantra(t.B, x, y + 1.6, o.z) });
defineAsset('jaipur.jaiPrakash', { tags: ['landmark', 'jaipur'], size: [2.0, 2.0], build: (t, x, y, o) => jaiPrakash(t.B, x + 1, y + 1, o.z) });
defineAsset('jaipur.ramYantra', { tags: ['landmark', 'jaipur'], size: [1.6, 1.6], build: (t, x, y, o) => ramYantra(t.B, x + 0.8, y + 0.8, o.z) });
defineAsset('jaipur.museum', { tags: ['landmark', 'jaipur'], size: [5.0, 2.0], build: (t, x, y, o) => museum(t.B, x, y, o.z) });
defineAsset('jaipur.gate', { tags: ['landmark', 'jaipur'], size: [3.3, 0.6], build: (t, x, y, o) => cityGate(t.B, x, y, o.z, { big: true }) });
defineAsset('jaipur.temple', { tags: ['landmark', 'jaipur'], size: [2.6, 2.6], build: (t, x, y, o) => marbleTemple(t.B, x, y, o.z) });
defineAsset('jaipur.jalMahal', { tags: ['landmark', 'jaipur'], size: [2.8, 2.8], build: (t, x, y, o) => jalMahal(t.B, x, y, o.z) });
defineAsset('jaipur.haveli', { tags: ['building', 'jaipur'], size: [3.6, 3.2], build: (t, x, y, o) => haveli(t.B, o.r, { x, y, z: o.z, w: o.w, d: o.d }) });
defineAsset('jaipur.chhatri', { tags: ['street', 'jaipur'], size: [0.5, 0.5], build: (t, x, y, o) => chhatri(t.B, x + 0.25, y + 0.25, o.z, 1.2) });
defineAsset('jaipur.bastion', { tags: ['street', 'jaipur'], size: [1.1, 1.1], build: (t, x, y, o) => bastion(t.B, x + 0.55, y + 0.55, o.z) });
for (const k of ['cloth', 'pottery', 'bangles', 'mojari']) defineAsset(`jaipur.stall.${k}`, { tags: ['street', 'jaipur'], size: [0.7, 0.45], build: (t, x, y, o) => bazaarStall(t.B, o.r, x + 0.35, y + 0.22, o.z, k) });
defineAsset('jaipur.sweets', { tags: ['street', 'jaipur'], size: [0.7, 0.35], build: (t, x, y, o) => sweetCounter(t.B, x + 0.35, y + 0.17, o.z) });
