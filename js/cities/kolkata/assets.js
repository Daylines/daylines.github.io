// Kolkata's own structures, drawn in the Daylines kit: red-brick colonial
// offices, white marble and stucco, north-Kolkata houses with green louvred
// shutters and iron balconies, the great steel bridge over the Hooghly.
// Stylised after the real places, with no names or brands on any sign.
//
// Plan units: x, y on the ground, z up. The camera sees the +y and +x faces.

import * as THREE from 'three';
import * as P from '../../engine/props.js';
import { KIND, glassKind, GLASS, IRON } from '../../engine/build.js';
import { defineAsset } from '../../engine/assets.js';
import { DETAIL } from '../../engine/world.js';

export const BRICK = '#b5523b', BRICK_D = '#99432f', CREAM = '#f1e8d6', WHITE = '#f7f3ea', MARBLE = '#f5f2ec';
export const GREEN = '#3f7f5f', STEEL = '#8f9aa3', STEEL_D = '#6f7a84', TAXI = '#f2c230', GOLD = '#e2b64a';
const pick = (r, a) => a[Math.floor(r() * a.length)];
// Shop words for the painted boards, in Bengali.
const SHOP_WORDS = ['মিষ্টি', 'চা', 'মুদিখানা', 'দর্জি', 'ওষুধ', 'বই', 'শাড়ি', 'কাপড়', 'তেলেভাজা', 'সোনা', 'কেবিন', 'ফুল'];

// A straight beam between two plan points [x, y, z], t thick.
export function beam(B, a, b, t, color) {
  const dir = new THREE.Vector3(b[0] - a[0], b[2] - a[2], b[1] - a[1]), len = dir.length();
  const g = new THREE.BoxGeometry(len, t, t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.normalize()));
  B.push(B.at(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), color);
}

// A row of columns along one face with a base and capitals.
function columns(B, face, a0, a1, b, z, h, n, color = WHITE, r = 0.05) {
  for (let i = 0; i < n; i++) {
    const u = a0 + ((i + 0.5) * (a1 - a0)) / n, [cx, cy] = face === 'y' ? [u, b] : [b, u];
    B.cyl(cx, cy, z, r * 1.3, 0.05, color, 10);
    B.cyl(cx, cy, z + 0.05, r, h - 0.1, color, 10);
    B.box(cx - r * 1.4, cy - r * 1.4, z + h - 0.05, r * 2.8, r * 2.8, 0.05, color);
  }
}

// Classical pediment over a portico: a gable whose triangle faces +y.
function pediment(B, x0, x1, y0, y1, z, h, color = WHITE) {
  B.gable(x0, y0, z, x1 - x0, y1 - y0, h, color, color, 'y', 0.03);
}

// ---- Victoria Memorial --------------------------------------------------------------------
// White marble on a broad plinth: a great central dome with a bronze angel on
// top, corner towers with cupolas, colonnaded porches and long wings.
export function victoriaMemorial(B, x, y, z) {
  const M = MARBLE, SH = '#e6e1d6';
  const W = 5.6, D = 3.6, cx = x + W / 2, cy = y + D / 2;
  B.box(x - 0.3, y - 0.3, z, W + 0.6, D + 0.6, 0.16, '#e8e2d6');
  B.box(x - 0.15, y - 0.15, z + 0.16, W + 0.3, D + 0.3, 0.12, SH);
  const z0 = z + 0.28;
  // Wings and central block.
  B.box(x, y + 0.6, z0, W, D - 1.2, 0.95, M);
  B.box(cx - 1.25, y, z0, 2.5, D, 1.15, M);
  for (const face of ['y', 'x']) {
    const b = face === 'y' ? y + D - 0.6 : x + W, a0 = face === 'y' ? x : y + 0.6, len = face === 'y' ? W : D - 1.2;
    for (let k = 0; k < Math.round(len / 0.45); k++) {
      const u = a0 + (k + 0.5) * (len / Math.round(len / 0.45));
      if (face === 'y' && Math.abs(u - cx) < 1.3) continue;
      B.window(face, u, b, z0 + 0.48, 0.16, 0.36, { arch: true, trim: SH, glass: '#9fb4c8', mullions: false, hood: 'arch' });
    }
  }
  B.cornice(x, y + 0.6, z0 + 0.92, W, D - 1.2, SH);
  // Front porch: columns and a pediment.
  columns(B, 'y', cx - 1.0, cx + 1.0, y + D + 0.15, z0, 0.95, 6, M, 0.06);
  B.box(cx - 1.1, y + D - 0.05, z0 + 0.95, 2.2, 0.3, 0.12, M);
  pediment(B, cx - 1.1, cx + 1.1, y + D - 0.05, y + D + 0.25, z0 + 1.07, 0.32, M);
  B.cornice(cx - 1.25, y, z0 + 1.12, 2.5, D, SH);
  // Corner towers with cupolas.
  for (const [tx, ty] of [[x + 0.35, y + D - 0.95], [x + W - 0.35, y + D - 0.95], [x + W - 0.35, y + 0.95], [x + 0.35, y + 0.95]]) {
    B.box(tx - 0.32, ty - 0.32, z0, 0.64, 0.64, 1.35, M);
    B.cornice(tx - 0.32, ty - 0.32, z0 + 1.32, 0.64, 0.64, SH);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; B.cyl(tx + Math.cos(a) * 0.2, ty + Math.sin(a) * 0.2, z0 + 1.4, 0.025, 0.3, M, 6); }
    B.cyl(tx, ty, z0 + 1.7, 0.25, 0.05, M, 14);
    B.dome(tx, ty, z0 + 1.75, 0.24, 0.3, M);
    B.cone(tx, ty, z0 + 2.04, 0.04, 0.16, M, 6);
  }
  // The great dome: drum with windows, dome, lantern, and the angel.
  B.box(cx - 1.05, cy - 1.05, z0 + 1.15, 2.1, 2.1, 0.3, M);
  B.cyl(cx, cy, z0 + 1.45, 0.95, 0.5, M, 32);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; B.cyl(cx + Math.cos(a) * 0.97, cy + Math.sin(a) * 0.97, z0 + 1.45, 0.04, 0.5, SH, 6); }
  B.cyl(cx, cy, z0 + 1.95, 1.0, 0.06, SH, 32);
  B.dome(cx, cy, z0 + 2.0, 0.95, 1.15, M);
  B.ribs(cx, cy, z0 + 2.0, 0.95, 1.15, SH, 16);
  B.cyl(cx, cy, z0 + 3.1, 0.18, 0.22, M, 12); B.dome(cx, cy, z0 + 3.32, 0.18, 0.18, M);
  // The angel of victory: a dark bronze figure with wings, a trumpet.
  const az = z0 + 3.5;
  B.cyl(cx, cy, az, 0.05, 0.1, '#4a4a3f', 8);
  B.push(B.at(new THREE.CapsuleGeometry(0.04, 0.12, 4, 8), cx, cy, az + 0.2), '#4a4a3f');
  B.sphere(cx, cy, az + 0.33, 0.035, '#4a4a3f', 8);
  for (const s of [-1, 1]) B.push(B.at(new THREE.BoxGeometry(0.02, 0.16, 0.1).rotateX(s * 0.5), cx - 0.02, cy + s * 0.07, az + 0.26), '#4a4a3f');
  B.cyl(cx + 0.06, cy, az + 0.3, 0.01, 0.12, '#4a4a3f', 4);
}

// ---- Howrah Bridge ---------------------------------------------------------------------------
// The cantilever truss over the Hooghly: two great towers near the banks,
// the top chord sweeping down to a suspended span in the middle, short
// anchor arms at each end. The road runs between the two truss planes,
// footways outside them. Lamps along the top chord light it up at night.
// x0..x1: the bridge's width (truss planes inset from the edges); y0..y1: its run.
export function howrahBridge(B, x0, x1, y0, y1, deckZ) {
  const S = STEEL, SD = STEEL_D, L = y1 - y0;
  const tA = y0 + L * 0.15, tB = y1 - L * 0.15, mid = (y0 + y1) / 2;
  const TOP = deckZ + 3.4, SUS = deckZ + 2.3;
  // Top chord profile: anchor arm up to tower, down in a sag to mid, back up.
  const topAt = yy => {
    if (yy <= tA) return deckZ + 0.3 + ((yy - y0) / (tA - y0)) * (TOP - deckZ - 0.3);
    if (yy >= tB) return deckZ + 0.3 + ((y1 - yy) / (y1 - tB)) * (TOP - deckZ - 0.3);
    const u = Math.abs(yy - mid) / (mid - tA);
    return SUS + (TOP - SUS) * Math.pow(u, 1.6);
  };
  const planes = [x0 + 0.42, x1 - 0.42];
  for (const px of planes) {
    // Bottom chord along the deck, top chord along the profile.
    beam(B, [px, y0, deckZ + 0.12], [px, y1, deckZ + 0.12], 0.1, SD);
    const N = 28;
    let prev = null;
    for (let i = 0; i <= N; i++) {
      const yy = y0 + (i / N) * L, zz = topAt(yy), p = [px, yy, zz];
      if (prev) beam(B, prev, p, 0.09, S);
      // Verticals and diagonals (the K-truss look).
      beam(B, [px, yy, deckZ + 0.12], p, 0.045, S);
      if (i < N) {
        const yn = y0 + ((i + 1) / N) * L;
        beam(B, [px, yy, deckZ + 0.12], [px, yn, topAt(yn) * 0.5 + (deckZ + 0.12) * 0.5], 0.035, SD);
        beam(B, [px, yn, deckZ + 0.12], [px, yy, topAt(yy) * 0.5 + (deckZ + 0.12) * 0.5], 0.035, SD);
      }
      prev = p;
    }
    // Towers: heavy legs at each end of the main span.
    for (const ty of [tA, tB]) {
      B.box(px - 0.1, ty - 0.12, deckZ - 0.6, 0.2, 0.24, TOP - deckZ + 0.75, SD);
      B.box(px - 0.13, ty - 0.15, TOP + 0.1, 0.26, 0.3, 0.1, S);
    }
  }
  // Cross bracing over the road: portals at the towers, ties along the top.
  for (const ty of [tA, tB]) {
    beam(B, [planes[0], ty, TOP + 0.05], [planes[1], ty, TOP + 0.05], 0.12, SD);
    beam(B, [planes[0], ty, TOP - 0.6], [planes[1], ty, TOP - 0.6], 0.08, SD);
    beam(B, [planes[0], ty, TOP - 0.6], [planes[1], ty, TOP + 0.05], 0.05, S);
    beam(B, [planes[1], ty, TOP - 0.6], [planes[0], ty, TOP + 0.05], 0.05, S);
  }
  for (let i = 1; i < 14; i++) {
    const yy = y0 + (i / 14) * L, zz = topAt(yy);
    if (zz - deckZ > 1.3) beam(B, [planes[0], yy, zz], [planes[1], yy, zz], 0.045, S);
  }
  // Deck, footways and kerbs.
  B.box(x0, y0, deckZ - 0.12, x1 - x0, L, 0.12, '#9a948c');
  B.flat([[planes[0] + 0.1, y0], [planes[1] - 0.1, y0], [planes[1] - 0.1, y1], [planes[0] + 0.1, y1]], deckZ + 0.004, '#66635f');
  for (const [a, b] of [[x0, planes[0] - 0.1], [planes[1] + 0.1, x1]]) B.box(a, y0, deckZ, b - a, L, 0.05, '#c9c3b8');
  for (const xx of [x0 + 0.02, x1 - 0.06]) B.box(xx, y0, deckZ + 0.05, 0.04, L, 0.14, SD);
  for (let yy = y0 + 0.3; yy < y1; yy += 0.6) B.flat([[(x0 + x1) / 2 - 0.02, yy], [(x0 + x1) / 2 + 0.02, yy], [(x0 + x1) / 2 + 0.02, yy + 0.3], [(x0 + x1) / 2 - 0.02, yy + 0.3]], deckZ + 0.008, '#e8c33a');
  // Piers under the towers, in the water.
  for (const ty of [tA, tB]) B.box(x0 - 0.15, ty - 0.45, 0, x1 - x0 + 0.3, 0.9, deckZ - 0.12, '#9a948c');
  // The lights: a string of lamps along each top chord.
  B.withKind(KIND.lamp, () => {
    for (const px of planes) for (let i = 1; i < 40; i++) { const yy = y0 + (i / 40) * L; B.sphere(px, yy, topAt(yy) + 0.08, 0.035, '#ffd27a', 6); }
  });
  return { planes, topAt };
}

// ---- Writers' Building -----------------------------------------------------------------------
// Long, red-brick, white-trimmed government offices with a pedimented
// portico and statues along the parapet.
export function writers(B, x, y, z, W = 6.4, D = 1.6, H = 1.5) {
  B.box(x, y, z, W, D, H, BRICK);
  for (const zz of [0.5, 1.0]) B.band(x, y, z + zz, W, D, CREAM, 0.04, 0.02);
  B.pilasters(x, y, z, W, D, H, CREAM, 0.08);
  B.windows(x, y, z, W, D, H, { rowH: 0.5, colW: 0.36, ww: 0.13, wh: 0.26, arch: true, hood: 'flat', trim: CREAM, shutters: GREEN, ground: 0.1, top: 0.1 });
  const cx = x + W / 2;
  B.box(cx - 0.9, y + D, z, 1.8, 0.35, 0.08, CREAM);
  columns(B, 'y', cx - 0.85, cx + 0.85, y + D + 0.22, z + 0.08, H - 0.2, 6, CREAM, 0.05);
  B.box(cx - 0.95, y + D - 0.05, z + H - 0.12, 1.9, 0.42, 0.12, CREAM);
  pediment(B, cx - 0.95, cx + 0.95, y + D - 0.05, y + D + 0.37, z + H, 0.35, CREAM);
  B.flag(cx, y + D / 2, z + H, { h: 0.85, w: 0.42, fh: 0.27, colors: ['#f08a2c', '#f6f1e6', '#2f8f4f'], chakra: true });
  B.cornice(x, y, z + H - 0.05, W, D, CREAM);
  // Balustrade and statues on the roofline.
  for (let u = x + 0.1; u < x + W - 0.05; u += 0.07) B.box(u, y + D - 0.05, z + H + 0.02, 0.025, 0.025, 0.1, CREAM);
  for (const u of [x + 0.5, x + 1.6, cx - 1.2, cx + 1.2, x + W - 1.6, x + W - 0.5]) {
    B.box(u - 0.07, y + D - 0.12, z + H + 0.02, 0.14, 0.14, 0.12, CREAM);
    B.push(B.at(new THREE.CapsuleGeometry(0.035, 0.1, 4, 6), u, y + D - 0.05, z + H + 0.24), '#e8e2d6');
    B.sphere(u, y + D - 0.05, z + H + 0.35, 0.03, '#e8e2d6', 6);
  }
}

// ---- New Market: red-brick Gothic market hall with a clock tower -------------------------------
export function newMarket(B, x, y, z) {
  const W = 5.0, D = 2.4, H = 1.0;
  B.box(x, y, z, W, D, H, BRICK);
  B.band(x, y, z + 0.5, W, D, CREAM, 0.035, 0.02);
  B.windows(x, y, z, W, D, H, { rowH: 0.45, colW: 0.42, ww: 0.16, wh: 0.26, arch: true, hood: 'arch', trim: CREAM, ground: 0.05 });
  B.gable(x, y, z + H, W, D, 0.55, '#7d6b62', BRICK, 'x');
  // Shopfronts with awnings along the street.
  const AW = ['#e8c33a', '#2f6fb3', '#d9534f', '#5e9a4a'];
  for (let i = 0; i < 6; i++) B.awning('y', x + 0.15 + i * 0.8, x + 0.85 + i * 0.8, y + D, z + 0.42, 0.25, [AW[i % 4], '#f6f1e6']);
  B.text('y', x + 2.1, y + D + 0.025, z + 0.57, 2.4, 0.22, 'নিউ মার্কেট', { bg: CREAM, color: BRICK_D, glow: 0.4 });
  // The clock tower at the corner.
  const tx = x + W - 0.75, ty = y + D - 0.75;
  B.box(tx - 0.42, ty - 0.42, z, 0.84, 0.84, 2.9, BRICK);
  for (const zz of [0.9, 1.8, 2.5]) B.band(tx - 0.42, ty - 0.42, z + zz, 0.84, 0.84, CREAM, 0.04, 0.03);
  for (const face of ['y', 'x']) {
    const [a, b] = face === 'y' ? [tx, ty + 0.42] : [ty, tx + 0.42];
    B.window(face, a, b, z + 1.3, 0.16, 0.4, { arch: true, trim: CREAM, mullions: false, hood: 'arch' });
    B.clock(face, a, b, z + 2.15, 0.22);
  }
  B.push(B.at(new THREE.ConeGeometry(0.62, 0.9, 4).rotateY(Math.PI / 4), tx, ty, z + 2.9 + 0.45), '#7d6b62');
  for (const [dx, dy] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) B.cone(tx + dx, ty + dy, z + 2.9, 0.07, 0.35, BRICK, 6);
  B.cyl(tx, ty, z + 3.8, 0.012, 0.3, IRON, 4);
}

// ---- Shaheed Minar ------------------------------------------------------------------------------
// The tall tower on the Maidan: an Egyptian-style base, a fluted column, two
// balconies near the top and a little Turkish-style dome.
export function shaheedMinar(B, x, y, z) {
  const C = '#e9dcc2';
  B.box(x - 0.55, y - 0.55, z, 1.1, 1.1, 0.25, '#d8c8a8');
  B.cyl(x, y, z + 0.25, 0.42, 0.35, C, 10, 0.34);
  B.cyl(x, y, z + 0.6, 0.24, 3.4, C, 14, 0.18);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; B.cyl(x + Math.cos(a) * 0.21, y + Math.sin(a) * 0.21, z + 0.6, 0.02, 3.2, '#ddcfb4', 4, 0.016); }
  for (const zz of [3.4, 3.85]) {
    B.cyl(x, y, z + zz, 0.32, 0.06, C, 16);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; B.box(x + Math.cos(a) * 0.3 - 0.01, y + Math.sin(a) * 0.3 - 0.01, z + zz + 0.06, 0.02, 0.02, 0.08, C); }
  }
  B.cyl(x, y, z + 4.0, 0.16, 0.3, C, 12);
  B.dome(x, y, z + 4.3, 0.17, 0.22, C);
  B.cone(x, y, z + 4.5, 0.03, 0.14, GOLD, 6);
  B.withKind(KIND.lamp, () => B.sphere(x, y + 0.33, z + 3.5, 0.03, '#ffd27a', 6));
}

// ---- St Paul's Cathedral: white Indo-Gothic with a tall central tower ----------------------------
export function cathedral(B, x, y, z) {
  const W = '#f1ede4', T = '#d9d2c4';
  B.box(x, y + 0.6, z, 4.2, 1.6, 1.3, W);
  B.gable(x, y + 0.6, z + 1.3, 4.2, 1.6, 0.6, '#8a8f99', W, 'x');
  B.box(x + 1.5, y, z, 1.2, 2.8, 1.1, W);
  B.gable(x + 1.5, y, z + 1.1, 1.2, 2.8, 0.5, '#8a8f99', W, 'y');
  for (let i = 0; i < 7; i++) {
    const u = x + 0.3 + i * 0.6;
    if (u > x + 1.4 && u < x + 2.8) continue;
    B.window('y', u, y + 2.2, z + 0.6, 0.14, 0.5, { arch: true, trim: T, glass: '#7a9cc8', mullions: false });
    B.box(u + 0.25, y + 2.2, z, 0.08, 0.1, 1.3, T);                               // buttresses
  }
  B.window('y', x + 2.1, y + 2.8, z + 0.65, 0.4, 0.5, { arch: true, trim: T, glass: '#7a9cc8', hood: 'tri' });
  B.disc('y', x + 2.1, y + 2.8, z + 1.3, 0.13, '#7a9cc8');
  for (let i = 0; i < 2; i++) B.window('x', y + 1.0 + i * 0.7, x + 4.2, z + 0.6, 0.14, 0.5, { arch: true, trim: T, glass: '#7a9cc8', mullions: false });
  // The central tower with pinnacles.
  const tx = x + 2.1, ty = y + 1.4;
  B.box(tx - 0.45, ty - 0.45, z + 1.3, 0.9, 0.9, 1.7, W);
  for (const face of ['y', 'x']) B.window(face, face === 'y' ? tx : ty, face === 'y' ? ty + 0.45 : tx + 0.45, z + 2.3, 0.16, 0.55, { arch: true, trim: T, glass: '#3a3340', mullions: false });
  B.band(tx - 0.45, ty - 0.45, z + 2.95, 0.9, 0.9, T, 0.05, 0.03);
  for (let u = 0; u < 4; u++) { B.box(tx - 0.45 + u * 0.27, ty + 0.38, z + 3.0, 0.08, 0.08, 0.1, W); B.box(tx + 0.38, ty - 0.45 + u * 0.27, z + 3.0, 0.08, 0.08, 0.1, W); }
  for (const [dx, dy] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) { B.box(tx + dx - 0.06, ty + dy - 0.06, z + 3.0, 0.12, 0.12, 0.25, W); B.cone(tx + dx, ty + dy, z + 3.25, 0.06, 0.4, W, 4); }
}

// Birla-style planetarium: a round drum with a stupa-like dome.
export function planetarium(B, x, y, z) {
  B.cyl(x, y, z, 1.15, 0.12, '#e3dccd', 28);
  B.cyl(x, y, z + 0.12, 1.0, 0.6, '#f1ede4', 28);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; B.box(x + Math.cos(a) * 0.99 - 0.04, y + Math.sin(a) * 0.99 - 0.04, z + 0.12, 0.08, 0.08, 0.6, '#ddd5c4'); }
  B.cyl(x, y, z + 0.72, 1.05, 0.06, '#ddd5c4', 28);
  B.dome(x, y, z + 0.78, 0.9, 0.85, '#f6f3ec');
  B.cyl(x, y, z + 1.6, 0.15, 0.12, '#ddd5c4', 10); B.cone(x, y, z + 1.72, 0.12, 0.3, GOLD, 10);
}

// ---- Prinsep Ghat: a white Palladian porch by the river ----------------------------------------
export function prinsepGhat(B, x, y, z) {
  const W = '#f6f2ea';
  B.box(x - 0.15, y - 0.15, z, 2.5, 1.7, 0.18, '#e3dccd');
  B.box(x, y, z + 0.18, 2.2, 1.4, 0.06, W);
  columns(B, 'y', x + 0.1, x + 2.1, y + 1.35, z + 0.24, 0.85, 6, W, 0.06);
  columns(B, 'x', y + 0.1, y + 1.3, x + 2.15, z + 0.24, 0.85, 4, W, 0.06);
  columns(B, 'y', x + 0.1, x + 2.1, y + 0.05, z + 0.24, 0.85, 6, W, 0.06);
  B.box(x - 0.05, y - 0.05, z + 1.09, 2.3, 1.5, 0.14, W);
  B.cornice(x - 0.05, y - 0.05, z + 1.2, 2.3, 1.5, '#e3dccd');
  pediment(B, x - 0.05, x + 2.25, y + 1.0, y + 1.45, z + 1.23, 0.35, W);
  B.gable(x - 0.05, y - 0.05, z + 1.23, 2.3, 1.05, 0.3, '#e3dccd', W, 'x');
}

// ---- College Street -------------------------------------------------------------------------------
// A book stall: a tiny plank booth stacked to the ceiling with books.
export function bookStall(B, r, x, y, z) {
  const COLS = ['#c8372d', '#2f6fb3', '#e8c33a', '#5e9a4a', '#7b5ea7', '#f6f1e6', '#e2732f', '#3a3340'];
  B.box(x - 0.3, y - 0.2, z, 0.6, 0.4, 0.62, '#8a6a45');
  B.box(x - 0.27, y + 0.15, z + 0.05, 0.54, 0.06, 0.5, '#5a3a2a');
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) B.box(x - 0.26 + i * 0.087, y + 0.2, z + 0.07 + row * 0.12, 0.07, 0.03, 0.09 + r() * 0.02, pick(r, COLS));
  for (let i = 0; i < 4; i++) B.box(x - 0.28 + i * 0.14, y + 0.22, z + 0.0, 0.12, 0.1, 0.03 + r() * 0.04, pick(r, COLS));
  B.box(x - 0.34, y - 0.24, z + 0.62, 0.68, 0.52, 0.03, '#8a8f99');
  B.box(x - 0.34, y + 0.26, z + 0.5, 0.68, 0.02, 0.14, '#2f6fb3');
  B.text('y', x, y + 0.28, z + 0.505, 0.6, 0.13, 'বই', { bg: '#2f6fb3', color: '#fbf7ee' });
}

// Old coffee house: tall arched windows, a first-floor hall glowing at night.
export function coffeeHouse(B, x, y, z, W = 2.6, D = 1.6, H = 1.4) {
  const WALL = '#e8dcc0';
  B.box(x, y, z, W, D, H, WALL);
  B.band(x, y, z + 0.6, W, D, '#c9b48e', 0.04, 0.02);
  B.text('y', x + W / 2, y + D + 0.035, z + 0.55, 1.5, 0.18, 'কফি হাউস', { bg: GREEN, color: '#f6efd8', glow: 0.5 });
  for (let i = 0; i < 4; i++) {
    B.window('y', x + 0.35 + i * 0.63, y + D, z + 0.95, 0.22, 0.42, { arch: true, trim: '#f6f1e6', glass: '#d8b46a', mullions: false, lightsAt: 0.02, hood: 'arch' });
    B.door('y', x + 0.35 + i * 0.63, y + D, z, { doorColor: GREEN });
  }
  for (let i = 0; i < 2; i++) B.window('x', y + 0.45 + i * 0.7, x + W, z + 0.95, 0.22, 0.42, { arch: true, trim: '#f6f1e6', glass: '#d8b46a', mullions: false, lightsAt: 0.02 });
  B.cornice(x, y, z + H - 0.05, W, D, '#c9b48e');
}

// A colonial college front: columns, a pediment, a lawn before it.
export function college(B, x, y, z, W = 4.0, D = 1.5, H = 1.35) {
  B.box(x, y, z, W, D, H, '#e7d9b8');
  B.windows(x, y, z, W, D, H, { rowH: 0.5, colW: 0.4, ww: 0.13, wh: 0.28, arch: false, hood: 'flat', trim: WHITE, shutters: GREEN, ground: 0.12 });
  columns(B, 'y', x + W / 2 - 0.8, x + W / 2 + 0.8, y + D + 0.2, z, H - 0.12, 6, WHITE, 0.055);
  B.box(x + W / 2 - 0.9, y + D - 0.05, z + H - 0.12, 1.8, 0.4, 0.12, WHITE);
  pediment(B, x + W / 2 - 0.9, x + W / 2 + 0.9, y + D - 0.05, y + D + 0.35, z + H, 0.3, WHITE);
  B.cornice(x, y, z + H - 0.05, W, D, WHITE);
}

// ---- north Kolkata house -------------------------------------------------------------------------
// Pastel walls weathered in patches, green louvred shutters, a wrought-iron
// balcony, a rooftop railing, the odd potted plant and a hanging lamp.
export function kolkataHouse(B, r, { x, y, z, w, d, h, wall, shops = false }) {
  wall = wall ?? pick(r, ['#e8cf96', '#cfe0e3', '#f0c9b6', '#e3d6b6', '#d6e2c4', '#e6b8a8']);
  const stain = shade(wall, 0.85);
  B.box(x, y, z, w, d, h, wall);
  for (let i = 0; i < 5; i++) B.rel('y', x + r() * (w - 0.4), y + d - 0.003, z + 0.2 + r() * (h - 0.6), 0.2 + r() * 0.25, 0.006, 0.15 + r() * 0.2, stain);
  const FH = 0.5, floors = Math.max(1, Math.floor((h - 0.1) / FH));
  for (let f = 0; f < floors; f++) {
    const zc = z + 0.08 + (f + 0.55) * FH;
    for (const face of ['y', 'x']) {
      const len = face === 'y' ? w : d, a0 = face === 'y' ? x : y, b = face === 'y' ? y + d : x + w;
      const n = Math.max(1, Math.round(len / 0.42));
      for (let k = 0; k < n; k++) {
        const u = a0 + (k + 0.5) * (len / n);
        if (f === 0 && shops && face === 'y') { shopFront(B, r, u, b, z, len / n - 0.08); continue; }
        if (f === 0 && face === 'y' && k === Math.floor(n / 2)) {
          B.door('y', u, b, z, { doorColor: GREEN, trim: WHITE });
          if (r() < 0.75) B.text('y', u, b + 0.01, z + 0.47, 0.44, 0.1, pick(r, ['শান্তি নিবাস', 'মাতৃ ভবন', 'আনন্দ নিবাস', 'দত্ত বাড়ি', 'বসু ভবন', 'স্নেহ নীড়']), { bg: '#f6f1e6', color: '#3a3340' });   // the house's name over its door
          continue;
        }
        B.window(face, u, b, zc, 0.14, 0.28, { trim: WHITE, glass: GREEN, mullions: false, sill: true, shutters: GREEN, arch: f > 0 && r() < 0.4 });
      }
    }
    if (f >= 1 && w > 1.0) {
      const a0 = x + 0.2, a1 = x + w - 0.2;
      B.balcony('y', a0, a1, y + d, zc - FH / 2 + 0.04, WHITE, IRON);
      if (r() < 0.6) B.ico(a0 + 0.15, y + d + 0.1, zc - FH / 2 + 0.12, 0.06, '#5e9a4a');
    }
  }
  B.band(x, y, z + h - 0.03, w, d, stain, 0.04, 0.02);
  for (let u = x + 0.05; u < x + w; u += 0.09) B.box(u, y + d - 0.03, z + h, 0.015, 0.015, 0.14, IRON);
  B.box(x, y + d - 0.035, z + h + 0.13, w, 0.02, 0.02, IRON);
  if (r() < 0.5) P.waterTank(B, x + w * 0.3, y + d * 0.35, z + h, 0.8, '#3a3340');
  // A peepul sapling growing out of the old parapet, as they do.
  if (r() < 0.45) B.ico(x + w - 0.12, y + d - 0.1, z + h + 0.06, 0.08 + r() * 0.04, '#5e9a4a');
  if (r() < 0.4) P.laundry(B, x + 0.1, y + d * 0.5, x + w - 0.1, y + d * 0.5, z + h + 0.05, r);
}
// A ground-floor shop: open front with goods, a hand-painted signboard above.
const SIGNS = ['#c8372d', '#2f6fb3', '#e8c33a', '#2f6b4f', '#e2732f', '#f6f1e6'];
function shopFront(B, r, u, b, z, w) {
  B.rel('y', u - w / 2, b - 0.004, z, w, 0.02, 0.36, '#3a3340');
  B.withKind(glassKind(0.02 + r() * 0.06), () => B.rel('y', u - w / 2 + 0.03, b, z + 0.02, w - 0.06, 0.02, 0.3, '#d8b46a'));
  for (let i = 0; i < 3; i++) B.rel('y', u - w / 2 + 0.05 + i * (w / 3), b + 0.02, z + 0.02, w / 3 - 0.06, 0.05, 0.08 + r() * 0.06, pick(r, ['#e8dcc0', '#c86a4c', '#e8c33a', '#5e9a4a', '#d8c3a0']));
  const c = pick(r, SIGNS);
  B.rel('y', u - w / 2, b - 0.004, z + 0.38, w, 0.04, 0.13, c);
  B.text('y', u, b + 0.036, z + 0.385, w * 0.97, 0.12, pick(r, SHOP_WORDS), { bg: c, color: c === '#f6f1e6' || c === '#e8c33a' ? '#8a2a22' : '#f6f1e6', glow: 0.5 });
}

// Red pillar post box.
export function pillarBox(B, x, y, z) {
  B.cyl(x, y, z, 0.07, 0.3, '#c8372d', 12);
  B.dome(x, y, z + 0.3, 0.08, 0.06, '#c8372d');
  B.rel('y', x - 0.04, y + 0.065, z + 0.22, 0.08, 0.01, 0.015, '#2b2527');
}

// ---- Nakhoda Masjid: red sandstone, three domes, two tall minarets -----------------------------------
export function nakhoda(B, x, y, z) {
  const RS = '#b8553f', CR = '#f1e3c8', DOME = '#f4ecdc';
  const W = 3.4, D = 2.4;
  B.box(x - 0.1, y - 0.1, z, W + 0.2, D + 0.2, 0.12, '#d8c3a0');
  const z0 = z + 0.12;
  B.box(x, y, z0, W, D, 1.05, RS);
  for (let i = 0; i < 6; i++) B.window('y', x + 0.3 + i * 0.56, y + D, z0 + 0.45, 0.18, 0.4, { arch: true, trim: CR, glass: '#5a3a36', mullions: false, sill: false });
  for (let i = 0; i < 3; i++) B.window('x', y + 0.45 + i * 0.75, x + W, z0 + 0.45, 0.18, 0.4, { arch: true, trim: CR, glass: '#5a3a36', mullions: false, sill: false });
  B.band(x, y, z0 + 1.0, W, D, CR, 0.05, 0.03);
  for (let u = x + 0.05; u < x + W; u += 0.17) B.box(u, y + D - 0.06, z0 + 1.05, 0.08, 0.06, 0.1, RS);
  // The great gateway arch at the centre of the front.
  const gx = x + W / 2;
  B.box(gx - 0.55, y + D - 0.2, z0, 1.1, 0.4, 1.55, RS);
  B.window('y', gx, y + D + 0.2, z0 + 0.62, 0.5, 0.7, { arch: true, trim: CR, glass: '#4a2f2c', mullions: false, sill: false, hood: 'arch', lightsAt: 0.05 });
  B.band(gx - 0.55, y + D - 0.2, z0 + 1.5, 1.1, 0.4, CR, 0.04, 0.02);
  for (const dx of [-0.45, 0.45]) { B.cyl(gx + dx, y + D + 0.1, z0 + 1.55, 0.05, 0.25, CR, 8); B.dome(gx + dx, y + D + 0.1, z0 + 1.8, 0.07, 0.1, DOME); }
  // Three onion domes on drums.
  const onion = (cx, cy, zb, R) => {
    B.cyl(cx, cy, zb, R * 0.85, R * 0.5, CR, 16);
    B.push(B.at(new THREE.SphereGeometry(R, 18, 12).scale(1, 1.15, 1), cx, cy, zb + R * 0.5 + R * 0.9), DOME);
    B.cone(cx, cy, zb + R * 0.5 + R * 1.95, R * 0.3, R * 0.6, DOME, 10);
    B.cyl(cx, cy, zb + R * 2.9, 0.012, R * 0.6, GOLD, 4);
  };
  onion(gx, y + D * 0.45, z0 + 1.05, 0.48);
  onion(x + 0.75, y + D * 0.45, z0 + 1.05, 0.32);
  onion(x + W - 0.75, y + D * 0.45, z0 + 1.05, 0.32);
  // Minarets at the front corners: banded shafts, balconies, little cupolas.
  for (const mx of [x + 0.18, x + W - 0.18]) {
    const my = y + D - 0.18;
    B.cyl(mx, my, z0, 0.16, 3.0, RS, 12, 0.12);
    for (const zz of [0.9, 1.8, 2.6]) { B.cyl(mx, my, z0 + zz, 0.2, 0.06, CR, 12); B.cyl(mx, my, z0 + zz - 0.06, 0.15, 0.06, CR, 12); }
    B.cyl(mx, my, z0 + 3.0, 0.14, 0.06, CR, 12);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; B.cyl(mx + Math.cos(a) * 0.1, my + Math.sin(a) * 0.1, z0 + 3.06, 0.015, 0.22, CR, 4); }
    B.dome(mx, my, z0 + 3.28, 0.13, 0.17, DOME); B.cone(mx, my, z0 + 3.44, 0.03, 0.14, GOLD, 6);
    B.withKind(KIND.lamp, () => B.sphere(mx, my + 0.2, z0 + 2.65, 0.03, '#ffd27a', 6));
  }
}

// ---- Bengal temple with a curved (chala) roof, for Kalighat ---------------------------------------
export function chalaTemple(B, x, y, z) {
  const WH = '#f2ede4', RED = '#c8372d', OR = '#e2732f';
  B.box(x - 0.2, y - 0.2, z, 2.4, 2.4, 0.22, '#e3d8c4');
  const z0 = z + 0.22, cx = x + 1.0, cy = y + 1.0;
  B.box(x, y, z0, 2.0, 2.0, 0.85, WH);
  for (const zz of [0.12, 0.75]) B.band(x, y, z0 + zz, 2.0, 2.0, RED, 0.04, 0.02);
  for (const face of ['y', 'x']) B.window(face, face === 'y' ? cx : cy, face === 'y' ? y + 2.0 : x + 2.0, z0 + 0.4, 0.3, 0.4, { arch: true, trim: OR, glass: '#4a2f2c', mullions: false, sill: false, lightsAt: 0.04 });
  // The chala roof: a hipped roof with curved, drooping eaves, then a second
  // smaller tier (atchala), a pot-shaped finial and a trident.
  const roof = (zb, R, h) => {
    B.push(B.at(new THREE.ConeGeometry(R, h, 4, 1).rotateY(Math.PI / 4), cx, cy, zb + h / 2), WH);
    for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) beam(B, [cx + dx * R * 0.7, cy + dy * R * 0.7, zb], [cx, cy, zb + h], 0.03, RED);
    B.cyl(cx, cy, zb - 0.04, R * 0.72, 0.05, OR, 4);
  };
  roof(z0 + 0.85, 1.55, 0.7);
  B.box(cx - 0.45, cy - 0.45, z0 + 1.2, 0.9, 0.9, 0.45, WH);
  roof(z0 + 1.65, 0.85, 0.5);
  B.sphere(cx, cy, z0 + 2.2, 0.09, GOLD, 8);
  B.flag(cx, cy, z0 + 2.27, { h: 0.25, w: 0.22, fh: 0.13, colors: [RED], tri: true });
  for (const dx of [-0.05, 0, 0.05]) B.cyl(cx + dx, cy, z0 + 2.52, 0.008, 0.08, '#3a3436', 3);
}
// The natmandir: an open pillared hall before the temple.
export function natmandir(B, x, y, z, W = 2.0, D = 1.4) {
  B.box(x, y, z, W, D, 0.12, '#e3d8c4');
  for (const [px, py] of [[0.1, 0.1], [W - 0.1, 0.1], [0.1, D - 0.1], [W - 0.1, D - 0.1], [W / 2, D - 0.1], [W / 2, 0.1]]) B.cyl(x + px, y + py, z + 0.12, 0.045, 0.7, '#f2ede4', 8);
  B.box(x - 0.08, y - 0.08, z + 0.82, W + 0.16, D + 0.16, 0.08, '#f2ede4');
  B.band(x - 0.08, y - 0.08, z + 0.8, W + 0.16, D + 0.16, '#c8372d', 0.03, 0.01);
  B.withKind(KIND.lamp, () => { for (let i = 0; i < 6; i++) B.sphere(x + 0.15 + i * (W - 0.3) / 5, y + D + 0.09, z + 0.78, 0.025, '#ffd27a', 5); });
}

// ---- South Park Street Cemetery: obelisks, urns and domed mausoleums ---------------------------------
export function obelisk(B, x, y, z, h = 1.4) {
  const S = '#cfc6b4';
  B.box(x - 0.22, y - 0.22, z, 0.44, 0.44, 0.2, '#bdb4a2');
  B.box(x - 0.16, y - 0.16, z + 0.2, 0.32, 0.32, 0.2, S);
  B.cyl(x, y, z + 0.4, 0.15, h, S, 4, 0.06);
  B.cone(x, y, z + 0.4 + h, 0.06 * 1.2, 0.14, S, 4);
}
export function mausoleum(B, x, y, z) {
  const S = '#d6cdbb', M = '#bdb4a2';
  B.box(x - 0.45, y - 0.45, z, 0.9, 0.9, 0.12, M);
  for (const [dx, dy] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) B.cyl(x + dx, y + dy, z + 0.12, 0.05, 0.55, S, 8);
  B.box(x - 0.4, y - 0.4, z + 0.67, 0.8, 0.8, 0.1, S);
  B.dome(x, y, z + 0.77, 0.34, 0.35, S);
  B.cone(x, y, z + 1.1, 0.06, 0.14, S, 8);
  B.box(x - 0.18, y - 0.25, z + 0.12, 0.36, 0.5, 0.2, M);
}

// ---- Park Street ------------------------------------------------------------------------------------
// A pastel tea room: arched windows, a striped awning, cake in the window.
export function tearoom(B, x, y, z, W = 2.4, D = 1.5, H = 1.3) {
  const P0 = '#f2c9c4', T = '#f6f1e6';
  B.box(x, y, z, W, D, H, P0);
  for (let i = 0; i < 3; i++) B.window('y', x + 0.4 + i * 0.8, y + D, z + 0.32, 0.4, 0.4, { arch: true, trim: T, glass: '#f4d9a8', mullions: true, lightsAt: 0.02, box: '#e88fb4' });
  B.awning('y', x + 0.1, x + W - 0.1, y + D, z + 0.62, 0.26, ['#2f6b4f', T]);
  B.text('y', x + W / 2, y + D + 0.01, z + 0.92, 1.0, 0.18, 'চা ঘর', { bg: '#2f6b4f', color: '#f6f1e6', glow: 0.5 });
  B.windows(x, y + 0, z + 0.72, W, D, H - 0.72, { rowH: 0.45, colW: 0.5, ww: 0.14, wh: 0.24, trim: T, faces: ['y', 'x'], ground: 0.05, shutters: '#2f6b4f' });
  B.cornice(x, y, z + H - 0.05, W, D, T);
  for (let u = x + 0.1; u < x + W; u += 0.08) B.box(u, y + D - 0.04, z + H, 0.02, 0.02, 0.1, T);
}
// An arch of festival lights spanning a street (Park Street at Christmas).
export function lightArch(B, x, y0, y1, z, color = '#ffd27a') {
  const span = y1 - y0, R = span / 2, cy = (y0 + y1) / 2;
  for (const py of [y0, y1]) B.cyl(x, py, z, 0.03, 1.1, '#3a3436', 6);
  B.push(B.at(new THREE.TorusGeometry(R, 0.02, 4, 24, Math.PI).rotateY(Math.PI / 2).scale(1, 0.5, 1), x, cy, z + 1.1), '#3a3436');
  B.withKind(KIND.lamp, () => {
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI; B.sphere(x, cy - Math.cos(a) * R, z + 1.1 + Math.sin(a) * R * 0.5, 0.03, i % 3 ? color : '#ff8a8a', 5); }
    for (let k = 0; k < 6; k++) for (const py of [y0, y1]) B.sphere(x + 0.04, py, z + 0.2 + k * 0.16, 0.025, k % 2 ? '#9fd2ff' : color, 5);
  });
}

// ---- Vidyasagar Setu: the cable-stayed bridge downstream -------------------------------------------
// H-shaped pylons on piers in the river, white cables fanning down to both
// deck edges, a light on each pylon top.
export function vidyasagarSetu(B, x0, x1, y0, y1, deckZ, towers) {
  const W = '#ecebe6', C = '#f6f5f1';
  B.box(x0, y0, deckZ - 0.12, x1 - x0, y1 - y0, 0.12, '#bdb8ae');
  B.flat([[x0 + 0.15, y0], [x1 - 0.15, y0], [x1 - 0.15, y1], [x0 + 0.15, y1]], deckZ + 0.004, '#66635f');
  for (const xx of [x0, x1 - 0.06]) B.box(xx, y0, deckZ, 0.06, y1 - y0, 0.1, W);
  for (let yy = y0 + 0.3; yy < y1; yy += 0.6) B.flat([[(x0 + x1) / 2 - 0.02, yy], [(x0 + x1) / 2 + 0.02, yy], [(x0 + x1) / 2 + 0.02, yy + 0.3], [(x0 + x1) / 2 - 0.02, yy + 0.3]], deckZ + 0.008, '#f6f2ea');
  const TOP = deckZ + 3.0;
  for (const ty of towers) {
    B.box(x0 - 0.35, ty - 0.45, 0, x1 - x0 + 0.7, 0.9, deckZ - 0.12, '#bdb8ae');
    for (const px of [x0 - 0.12, x1 + 0.02]) B.box(px, ty - 0.12, deckZ - 0.6, 0.12, 0.24, TOP - deckZ + 0.6, W);
    for (const zz of [deckZ + 1.9, TOP - 0.1]) B.box(x0 - 0.12, ty - 0.1, zz, x1 - x0 + 0.26, 0.2, 0.12, W);
    B.withKind(KIND.lamp, () => { for (const px of [x0 - 0.06, x1 + 0.08]) B.sphere(px, ty, TOP + 0.06, 0.045, '#ff6b5a', 6); });
    // Cables: a fan from near the top of each leg to the deck edge, both ways.
    for (const px of [x0 - 0.06, x1 + 0.08]) for (let i = 1; i <= 9; i++) for (const s of [-1, 1]) {
      const dy = 0.35 + i * 0.36, ey = ty + s * dy;
      if (ey < y0 + 0.1 || ey > y1 - 0.1) continue;
      beam(B, [px, ty, TOP - 0.15 - i * 0.07], [px < x0 ? x0 + 0.03 : x1 - 0.03, ey, deckZ + 0.08], 0.012, C);
    }
  }
}

// ---- the National Library (Belvedere House) ------------------------------------------------------
// An Italianate mansion in pale ochre: two storeys of tall windows, a double
// portico of white columns at the centre, a balustraded roofline, long wings.
export function library(B, x, y, z, W = 6.8, D = 2.2, H = 1.7) {
  const WALL = '#ecd29a', T = '#f8f2e4';
  B.box(x - 0.1, y - 0.1, z, W + 0.2, D + 0.2, 0.12, '#e3d6bc');
  const z0 = z + 0.12;
  B.box(x, y, z0, W, D, H, WALL);
  B.band(x, y, z0 + H * 0.5, W, D, T, 0.05, 0.03);
  B.windows(x, y, z0, W, D, H, { rowH: H / 2, colW: 0.42, ww: 0.15, wh: 0.4, arch: false, hood: 'tri', trim: T, shutters: '#2f6b4f', ground: 0.12, top: 0.12 });
  B.pilasters(x, y, z0, W, D, H, T, 0.1);
  const cx = x + W / 2;
  // The double portico: columns over two storeys, a pediment, steps.
  B.box(cx - 1.2, y + D, z0, 2.4, 0.5, 0.06, T);
  columns(B, 'y', cx - 1.15, cx + 1.15, y + D + 0.4, z0 + 0.06, H * 0.5 - 0.06, 6, T, 0.07);
  B.box(cx - 1.2, y + D, z0 + H * 0.5 - 0.04, 2.4, 0.5, 0.08, T);
  columns(B, 'y', cx - 1.15, cx + 1.15, y + D + 0.4, z0 + H * 0.5 + 0.04, H * 0.5 - 0.04, 6, T, 0.06);
  B.box(cx - 1.25, y + D - 0.05, z0 + H, 2.5, 0.6, 0.12, T);
  B.text('y', cx, y + D + 0.55, z0 + H + 0.005, 2.3, 0.11, 'জাতীয় গ্রন্থাগার', { bg: T, color: '#5a4636' });
  pediment(B, cx - 1.25, cx + 1.25, y + D - 0.05, y + D + 0.55, z0 + H + 0.12, 0.42, T);
  for (let i = 0; i < 4; i++) B.box(cx - 1.0 + i * 0.03, y + D + 0.5 + i * 0.13, z0 - 0.12 + 0, 2.0 - i * 0.06, 0.13, 0.12 - i * 0.03, '#e3d6bc');
  B.cornice(x, y, z0 + H - 0.05, W, D, T);
  for (let u = x + 0.1; u < x + W - 0.05; u += 0.07) B.box(u, y + D - 0.05, z0 + H + 0.02, 0.025, 0.025, 0.12, T);
  for (const u of [x + 0.2, x + W - 0.2]) { B.box(u - 0.08, y + D - 0.12, z0 + H + 0.02, 0.16, 0.16, 0.16, T); B.sphere(u, y + D - 0.04, z0 + H + 0.24, 0.06, T, 8); }
}

// ---- the Indian Museum: a vast colonnaded block round a courtyard ---------------------------------------
export function indianMuseum(B, x, y, z, W = 6.6, D = 2.6, H = 1.9) {
  const WALL = '#efe2c4', T = '#faf5ea', R = '#c8574a';
  B.box(x - 0.1, y - 0.1, z, W + 0.2, D + 0.2, 0.14, '#e3d6bc');
  const z0 = z + 0.14;
  B.box(x, y, z0, W, D, H, WALL);
  // Two storeys of colonnade along the front, a deep shadowed gallery behind.
  B.box(x + 0.15, y + D - 0.02, z0, W - 0.3, 0.02, H - 0.15, '#bfae8c');
  for (const [zz, h] of [[0, H / 2 - 0.05], [H / 2, H / 2 - 0.15]]) columns(B, 'y', x + 0.15, x + W - 0.15, y + D + 0.18, z0 + zz, h, 16, T, 0.05);
  B.box(x + 0.05, y + D - 0.02, z0 + H / 2 - 0.06, W - 0.1, 0.32, 0.08, T);
  B.box(x + 0.05, y + D - 0.02, z0 + H - 0.16, W - 0.1, 0.32, 0.14, T);
  B.windows(x, y, z0, W, D, H, { rowH: H / 2, colW: 0.45, ww: 0.15, wh: 0.4, trim: T, shutters: '#2f6b4f', faces: ['x'], ground: 0.12 });
  // Central entrance block with a pediment and a red banner.
  const cx = x + W / 2;
  B.box(cx - 0.8, y + D - 0.1, z0, 1.6, 0.5, H + 0.25, WALL);
  B.window('y', cx, y + D + 0.4, z0 + 0.42, 0.42, 0.7, { arch: true, trim: T, glass: '#6b4c50', mullions: false, hood: 'arch' });
  pediment(B, cx - 0.85, cx + 0.85, y + D - 0.1, y + D + 0.4, z0 + H + 0.25, 0.4, T);
  B.box(cx + 0.45, y + D + 0.41, z0 + 0.7, 0.18, 0.01, 0.6, R);
  B.cornice(x, y, z0 + H - 0.05, W, D, T);
}

// ---- the Marble Palace: a white Palladian mansion in a garden of statues -----------------------------
export function marblePalace(B, x, y, z, W = 5.0, D = 2.2, H = 1.6) {
  const M = '#f6f3ee', T = '#e6e1d6';
  B.box(x - 0.1, y - 0.1, z, W + 0.2, D + 0.2, 0.12, '#e8e2d6');
  const z0 = z + 0.12;
  B.box(x, y, z0, W, D, H, M);
  B.windows(x, y, z0, W, D, H, { rowH: H / 2, colW: 0.45, ww: 0.15, wh: 0.4, arch: true, hood: 'arch', trim: T, shutters: '#3f7f5f', ground: 0.12 });
  const cx = x + W / 2;
  columns(B, 'y', cx - 1.2, cx + 1.2, y + D + 0.35, z0, H - 0.1, 8, M, 0.07);
  B.box(cx - 1.3, y + D - 0.05, z0 + H - 0.1, 2.6, 0.55, 0.14, M);
  pediment(B, cx - 1.3, cx + 1.3, y + D - 0.05, y + D + 0.5, z0 + H + 0.04, 0.45, M);
  B.cornice(x, y, z0 + H - 0.05, W, D, T);
  for (let u = x + 0.15; u < x + W - 0.1; u += 0.5) { B.box(u - 0.04, y + D - 0.1, z0 + H, 0.08, 0.08, 0.06, M); B.push(B.at(new THREE.CapsuleGeometry(0.035, 0.1, 4, 6), u, y + D - 0.06, z0 + H + 0.15), '#e8e4dc'); }
}
// A statue on a pedestal (white marble).
export function marbleStatue(B, x, y, z, s = 1) {
  B.box(x - 0.1 * s, y - 0.1 * s, z, 0.2 * s, 0.2 * s, 0.25 * s, '#d8d2c6');
  B.push(B.at(new THREE.CapsuleGeometry(0.05 * s, 0.16 * s, 4, 8), x, y, z + 0.25 * s + 0.13 * s), '#f2efe8');
  B.sphere(x, y, z + 0.25 * s + 0.3 * s, 0.045 * s, '#f2efe8', 8);
}

// ---- the Burmese pagoda in the Eden Gardens grounds ------------------------------------------------
export function pagoda(B, x, y, z) {
  const W = '#f2ede4', R = '#c8574a', G = GOLD;
  B.box(x - 0.6, y - 0.6, z, 1.2, 1.2, 0.15, '#e3d8c4');
  let zz = z + 0.15;
  for (let i = 0; i < 4; i++) {
    const r = 0.5 - i * 0.1;
    B.box(x - r, y - r, zz, r * 2, r * 2, 0.22, i ? W : '#e8c89a');
    B.push(B.at(new THREE.ConeGeometry(r * 1.45, 0.18, 4).rotateY(Math.PI / 4), x, y, zz + 0.31), i % 2 ? R : '#b8553f');
    zz += 0.4;
  }
  B.cone(x, y, zz, 0.08, 0.4, G, 8);
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v * f).toString(16).padStart(2, '0')).join('');
}

// ---- Durga Puja pandal ----------------------------------------------------------------------------
// A temporary temple of bamboo and painted cloth with an ornate arched front,
// the goddess and her family inside, and strings of lights that glow at night.
export function pandal(B, x, y, z, W = 2.6, D = 1.8, H = 1.6) {
  const FRONT = '#d9534f', TRIM = '#e8c33a', CLOTH = '#f2e6cf';
  B.box(x, y, z, W, D, 0.08, '#c9a476');
  B.box(x, y, z + 0.08, W, 0.05, H, CLOTH);
  B.box(x, y, z + 0.08, 0.05, D, H, CLOTH);
  B.box(x + W - 0.05, y, z + 0.08, 0.05, D, H, CLOTH);
  B.box(x - 0.05, y - 0.05, z + 0.08 + H, W + 0.1, D + 0.1, 0.06, TRIM);
  B.gable(x - 0.05, y - 0.05, z + 0.14 + H, W + 0.1, D + 0.1, 0.5, FRONT, CLOTH, 'x');
  // The front: an arch-shaped facade with layered bands of colour.
  const fy = y + D;
  B.box(x - 0.15, fy, z + 0.08, 0.45, 0.08, H + 0.5, FRONT);
  B.box(x + W - 0.3, fy, z + 0.08, 0.45, 0.08, H + 0.5, FRONT);
  B.box(x + 0.3, fy, z + H - 0.2, W - 0.6, 0.08, 0.78, FRONT);
  for (let i = 0; i < 3; i++) B.box(x - 0.15, fy + 0.08, z + 0.3 + i * 0.55, W + 0.3, 0.02, 0.05, [TRIM, '#2f6fb3', '#5e9a4a'][i]);
  B.push(B.at(new THREE.TorusGeometry(W / 2 - 0.3, 0.06, 6, 20, Math.PI), x + W / 2, fy + 0.1, z + H - 0.2), TRIM);
  B.dome(x + W / 2, fy - 0.1, z + H + 0.58, 0.28, 0.3, TRIM);
  B.text('y', x + W / 2, fy + 0.17, z + H - 0.16, 1.4, 0.24, 'দুর্গা পূজা', { bg: TRIM, color: '#a0201c', glow: 0.6 });
  // The goddess on a platform: a golden figure with many arms, a lion.
  const gx = x + W / 2, gy = y + 0.45;
  B.scaled(gx, gy, z + 0.08, 1.5, () => {
    B.box(gx - 0.8, gy - 0.2, z + 0.08, 1.6, 0.45, 0.2, '#7b3550');
    B.box(gx - 0.8, gy - 0.28, z + 0.28, 1.6, 0.06, 0.9, '#e2732f');
    B.push(B.at(new THREE.CapsuleGeometry(0.09, 0.3, 4, 8), gx, gy, z + 0.55), GOLD);
    B.sphere(gx, gy, z + 0.82, 0.08, '#f0c99a', 8);
    B.push(B.at(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16).rotateX(Math.PI / 2), gx, gy - 0.05, z + 0.85), GOLD);   // halo
    for (let i = 0; i < 10; i++) { const a = -1.2 + (i / 9) * 2.4; B.push(B.at(new THREE.CapsuleGeometry(0.014, 0.16, 3, 6).rotateX(Math.PI / 2).rotateY(a).rotateZ(0.3 * Math.sign(a)), gx + Math.sin(a) * 0.12, gy + 0.05, z + 0.62 + Math.cos(a) * 0.06), '#f0c99a'); }
    B.push(B.at(new THREE.CapsuleGeometry(0.06, 0.16, 4, 8).rotateZ(Math.PI / 2), gx + 0.2, gy + 0.12, z + 0.38), '#e8a23a');
    for (const dx of [-0.6, -0.35, 0.35, 0.6]) { B.push(B.at(new THREE.CapsuleGeometry(0.05, 0.15, 4, 8), gx + dx, gy, z + 0.45), ['#2f6fb3', '#c8372d', '#e8c33a', '#5e9a4a'][Math.round((dx + 0.6) * 3.3) % 4]); B.sphere(gx + dx, gy, z + 0.64, 0.05, '#f0c99a', 8); }
  });
  B.withKind(KIND.lamp, () => { for (const dx of [-0.9, 0.9]) B.sphere(gx + dx, y + 0.3, z + 1.4, 0.05, '#ffe2a0', 8); });
  // String lights draped across the front and roof.
  B.withKind(KIND.lamp, () => {
    for (let i = 0; i < 16; i++) { const u = x - 0.1 + (i / 15) * (W + 0.2); B.sphere(u, fy + 0.14, z + H + 0.45 - Math.sin((i / 15) * Math.PI) * 0.15, 0.025, ['#ffd27a', '#ff8a5a', '#9fd2ff'][i % 3], 5); }
    for (let i = 0; i < 10; i++) B.sphere(x + W / 2 + Math.cos((i / 10) * Math.PI) * (W / 2 - 0.3), fy + 0.16, z + H - 0.2 + Math.sin((i / 10) * Math.PI) * (W / 2 - 0.3), 0.022, '#ffd27a', 5);
  });
}

// ---- Kumartuli: idol makers' sheds ---------------------------------------------------------------
// A thatched open shed with unpainted clay figures in rows, straw frames.
export function idolShed(B, r, x, y, z, W = 2.2, D = 1.2) {
  B.box(x, y, z, W, D, 0.05, '#b9a07a');
  for (const [px, py] of [[x + 0.05, y + 0.05], [x + W - 0.1, y + 0.05], [x + 0.05, y + D - 0.1], [x + W - 0.1, y + D - 0.1]]) B.box(px, py, z, 0.05, 0.05, 0.85, '#7a5a3a');
  B.gable(x - 0.05, y - 0.05, z + 0.85, W + 0.1, D + 0.1, 0.35, '#c9a65e', '#b48a4e', 'x');
  B.box(x, y, z + 0.05, W, 0.04, 0.6, '#c9b48e');
  const CLAY = ['#a8825a', '#b9956a', '#9a7450'];
  for (let i = 0; i < Math.floor(W / 0.4); i++) {
    const px = x + 0.25 + i * 0.4, py = y + D * 0.55, h = 0.3 + r() * 0.25;
    B.box(px - 0.1, py - 0.08, z + 0.05, 0.2, 0.16, 0.06, '#8a6a45');
    if (r() < 0.35) { B.cyl(px, py, z + 0.11, 0.05, h, '#d8c08a', 6); B.cyl(px, py, z + 0.11 + h, 0.06, 0.08, '#d8c08a', 6); }   // straw frame
    else { B.push(B.at(new THREE.CapsuleGeometry(0.06, h * 0.6, 4, 8), px, py, z + 0.11 + h * 0.45), pick(r, CLAY)); B.sphere(px, py, z + 0.15 + h * 0.85, 0.055, pick(r, CLAY), 8); }
  }
}

// ---- Howrah Station: red brick with clusters of square towers --------------------------------------
export function howrahStation(B, x, y, z, W = 7.0, D = 2.4) {
  B.box(x, y, z, W, D, 1.2, BRICK);
  B.band(x, y, z + 0.55, W, D, CREAM, 0.035, 0.02);
  B.windows(x, y, z, W, D, 1.2, { rowH: 0.48, colW: 0.38, ww: 0.13, wh: 0.26, arch: true, hood: 'arch', trim: CREAM, ground: 0.08 });
  B.gable(x, y, z + 1.2, W, D, 0.45, '#6e6e6a', BRICK, 'x');
  B.text('y', x + W / 2, y + D + 0.535, z + 0.62, 1.0, 0.24, 'হাওড়া', { bg: CREAM, color: '#8a2a22', glow: 0.4 });   // on the front of the big clock tower
  const towers = [x + 0.5, x + 1.9, x + W / 2, x + W - 1.9, x + W - 0.5];
  towers.forEach((tx, i) => {
    const big = i === 2, s = big ? 0.55 : 0.4, h = big ? 2.6 : 2.0;
    for (const ty of [y + D - s - 0.02, y + 0.02]) {
      if (!big && ty < y + 0.5) continue;
      B.box(tx - s, ty, z, s * 2, s * 2, h, BRICK);
      B.band(tx - s, ty, z + h - 0.05, s * 2, s * 2, CREAM, 0.05, 0.03);
      B.push(B.at(new THREE.ConeGeometry(s * 1.4, s * 1.4, 4).rotateY(Math.PI / 4), tx, ty + s, z + h + s * 0.7), '#6e6e6a');
      if (big) B.clock('y', tx, ty + s * 2, z + h - 0.45, 0.24);
    }
  });
  // The train shed behind, and platforms.
  B.box(x + 0.3, y - 2.0, z, W - 0.6, 2.0, 0.08, '#c9c3b8');
  for (let i = 0; i < 4; i++) B.gable(x + 0.3, y - 2.0 + i * 0.5, z + 0.7, W - 0.6, 0.5, 0.18, '#8a8f99', '#8a8f99', 'x');
  for (let u = x + 0.4; u < x + W - 0.3; u += 0.9) for (let k = 0; k < 4; k++) B.cyl(u, y - 1.95 + k * 0.5, z, 0.025, 0.7, IRON, 5);
}

// ---- Dakshineswar: a nine-spired (navaratna) temple on a high plinth --------------------------------
export function navaratna(B, x, y, z) {
  const C = '#f2e6d0', R = '#c8574a';
  B.box(x - 0.2, y - 0.2, z, 2.4, 2.4, 0.4, '#e3d3b8');
  for (let i = 0; i < 6; i++) B.box(x + 0.5 + i * 0.15 - 0.2, y + 2.2, z + i * 0.065, 1.2 - i * 0.0, 0.15, 0.065, '#e3d3b8');
  const z0 = z + 0.4;
  B.box(x, y, z0, 2.0, 2.0, 0.6, C);
  for (const face of ['y', 'x']) for (let k = 0; k < 3; k++) B.window(face, (face === 'y' ? x : y) + 0.4 + k * 0.6, face === 'y' ? y + 2.0 : x + 2.0, z0 + 0.3, 0.2, 0.32, { arch: true, trim: R, glass: '#5a3a36', mullions: false, sill: false });
  B.band(x, y, z0 + 0.58, 2.0, 2.0, R, 0.05, 0.03);
  const spire = (sx, sy, sz, s) => { B.box(sx - 0.18 * s, sy - 0.18 * s, sz, 0.36 * s, 0.36 * s, 0.25 * s, C); B.cyl(sx, sy, sz + 0.25 * s, 0.2 * s, 0.35 * s, R, 8, 0.05 * s); B.sphere(sx, sy, sz + 0.62 * s, 0.04 * s, GOLD, 6); };
  for (const [dx, dy] of [[0.3, 0.3], [1.7, 0.3], [0.3, 1.7], [1.7, 1.7]]) spire(x + dx, y + dy, z0 + 0.63, 1.0);
  B.box(x + 0.35, y + 0.35, z0 + 0.63, 1.3, 1.3, 0.45, C);
  B.band(x + 0.35, y + 0.35, z0 + 1.06, 1.3, 1.3, R, 0.04, 0.03);
  for (const [dx, dy] of [[0.55, 0.55], [1.45, 0.55], [0.55, 1.45], [1.45, 1.45]]) spire(x + dx, y + dy, z0 + 1.1, 0.85);
  B.box(x + 0.7, y + 0.7, z0 + 1.1, 0.6, 0.6, 0.35, C);
  spire(x + 1.0, y + 1.0, z0 + 1.45, 1.4);
  B.flag(x + 1.0, y + 1.0, z0 + 2.7, { h: 0.4, w: 0.26, fh: 0.15, colors: [R], tri: true });
}

// ---- catalogue -------------------------------------------------------------------------------------
const detail = fn => (t, x, y, o) => t.B.scaled(x, y, o.z, DETAIL, () => fn(t.B, o.r, { ...o, x, y, w: o.w / DETAIL, d: o.d / DETAIL, h: (o.h ?? 2) / DETAIL }));
defineAsset('kolkata.house', { tags: ['building', 'kolkata'], size: [2.0, 1.5], build: detail((B, r, o) => kolkataHouse(B, r, o)) });
defineAsset('kolkata.victoria', { tags: ['landmark', 'kolkata'], size: [5.6, 3.6], build: (t, x, y, o) => victoriaMemorial(t.B, x, y, o.z) });
defineAsset('kolkata.writers', { tags: ['landmark', 'kolkata'], size: [6.4, 1.6], build: (t, x, y, o) => writers(t.B, x, y, o.z, o.w, o.d) });
defineAsset('kolkata.newMarket', { tags: ['landmark', 'kolkata'], size: [5.0, 2.4], build: (t, x, y, o) => newMarket(t.B, x, y, o.z) });
defineAsset('kolkata.shaheedMinar', { tags: ['landmark', 'kolkata'], size: [1.1, 1.1], build: (t, x, y, o) => shaheedMinar(t.B, x + 0.55, y + 0.55, o.z) });
defineAsset('kolkata.cathedral', { tags: ['landmark', 'kolkata'], size: [4.2, 2.8], build: (t, x, y, o) => cathedral(t.B, x, y, o.z) });
defineAsset('kolkata.planetarium', { tags: ['landmark', 'kolkata'], size: [2.3, 2.3], build: (t, x, y, o) => planetarium(t.B, x + 1.15, y + 1.15, o.z) });
defineAsset('kolkata.prinsep', { tags: ['landmark', 'kolkata'], size: [2.5, 1.7], build: (t, x, y, o) => prinsepGhat(t.B, x + 0.15, y + 0.15, o.z) });
defineAsset('kolkata.bookStall', { tags: ['street', 'kolkata'], size: [0.7, 0.5], build: (t, x, y, o) => bookStall(t.B, o.r, x + 0.35, y + 0.25, o.z) });
defineAsset('kolkata.coffeeHouse', { tags: ['building', 'kolkata'], size: [2.6, 1.6], build: (t, x, y, o) => coffeeHouse(t.B, x, y, o.z, o.w, o.d) });
defineAsset('kolkata.college', { tags: ['building', 'kolkata'], size: [4.0, 1.5], build: (t, x, y, o) => college(t.B, x, y, o.z, o.w, o.d) });
defineAsset('kolkata.pandal', { tags: ['landmark', 'kolkata'], size: [2.6, 1.8], build: (t, x, y, o) => pandal(t.B, x, y, o.z) });
defineAsset('kolkata.idolShed', { tags: ['street', 'kolkata'], size: [2.2, 1.2], build: (t, x, y, o) => idolShed(t.B, o.r, x, y, o.z) });
defineAsset('kolkata.howrahStation', { tags: ['landmark', 'kolkata'], size: [7.0, 4.4], build: (t, x, y, o) => howrahStation(t.B, x, y + 2.0, o.z) });
defineAsset('kolkata.nakhoda', { tags: ['landmark', 'kolkata'], size: [3.6, 2.8], build: (t, x, y, o) => nakhoda(t.B, x + 0.1, y + 0.1, o.z) });
defineAsset('kolkata.chalaTemple', { tags: ['landmark', 'kolkata'], size: [2.4, 2.4], build: (t, x, y, o) => chalaTemple(t.B, x + 0.2, y + 0.2, o.z) });
defineAsset('kolkata.natmandir', { tags: ['street', 'kolkata'], size: [2.0, 1.4], build: (t, x, y, o) => natmandir(t.B, x, y, o.z) });
defineAsset('kolkata.obelisk', { tags: ['street', 'kolkata'], size: [0.5, 0.5], build: (t, x, y, o) => obelisk(t.B, x + 0.25, y + 0.25, o.z) });
defineAsset('kolkata.mausoleum', { tags: ['street', 'kolkata'], size: [1.0, 1.0], build: (t, x, y, o) => mausoleum(t.B, x + 0.5, y + 0.5, o.z) });
defineAsset('kolkata.tearoom', { tags: ['building', 'kolkata'], size: [2.4, 1.5], build: (t, x, y, o) => tearoom(t.B, x, y, o.z, o.w, o.d) });
defineAsset('kolkata.pillarBox', { tags: ['street', 'kolkata'], size: [0.2, 0.2], build: (t, x, y, o) => pillarBox(t.B, x + 0.1, y + 0.1, o.z) });
defineAsset('kolkata.library', { tags: ['landmark', 'kolkata'], size: [7.0, 3.0], build: (t, x, y, o) => library(t.B, x + 0.1, y + 0.1, o.z) });
defineAsset('kolkata.indianMuseum', { tags: ['landmark', 'kolkata'], size: [6.8, 3.4], build: (t, x, y, o) => indianMuseum(t.B, x + 0.1, y + 0.1, o.z) });
defineAsset('kolkata.marblePalace', { tags: ['landmark', 'kolkata'], size: [5.2, 3.0], build: (t, x, y, o) => marblePalace(t.B, x + 0.1, y + 0.1, o.z) });
defineAsset('kolkata.pagoda', { tags: ['landmark', 'kolkata'], size: [1.2, 1.2], build: (t, x, y, o) => pagoda(t.B, x + 0.6, y + 0.6, o.z) });
defineAsset('kolkata.navaratna', { tags: ['landmark', 'kolkata'], size: [2.4, 2.6], build: (t, x, y, o) => navaratna(t.B, x + 0.2, y + 0.2, o.z) });
