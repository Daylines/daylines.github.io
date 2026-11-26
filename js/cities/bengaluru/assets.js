// Bengaluru's own structures, drawn in the Daylines kit: grey granite
// government halls, red colonial buildings, Mangalore-tiled bungalows,
// glass tech towers and the iron-and-glass Lalbagh glasshouse. Stylised after
// the real places. Signs carry generic words in Kannada, never brands.
//
// Plan units: x, y on the ground, z up. The camera sees the +y and +x faces.

import * as THREE from 'three';
import * as P from '../../engine/props.js';
import { KIND, glassKind, GLASS, IRON } from '../../engine/build.js';
import { defineAsset } from '../../engine/assets.js';
import { DETAIL } from '../../engine/world.js';

export const GRANITE = '#d9d1c1', GRANITE_D = '#bfb6a4', RED = '#b5523b', WHITE = '#f6f2ea', TILE = '#c86a4c', TEAK = '#8a5a3a', GOLD = '#e2b64a';
const pick = (r, a) => a[Math.floor(r() * a.length)];
// Sign words, in Kannada.
const SHOP_WORDS = ['ಬಟ್ಟೆ', 'ಸೀರೆ', 'ಚಪ್ಪಲಿ', 'ಔಷಧಿ', 'ಬೇಕರಿ', 'ಹೂವು', 'ದಿನಸಿ', 'ಮೊಬೈಲ್', 'ಚಿನ್ನ', 'ಸಿಹಿ ತಿಂಡಿ', 'ಟೈಲರ್', 'ಪುಸ್ತಕ'];
const PUB_WORDS = ['ಪಬ್', 'ಕೆಫೆ', 'ಕಾಫಿ', 'ಬಾರ್', 'ಸಂಗೀತ'];

function columns(B, face, a0, a1, b, z, h, n, color = WHITE, r = 0.05) {
  for (let i = 0; i < n; i++) {
    const u = a0 + ((i + 0.5) * (a1 - a0)) / n, [cx, cy] = face === 'y' ? [u, b] : [b, u];
    B.cyl(cx, cy, z, r * 1.3, 0.05, color, 10);
    B.cyl(cx, cy, z + 0.05, r, h - 0.1, color, 10);
    B.box(cx - r * 1.4, cy - r * 1.4, z + h - 0.05, r * 2.8, r * 2.8, 0.05, color);
  }
}
// An Indian-style dome: drum, bulb, lotus band, finial.
function indianDome(B, cx, cy, z, R, color = GRANITE, finial = GOLD) {
  B.cyl(cx, cy, z, R * 0.92, R * 0.45, color, 20);
  B.cyl(cx, cy, z + R * 0.45, R, 0.04, GRANITE_D, 20);
  B.push(B.at(new THREE.SphereGeometry(R, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1, 1.1, 1), cx, cy, z + R * 0.49), color);
  B.cyl(cx, cy, z + R * 1.55, R * 0.22, R * 0.15, color, 10);
  B.cone(cx, cy, z + R * 1.7, R * 0.12, R * 0.45, finial, 8);
}

// ---- Vidhana Soudha ----------------------------------------------------------------------------
// The great granite legislature: long colonnaded wings, a grand stair up to
// a twelve-columned portico, a central dome and domed corner pavilions.
export function vidhanaSoudha(B, x, y, z) {
  const W = 6.6, D = 2.8, cx = x + W / 2;
  B.box(x - 0.2, y - 0.2, z, W + 0.4, D + 0.4, 0.14, GRANITE_D);
  const z0 = z + 0.14, H = 1.5;
  B.box(x, y, z0, W, D, H, GRANITE);
  B.band(x, y, z0 + 0.55, W, D, GRANITE_D, 0.04, 0.02);
  B.windows(x, y, z0, W, D, H, { rowH: 0.48, colW: 0.36, ww: 0.13, wh: 0.26, arch: true, hood: 'arch', trim: WHITE, glass: '#6f7f8f', ground: 0.12, top: 0.15 });
  B.cornice(x, y, z0 + H - 0.05, W, D, GRANITE_D);
  for (let u = x + 0.1; u < x + W - 0.05; u += 0.12) B.box(u, y + D - 0.06, z0 + H + 0.02, 0.06, 0.06, 0.08, GRANITE_D);
  // The portico: a deep porch of twelve columns on a raised platform, and
  // the grand stair sweeping down in front.
  B.box(cx - 1.5, y + D - 0.1, z0, 3.0, 0.9, 0.3, GRANITE_D);
  for (let i = 0; i < 8; i++) B.box(cx - 1.1 + i * 0.02, y + D + 0.8 + i * 0.09, z, 2.2 - i * 0.04, 0.09, 0.44 - i * 0.055, GRANITE_D);
  columns(B, 'y', cx - 1.45, cx + 1.45, y + D + 0.7, z0 + 0.3, H - 0.1, 12, GRANITE, 0.055);
  B.box(cx - 1.55, y + D - 0.12, z0 + H + 0.2, 3.1, 0.95, 0.14, GRANITE);
  B.text('y', cx, y + D + 0.83, z0 + H + 0.21, 2.9, 0.12, 'ಸರ್ಕಾರದ ಕೆಲಸ ದೇವರ ಕೆಲಸ', { bg: GRANITE, color: '#5a5040' });   // the motto over the portico
  B.gable(cx - 1.55, y + D - 0.12, z0 + H + 0.34, 3.1, 0.95, 0.36, GRANITE_D, GRANITE, 'y', 0.03);
  // The central dome on a raised block, and four domed corner pavilions.
  B.box(cx - 0.75, y + 0.6, z0 + H, 1.5, 1.4, 0.55, GRANITE);
  B.cornice(cx - 0.75, y + 0.6, z0 + H + 0.5, 1.5, 1.4, GRANITE_D);
  indianDome(B, cx, y + 1.3, z0 + H + 0.58, 0.6);
  B.flag(cx, y + D + 0.25, z0 + H + 0.55, { h: 0.8, w: 0.45, fh: 0.29, colors: ['#f08a2c', '#f6f1e6', '#2f8f4f'], chakra: true });   // the tricolour over the portico
  for (const [px, py] of [[x + 0.45, y + 0.45], [x + W - 0.45, y + 0.45], [x + 0.45, y + D - 0.45], [x + W - 0.45, y + D - 0.45]]) {
    B.box(px - 0.32, py - 0.32, z0 + H, 0.64, 0.64, 0.35, GRANITE);
    for (const [dx, dy] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) B.cyl(px + dx, py + dy, z0 + H + 0.35, 0.03, 0.3, GRANITE, 6);
    B.box(px - 0.34, py - 0.34, z0 + H + 0.65, 0.68, 0.68, 0.05, GRANITE_D);
    indianDome(B, px, py, z0 + H + 0.7, 0.28);
  }
  B.withKind(KIND.lamp, () => { for (let i = 0; i < 14; i++) B.sphere(x + 0.2 + i * (W - 0.4) / 13, y + D + 0.04, z0 + H - 0.02, 0.025, '#ffd27a', 5); });
}

// ---- the red High Court (Attara Kacheri) -----------------------------------------------------------
export function highCourt(B, x, y, z, W = 4.4, D = 1.5, H = 1.3) {
  B.box(x, y, z, W, D, H, RED);
  // A deep two-storey colonnade along the front, painted white.
  B.box(x, y + D, z, W, 0.36, 0.06, WHITE);
  columns(B, 'y', x + 0.05, x + W - 0.05, y + D + 0.28, z + 0.06, H * 0.5 - 0.06, 12, WHITE, 0.04);
  B.box(x, y + D, z + H * 0.5 - 0.04, W, 0.36, 0.06, WHITE);
  columns(B, 'y', x + 0.05, x + W - 0.05, y + D + 0.28, z + H * 0.5 + 0.02, H * 0.5 - 0.08, 12, WHITE, 0.035);
  B.box(x - 0.03, y + D - 0.02, z + H - 0.08, W + 0.06, 0.42, 0.1, WHITE);
  B.windows(x, y, z, W, D, H, { rowH: H / 2, colW: 0.4, ww: 0.12, wh: 0.26, trim: WHITE, faces: ['x'], ground: 0.1 });
  const cx = x + W / 2;
  B.box(cx - 0.5, y + D - 0.1, z + H, 1.0, 0.5, 0.25, RED);
  B.gable(cx - 0.5, y + D - 0.1, z + H + 0.25, 1.0, 0.5, 0.25, WHITE, RED, 'y', 0.03);
  B.text('y', cx, y + D + 0.4, z + H + 0.03, 0.95, 0.17, 'ಉಚ್ಚ ನ್ಯಾಯಾಲಯ', { bg: WHITE, color: RED });
  B.cornice(x, y, z + H - 0.05, W, D, WHITE);
}

// ---- the State Library in Cubbon Park: red, Gothic, with a domed hall ------------------------------
export function stateLibrary(B, x, y, z) {
  const W = 2.8, D = 1.4, H = 0.95;
  B.box(x, y, z, W, D, H, RED);
  for (let i = 0; i < 5; i++) B.window('y', x + 0.3 + i * 0.55, y + D, z + 0.42, 0.16, 0.42, { arch: true, trim: WHITE, glass: '#6f7f8f', mullions: false, hood: 'arch' });
  B.cornice(x, y, z + H - 0.05, W, D, WHITE);
  B.text('y', x + W / 2, y + D, z + 0.03, 1.5, 0.15, 'ಗ್ರಂಥಾಲಯ', { bg: WHITE, color: RED });
  for (let u = x + 0.1; u < x + W; u += 0.25) B.box(u, y + D - 0.06, z + H, 0.06, 0.06, 0.12, WHITE);
  const cx = x + W / 2;
  B.box(cx - 0.45, y + 0.25, z + H, 0.9, 0.9, 0.35, RED);
  B.cyl(cx, y + 0.7, z + H + 0.35, 0.38, 0.12, WHITE, 16);
  B.dome(cx, y + 0.7, z + H + 0.47, 0.38, 0.45, '#8a8f99');
  B.cone(cx, y + 0.7, z + H + 0.9, 0.04, 0.16, GOLD, 6);
  for (const tx of [x + 0.1, x + W - 0.1]) { B.cyl(tx, y + D - 0.1, z, 0.12, H + 0.35, RED, 8); B.cone(tx, y + D - 0.1, z + H + 0.35, 0.14, 0.32, '#8a8f99', 8); }
}

// ---- the palace: a Tudor-style castle with turrets and battlements -----------------------------------
export function palace(B, x, y, z) {
  const S = '#cdc3ae', S2 = '#b8ad97', IVY = '#5e8f45';
  const W = 5.6, D = 2.4, H = 1.3;
  B.box(x, y, z, W, D, H, S);
  B.windows(x, y, z, W, D, H, { rowH: 0.42, colW: 0.42, ww: 0.14, wh: 0.24, arch: true, trim: '#e8e0d0', glass: '#6f7f8f', ground: 0.1, mullions: true });
  for (let u = x; u < x + W - 0.05; u += 0.2) { B.box(u, y + D - 0.12, z + H, 0.1, 0.12, 0.12, S2); }
  for (let u = y; u < y + D - 0.05; u += 0.2) { B.box(x + W - 0.12, u, z + H, 0.12, 0.1, 0.12, S2); }
  // A tall central gatehouse, round corner towers with crenellated tops.
  const cx = x + W / 2;
  B.box(cx - 0.55, y + D - 0.6, z, 1.1, 0.7, 1.9, S2);
  B.window('y', cx, y + D + 0.1, z + 0.4, 0.4, 0.6, { arch: true, trim: '#e8e0d0', glass: '#3a3340', mullions: false });
  for (let u = cx - 0.55; u < cx + 0.55; u += 0.2) B.box(u, y + D, z + 1.9, 0.1, 0.1, 0.12, S2);
  for (const [tx, ty, h] of [[x + 0.15, y + D - 0.15, 2.0], [x + W - 0.15, y + D - 0.15, 2.0], [x + W - 0.15, y + 0.15, 1.8], [cx - 0.6, y + D + 0.05, 2.3], [cx + 0.6, y + D + 0.05, 2.3]]) {
    B.cyl(tx, ty, z, 0.24, h, S, 12);
    B.cyl(tx, ty, z + h, 0.28, 0.06, S2, 12);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; B.box(tx + Math.cos(a) * 0.24 - 0.04, ty + Math.sin(a) * 0.24 - 0.04, z + h + 0.06, 0.08, 0.08, 0.1, S2); }
    B.window('y', tx, ty + 0.23, z + h * 0.6, 0.08, 0.18, { arch: true, trim: '#e8e0d0', glass: '#6f7f8f', mullions: false, sill: false });
  }
  // Ivy climbing the walls.
  for (const [u, zz, s] of [[x + 0.6, 0.6, 0.18], [x + 1.2, 0.3, 0.22], [x + W - 1.3, 0.5, 0.2], [x + W - 0.8, 0.9, 0.16]]) B.ico(u, y + D + 0.03, z + zz, s, IVY, 0.5);
  B.withKind(KIND.lamp, () => { for (const tx of [cx - 0.6, cx + 0.6]) B.sphere(tx, y + D + 0.32, z + 1.5, 0.04, '#ffd27a', 6); });
}

// ---- a tech-park tower: glass curtain wall, banded floors, a crown -------------------------------
export function techTower(B, r, { x, y, z, w, d, h, glass = '#7fa6cf', frame = '#e8ecef', accent = '#2f8f6f' }) {
  B.box(x, y, z, w, d, 0.3, frame);
  B.withKind(glassKind(0.02), () => B.box(x + 0.04, y + 0.04, z + 0.02, w - 0.08, d - 0.08, 0.26, '#3a3f4a'));
  const floors = Math.floor((h - 0.4) / 0.22);
  B.box(x, y, z + 0.3, w, d, h - 0.3, frame);
  for (let f = 0; f < floors; f++) {
    const zz = z + 0.34 + f * 0.22;
    for (const face of ['y', 'x']) {
      const len = face === 'y' ? w : d, a0 = face === 'y' ? x : y, b = face === 'y' ? y + d : x + w;
      B.withKind(glassKind(0.15 + r() * 0.75), () => B.rel(face, a0 + 0.06, b - 0.004, zz, len - 0.12, 0.012, 0.16, glass));
    }
  }
  for (let k = 0; k < 4; k++) B.rel('y', x + 0.05 + k * (w - 0.1) / 3, y + d, z + 0.3, 0.04, 0.02, h - 0.3, frame);
  B.box(x - 0.05, y - 0.05, z + h, w + 0.1, d + 0.1, 0.08, frame);
  B.box(x + w * 0.2, y + d * 0.2, z + h + 0.08, w * 0.6, d * 0.6, 0.25, accent);
  B.rel('y', x + w * 0.25, y + d, z + h - 0.4, w * 0.5, 0.02, 0.22, accent);                 // logo-less sign panel
  B.withKind(KIND.lamp, () => B.sphere(x + w / 2, y + d / 2, z + h + 0.4, 0.04, '#ff6b5a', 6));
}

// ---- St Mark's Cathedral: white, a portico and a dome --------------------------------------------
export function stMarks(B, x, y, z) {
  const W2 = '#f4f0e6', T = '#ddd5c4';
  B.box(x, y, z, 2.2, 3.0, 1.05, W2);
  B.gable(x, y, z + 1.05, 2.2, 3.0, 0.45, '#9a9298', W2, 'y');
  for (let i = 0; i < 4; i++) B.window('x', y + 0.4 + i * 0.7, x + 2.2, z + 0.55, 0.16, 0.45, { arch: true, trim: T, glass: '#7a9cc8', mullions: false });
  columns(B, 'y', x + 0.3, x + 1.9, y + 3.2, z, 0.95, 4, W2, 0.06);
  B.box(x + 0.2, y + 2.95, z + 0.95, 1.8, 0.4, 0.12, W2);
  B.gable(x + 0.2, y + 2.95, z + 1.07, 1.8, 0.4, 0.3, W2, W2, 'y', 0.02);
  B.box(x + 0.6, y + 0.3, z + 1.05, 1.0, 1.0, 0.4, W2);
  B.cyl(x + 1.1, y + 0.8, z + 1.45, 0.42, 0.25, W2, 16);
  B.dome(x + 1.1, y + 0.8, z + 1.7, 0.45, 0.5, '#9fb4a6');
  B.cyl(x + 1.1, y + 0.8, z + 2.2, 0.08, 0.12, W2, 8); B.cone(x + 1.1, y + 0.8, z + 2.32, 0.05, 0.2, W2, 8);
}

// ---- street fronts ------------------------------------------------------------------------------
// A pub or café: big glass front, a terrace with an awning, a glowing sign.
export function pubFront(B, r, { x, y, z, w, d, h, wall }) {
  wall = wall ?? pick(r, ['#f2efe6', '#e8dcc0', '#d9e4e6', '#3a4a5a', '#7b3550', '#2f6b4f']);
  B.box(x, y, z, w, d, h, wall);
  B.withKind(glassKind(0.02), () => B.rel('y', x + 0.1, y + d - 0.002, z + 0.05, w - 0.2, 0.02, 0.5, '#d8b46a'));
  for (let u = x + 0.1; u < x + w - 0.1; u += 0.35) B.rel('y', u, y + d, z + 0.05, 0.025, 0.02, 0.5, '#3a3436');
  B.awning('y', x + 0.05, x + w - 0.05, y + d, z + 0.62, 0.3, [pick(r, ['#2f6b4f', '#c8372d', '#2f6fb3', '#e2732f']), '#f6f1e6']);
  B.rel('y', x + w * 0.25, y + d - 0.004, z + 0.74, w * 0.5, 0.03, 0.16, '#2a2630');
  B.text('y', x + w / 2, y + d + 0.026, z + 0.745, w * 0.48, 0.15, pick(r, PUB_WORDS), { bg: '#2a2630', color: pick(r, ['#ff9a6a', '#9fd2ff', '#ffd27a', '#ff7bc0']), glow: 0.9 });
  B.windows(x, y, z + 0.9, w, d, h - 0.9, { rowH: 0.45, colW: 0.45, ww: 0.16, wh: 0.24, trim: '#f6f1e6', ground: 0.05 });
  B.band(x, y, z + h - 0.03, w, d, '#f6f1e6', 0.04, 0.02);
  if (r() < 0.6) for (let u = x + 0.15; u < x + w - 0.1; u += 0.5) P.umbrellaTable(B, u + 0.2, y + d + 0.55, z, pick(r, ['#2f6b4f', '#c8372d', '#f6f1e6']));
}

// A bazaar shop block: stacked signboards, shutters, clothes on display.
export function bazaarShop(B, r, { x, y, z, w, d, h, wall }) {
  wall = wall ?? pick(r, ['#e8dcc0', '#f2d3a8', '#cfe3d0', '#e9c4b8', '#d9e4e6']);
  B.box(x, y, z, w, d, h, wall);
  const n = Math.max(1, Math.round(w / 0.7));
  for (let i = 0; i < n; i++) {
    const u = x + 0.05 + i * ((w - 0.1) / n), sw = (w - 0.1) / n - 0.06;
    B.withKind(glassKind(0.02 + r() * 0.05), () => B.rel('y', u, y + d - 0.002, z + 0.02, sw, 0.02, 0.42, '#d8b46a'));
    for (let k = 0; k < 3; k++) B.rel('y', u + 0.03 + k * sw / 3, y + d + 0.02, z + 0.15, sw / 3 - 0.04, 0.012, 0.22, pick(r, ['#d9534f', '#2f6fb3', '#e8c33a', '#e88fb4', '#5e9a4a', '#7b5ea7']));
    const c = pick(r, ['#c8372d', '#2f6fb3', '#e8c33a', '#2f6b4f', '#e2732f']);
    B.rel('y', u, y + d - 0.004, z + 0.47, sw, 0.04, 0.16, c);
    B.text('y', u + sw / 2, y + d + 0.036, z + 0.475, sw * 0.96, 0.15, pick(r, SHOP_WORDS), { bg: c, color: c === '#e8c33a' ? '#7a2a20' : '#f6f1e6', glow: 0.5 });
  }
  B.windows(x, y, z + 0.7, w, d, h - 0.7, { rowH: 0.42, colW: 0.42, ww: 0.14, wh: 0.22, trim: '#f6f1e6', ground: 0.05, shutters: r() < 0.5 ? '#2f6b4f' : undefined });
  B.band(x, y, z + h - 0.03, w, d, '#f6f1e6', 0.04, 0.02);
  if (r() < 0.5) P.roofClutter(B, r, x + 0.1, y + 0.1, z + h, w - 0.2, d - 0.2, 2);
}

// ---- the Bull Temple: a Dravidian gopuram and the great granite Nandi ---------------------------
export function bullTemple(B, x, y, z) {
  const ST = '#d8cbb3', ST2 = '#c4b59a';
  B.box(x - 0.1, y - 0.1, z, 3.0, 2.8, 0.15, '#cfc3a8');
  const z0 = z + 0.15;
  // The shrine: a back wall with a dark sanctum, open-pillared at the front
  // and side so the great Nandi can be seen inside.
  B.box(x + 0.6, y + 0.2, z0, 2.0, 0.45, 0.7, ST);
  B.box(x + 0.75, y + 0.65, z0, 1.7, 0.02, 0.6, '#3a3340');
  B.box(x + 0.6, y + 0.2, z0, 0.1, 1.6, 0.7, ST);
  for (let i = 0; i < 4; i++) B.cyl(x + 0.75 + i * 0.57, y + 1.85, z0, 0.055, 0.7, ST, 8);
  for (let i = 0; i < 3; i++) B.cyl(x + 2.55, y + 0.75 + i * 0.5, z0, 0.055, 0.7, ST, 8);
  B.box(x + 0.5, y + 0.15, z0 + 0.7, 2.2, 1.85, 0.08, ST2);
  // Nandi: the massive reclining bull, dark granite, garlanded.
  // (Out on its own plinth in front of the shrine, facing in, so it's the first thing you see.)
  const nx = x + 1.6, ny = y + 2.55;
  B.box(nx - 0.62, ny - 0.36, z0, 1.24, 0.72, 0.06, '#c4b59a');
  B.box(nx - 0.58, ny - 0.32, z0 + 0.06, 1.16, 0.64, 0.04, '#d8cbb3');
  B.scaled(nx, ny, z0 + 0.1, 1.5, () => {   // the bull is massive: half again the scale
    B.push(B.at(new THREE.CapsuleGeometry(0.18, 0.4, 6, 12).rotateZ(Math.PI / 2).scale(1, 0.85, 0.9), nx, ny, z0 + 0.1 + 0.2), '#3a3436');
    B.sphere(nx - 0.05, ny, z0 + 0.1 + 0.42, 0.12, '#3a3436', 10);
    B.push(B.at(new THREE.SphereGeometry(0.12, 10, 8).scale(1.3, 1, 0.9), nx + 0.35, ny, z0 + 0.1 + 0.35), '#3a3436');
    for (const s of [-1, 1]) B.push(B.at(new THREE.ConeGeometry(0.025, 0.12, 6).rotateX(s * 0.5), nx + 0.33, ny + s * 0.06, z0 + 0.1 + 0.5), '#3a3436');
    B.withKind(KIND.leaf, () => { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI - Math.PI / 2; B.ico(nx + 0.22, ny + Math.sin(a) * 0.12, z0 + 0.1 + 0.28 + Math.cos(a) * 0.08, 0.03, i % 2 ? '#f28c28' : '#e8c33a', 1); } });
  });
  // The gopuram over the gate: stepped tiers with a barrel-vaulted crown.
  const gx = x + 0.3, gy = y + 1.3;
  for (let i = 0; i < 5; i++) {
    const s = 0.55 - i * 0.08, h = 0.28;
    B.box(gx - s, gy - s * 0.6, z0 + i * h, s * 2, s * 1.2, h, i % 2 ? ST : ST2);
    for (let k = 0; k < 3; k++) B.box(gx - s + 0.08 + k * (s * 2 - 0.16) / 2 - 0.03, gy + s * 0.6, z0 + i * h + 0.06, 0.06, 0.02, 0.14, '#e8dcc0');
  }
  B.push(B.at(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.9, 1), gx, gy, z0 + 1.4), ST2);
  for (const dx of [-0.2, 0, 0.2]) B.cone(gx + dx, gy, z0 + 1.58, 0.03, 0.12, GOLD, 6);
  B.flag(gx + 0.1, gy + 0.08, z0 + 1.52, { h: 0.5, w: 0.28, fh: 0.16, colors: ['#f08a2c'], tri: true });
}

// ---- the Lalbagh glasshouse: white ironwork, glass vaults --------------------------------------
export function glasshouse(B, x, y, z) {
  const IRONW = '#f1efe8', G2 = '#cfe3e6';
  const W = 4.4, D = 2.0;
  B.box(x - 0.1, y - 0.1, z, W + 0.2, D + 0.2, 0.1, '#e3dccd');
  const vault = (cx, cy, len, R, axis) => {
    const g = new THREE.CylinderGeometry(R, R, len, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
    if (axis === 'y') g.rotateY(Math.PI / 2);
    B.withKind(glassKind(0.06), () => B.push(B.at(g, cx, cy, z + 0.1 + 0.55), G2));
    const n = Math.round(len / 0.22);
    for (let i = 0; i <= n; i++) {
      const u = -len / 2 + (i * len) / n;
      const rib = new THREE.TorusGeometry(R + 0.005, 0.012, 4, 16, Math.PI);
      if (axis === 'x') B.push(B.at(rib.rotateY(Math.PI / 2), cx + u, cy, z + 0.65), IRONW);
      else B.push(B.at(rib, cx, cy + u, z + 0.65), IRONW);
    }
  };
  // Long nave along x, a transept across it, a raised central crossing.
  B.withKind(glassKind(0.06), () => B.box(x, y + 0.3, z + 0.1, W, D - 0.6, 0.55, G2));
  for (let u = x; u <= x + W + 0.01; u += 0.22) { B.box(u - 0.01, y + D - 0.31, z + 0.1, 0.02, 0.02, 0.55, IRONW); B.box(u - 0.01, y + 0.29, z + 0.1, 0.02, 0.02, 0.55, IRONW); }
  vault(x + W / 2, y + D / 2, W, (D - 0.6) / 2, 'x');
  B.withKind(glassKind(0.06), () => B.box(x + W / 2 - 0.5, y, z + 0.1, 1.0, D, 0.55, G2));
  vault(x + W / 2, y + D / 2, D, 0.5, 'y');
  B.cyl(x + W / 2, y + D / 2, z + 1.05, 0.35, 0.25, IRONW, 12);
  B.withKind(glassKind(0.06), () => B.dome(x + W / 2, y + D / 2, z + 1.3, 0.36, 0.35, G2));
  B.cone(x + W / 2, y + D / 2, z + 1.64, 0.04, 0.16, IRONW, 6);
  B.box(x + W / 2 - 0.6, y + D + 0.14, z, 1.2, 0.05, 0.32, '#2f6b4f');
  B.text('y', x + W / 2, y + D + 0.19, z + 0.13, 1.1, 0.17, 'ಗಾಜಿನ ಮನೆ', { bg: '#2f6b4f', color: '#f6f1e6' });
  // Flowers inside (the flower show), seen through the glass.
  for (let i = 0; i < 8; i++) B.ico(x + 0.4 + i * 0.5, y + D / 2, z + 0.2, 0.09, ['#e88fb4', '#e8c33a', '#d9534f', '#b48fd9'][i % 4]);
}

// The Kempegowda tower on its rock: a little stone mantapa on a granite outcrop.
export function kempegowdaTower(B, x, y, z) {
  B.island(x, y, 0.9, 0.75, 0.35, '#a9a49a', '#8f8a82', z);
  B.island(x + 0.15, y - 0.1, 0.55, 0.45, 0.28, '#b5b0a6', '#9a958c', z + 0.35);
  const z0 = z + 0.63;
  B.box(x - 0.25, y - 0.25, z0, 0.5, 0.5, 0.06, '#d8cbb3');
  for (const [dx, dy] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) B.box(x + dx - 0.03, y + dy - 0.03, z0 + 0.06, 0.06, 0.06, 0.38, '#d8cbb3');
  B.box(x - 0.28, y - 0.28, z0 + 0.44, 0.56, 0.56, 0.06, '#c4b59a');
  for (let i = 0; i < 3; i++) B.box(x - 0.2 + i * 0.05, y - 0.2 + i * 0.05, z0 + 0.5 + i * 0.1, 0.4 - i * 0.1, 0.4 - i * 0.1, 0.1, '#d8cbb3');
  B.cone(x, y, z0 + 0.8, 0.05, 0.14, GOLD, 6);
}

// ---- Malleshwaram house: Mangalore-tiled roof, pillared verandah, rangoli --------------------------
export function tiledHouse(B, r, { x, y, z, w, d, h, wall }) {
  wall = wall ?? pick(r, ['#f2e6c8', '#e3ecd8', '#f0d9c4', '#dfe8ee', '#f6efe0']);
  const hh = Math.min(h, 0.75);
  B.box(x, y, z, w, d, hh, wall);
  B.box(x - 0.04, y + d - 0.02, z, w + 0.08, 0.35, 0.05, '#c9bba0');                              // verandah floor
  for (let u = x + 0.1; u < x + w; u += Math.max(0.3, (w - 0.2) / 4)) B.cyl(u, y + d + 0.25, z + 0.05, 0.03, hh - 0.05, '#f6f1e6', 8);
  B.door('y', x + w * 0.5, y + d, z + 0.05, { doorColor: TEAK, trim: '#f6f1e6' });
  for (const u of [x + w * 0.22, x + w * 0.78]) B.window('y', u, y + d, z + 0.38, 0.14, 0.2, { trim: '#f6f1e6', shutters: '#2f6b4f', mullions: false, sill: false, glass: '#3a3340' });
  B.gable(x - 0.08, y - 0.08, z + hh, w + 0.16, d + 0.5, 0.42, TILE, wall, 'x', 0.06);
  B.flat([[x + w * 0.5 - 0.15, y + d + 0.42], [x + w * 0.5 + 0.15, y + d + 0.42], [x + w * 0.5 + 0.15, y + d + 0.62], [x + w * 0.5 - 0.15, y + d + 0.62]], z + 0.006, '#f6f1e6');   // rangoli
  B.flat([[x + w * 0.5 - 0.08, y + d + 0.47], [x + w * 0.5 + 0.08, y + d + 0.47], [x + w * 0.5 + 0.08, y + d + 0.57], [x + w * 0.5 - 0.08, y + d + 0.57]], z + 0.008, pick(r, ['#e88fb4', '#e8c33a', '#d9534f']));
  if (r() < 0.65) B.text('x', y + d / 2 + 0.17, x + w + 0.085, z + hh + 0.03, 0.55, 0.12, pick(r, ['ಶ್ರೀ ನಿಲಯ', 'ಗೋಕುಲ', 'ಶಾಂತಿ ಧಾಮ', 'ಲಕ್ಷ್ಮಿ ನಿವಾಸ', 'ಸಾಯಿ ಕೃಪಾ']), { color: '#5a3a2a' });   // the house's name, painted on the gable
  if (r() < 0.6) P.palm(B, x + w + 0.15, y + d * 0.3, z, 0.85);
}

// The darshini: a busy standing-only eatery with a counter and steel tumblers.
export function darshini(B, x, y, z, W = 2.2, D = 1.3) {
  B.box(x, y, z, W, D, 1.0, '#f2efe6');
  B.withKind(glassKind(0.02), () => B.rel('y', x + 0.15, y + D - 0.002, z + 0.05, W - 0.3, 0.02, 0.55, '#d8b46a'));
  B.rel('y', x, y + D - 0.004, z + 0.62, W, 0.05, 0.22, '#2f6b4f');
  B.text('y', x + W / 2, y + D + 0.046, z + 0.625, W * 0.9, 0.21, 'ದರ್ಶಿನಿ · ಫಿಲ್ಟರ್ ಕಾಫಿ', { bg: '#2f6b4f', color: '#f6f1e6', glow: 0.5 });
  B.box(x + 0.15, y + D, z, W - 0.3, 0.25, 0.32, '#d8cbb3');                                     // counter
  for (let i = 0; i < 6; i++) B.cyl(x + 0.3 + i * 0.3, y + D + 0.12, z + 0.32, 0.02, 0.05, '#c9ccd2', 8);
  B.puff(x + 0.6, y + D + 0.12, z + 0.38, { n: 3, size: 0.035, rise: 0.26 }); B.puff(x + 1.5, y + D + 0.12, z + 0.38, { n: 2, size: 0.03, rise: 0.22 });   // filter coffee steam
  for (const dx of [0.4, 1.2, 1.9]) { B.cyl(x + dx, y + D + 0.75, z, 0.02, 0.36, '#c9ccd2', 6); B.cyl(x + dx, y + D + 0.75, z + 0.36, 0.13, 0.03, '#c9ccd2', 12); }   // standing tables
  B.band(x, y, z + 0.97, W, D, '#e3d6bc', 0.04, 0.02);
}

// ---- Tipu's Summer Palace: wooden, two floors of arcades --------------------------------------------
export function summerPalace(B, x, y, z) {
  const W = 3.6, D = 2.2;
  B.box(x - 0.15, y - 0.15, z, W + 0.3, D + 0.3, 0.2, '#d8cbb3');
  const z0 = z + 0.2;
  B.box(x + 0.4, y + 0.3, z0, W - 0.8, D - 0.6, 1.1, '#a3543f');                                 // painted inner walls
  for (const zz of [0, 0.55]) {
    for (let i = 0; i <= 9; i++) B.cyl(x + 0.05 + i * (W - 0.1) / 9, y + D - 0.08, z0 + zz, 0.04, 0.5, TEAK, 8);
    for (let i = 0; i <= 5; i++) B.cyl(x + W - 0.08, y + 0.05 + i * (D - 0.1) / 5, z0 + zz, 0.04, 0.5, TEAK, 8);
    B.box(x, y, z0 + zz + 0.5, W, D, 0.05, TEAK);
    for (let i = 0; i < 9; i++) B.push(B.at(new THREE.TorusGeometry(0.17, 0.018, 4, 10, Math.PI), x + 0.05 + (i + 0.5) * (W - 0.1) / 9, y + D - 0.06, z0 + zz + 0.33), '#6b4a2a');
  }
  for (let u = x; u < x + W; u += 0.08) B.box(u, y + D - 0.06, z0 + 0.6, 0.015, 0.015, 0.12, '#6b4a2a');
  B.box(x - 0.1, y - 0.1, z0 + 1.1, W + 0.2, D + 0.2, 0.06, TEAK);
  B.push(B.at(new THREE.ConeGeometry(Math.hypot(W, D) * 0.55, 0.4, 4).rotateY(Math.PI / 4).scale(W / Math.hypot(W, D) * 1.41, 1, D / Math.hypot(W, D) * 1.41), x + W / 2, y + D / 2, z0 + 1.36), '#7d6b62');
  for (const [px, py] of [[x, y], [x + W, y], [x, y + D], [x + W, y + D]]) { B.cyl(px, py, z0 + 1.16, 0.06, 0.2, '#d8cbb3', 8); B.dome(px, py, z0 + 1.36, 0.08, 0.1, '#d8cbb3'); }
}

// ---- Church Street -------------------------------------------------------------------------------
// An old bookshop: a dark green front, windows stacked with books, a trestle
// of second-hand books out on the street.
export function bookshop(B, r, { x, y, z, w, d, h }) {
  const WALL = '#e9dfc8', FRONT = '#2f4f3f', T = '#f6f1e6';
  const COLS = ['#c8372d', '#2f6fb3', '#e8c33a', '#5e9a4a', '#7b5ea7', '#f6f1e6', '#e2732f', '#3a3340'];
  B.box(x, y, z, w, d, h, WALL);
  B.rel('y', x + 0.04, y + d - 0.004, z, w - 0.08, 0.03, 0.62, FRONT);
  const mid = x + w / 2;
  for (const [u0, u1] of [[x + 0.12, mid - 0.14], [mid + 0.14, x + w - 0.12]]) {
    B.withKind(glassKind(0.03), () => B.rel('y', u0, y + d + 0.02, z + 0.12, u1 - u0, 0.015, 0.42, '#e6cf98'));
    for (let row = 0; row < 3; row++) for (let u = u0 + 0.02; u < u1 - 0.045; u += 0.045) B.rel('y', u, y + d + 0.035, z + 0.14 + row * 0.13, 0.035, 0.012, 0.08 + r() * 0.03, pick(r, COLS));
  }
  B.rel('y', mid - 0.1, y + d + 0.02, z, 0.2, 0.015, 0.5, '#6b4a2a');
  B.rel('y', x, y + d - 0.004, z + 0.62, w, 0.05, 0.18, FRONT);
  B.text('y', mid, y + d + 0.046, z + 0.635, w * 0.92, 0.15, 'ಪುಸ್ತಕ ಮಳಿಗೆ', { bg: FRONT, color: '#f2dc9a', glow: 0.5 });
  B.windows(x, y, z + 0.85, w, d, h - 0.85, { rowH: 0.42, colW: 0.42, ww: 0.16, wh: 0.26, trim: T, ground: 0.05, shutters: '#2f6b4f' });
  B.cornice(x, y, z + h - 0.05, w, d, T);
  B.box(x + 0.15, y + d + 0.12, z, 0.6, 0.26, 0.2, '#8a6a45');
  for (let i = 0; i < 7; i++) B.box(x + 0.17 + i * 0.08, y + d + 0.14, z + 0.2, 0.07, 0.22, 0.03 + r() * 0.04, pick(r, COLS));
}

// A pub with a first-floor balcony over the street: french doors, an iron
// railing hung with fairy lights, a striped awning, a neon-lettered sign.
export const BALCONY = { z: 0.78, depth: 0.36 };
export function balconyPub(B, r, { x, y, z, w, d, h }) {
  const wall = pick(r, ['#7b3550', '#3a4a5a', '#2f6b4f', '#b5523b']), T = '#f6f1e6';
  B.box(x, y, z, w, d, h, wall);
  B.withKind(glassKind(0.02), () => B.rel('y', x + 0.1, y + d - 0.002, z + 0.05, w - 0.2, 0.02, 0.46, '#d8b46a'));
  for (let u = x + 0.1; u < x + w - 0.1; u += 0.3) B.rel('y', u, y + d, z + 0.05, 0.025, 0.02, 0.46, '#2a2630');
  B.rel('y', x + w * 0.2, y + d - 0.004, z + 0.54, w * 0.6, 0.03, 0.17, '#2a2630');
  B.text('y', x + w / 2, y + d + 0.026, z + 0.545, w * 0.58, 0.16, pick(r, ['ಪಬ್', 'ಬಾರ್', 'ಸಂಗೀತ']), { bg: '#2a2630', color: pick(r, ['#ff9a6a', '#9fd2ff', '#ffd27a', '#ff7bc0']), glow: 0.9 });
  const bz = z + BALCONY.z, bd = BALCONY.depth;
  B.box(x + 0.05, y + d, bz, w - 0.1, bd, 0.05, '#d8d0c0');
  for (let u = x + 0.2; u < x + w - 0.3; u += 0.42) B.withKind(glassKind(0.03), () => B.rel('y', u, y + d - 0.002, bz + 0.05, 0.24, 0.02, 0.42, '#d8b46a'));
  for (let u = x + 0.07; u <= x + w - 0.07; u += 0.08) B.box(u, y + d + bd - 0.03, bz + 0.05, 0.012, 0.012, 0.22, IRON);
  B.box(x + 0.05, y + d + bd - 0.04, bz + 0.27, w - 0.1, 0.03, 0.025, IRON);
  for (const u of [x + 0.06, x + w - 0.08]) B.box(u, y + d, bz + 0.27, 0.02, bd, 0.025, IRON);
  B.withKind(KIND.lamp, () => { for (let u = x + 0.1; u < x + w - 0.05; u += 0.12) B.sphere(u, y + d + bd - 0.025, bz + 0.31, 0.018, '#ffd27a', 4); });
  B.awning('y', x + 0.05, x + w - 0.05, y + d, bz + 0.66, 0.24, [pick(r, ['#2f6b4f', '#c8372d', '#e2732f']), T]);
  if (h - BALCONY.z - 0.78 > 0.3) B.windows(x, y, bz + 0.78, w, d, h - BALCONY.z - 0.78, { rowH: 0.42, colW: 0.45, ww: 0.16, wh: 0.24, trim: T, ground: 0.05 });
  B.band(x, y, z + h - 0.03, w, d, T, 0.04, 0.02);
}

// A narrow house whose upper wall is street art: a teal ground, a big sun,
// a jacaranda, painted bands and the city's name; a coffee counter below.
export function muralHouse(B, r, { x, y, z, w, d, h }) {
  B.box(x, y, z, w, d, h, '#efe8da');
  B.withKind(glassKind(0.03), () => B.rel('y', x + 0.08, y + d - 0.002, z + 0.05, w - 0.16, 0.02, 0.45, '#d8b46a'));
  B.rel('y', x, y + d - 0.004, z + 0.55, w, 0.04, 0.15, '#6b3f2a');
  B.text('y', x + w / 2, y + d + 0.036, z + 0.555, w * 0.9, 0.14, 'ಕಾಫಿ', { bg: '#6b3f2a', color: '#f2dc9a', glow: 0.5 });
  const m0 = z + 0.78, mh = h - 0.86, F = y + d, cx = x + w / 2;
  B.rel('y', x + 0.03, F - 0.004, m0, w - 0.06, 0.01, mh, '#2f8fa0');
  const disc = (u, zc, R, c, dy) => B.push(B.at(new THREE.CylinderGeometry(R, R, 0.008, 22).rotateX(Math.PI / 2), u, F + dy, zc), c);
  const bar = (u, zc, len, th, a, c, dy) => B.push(B.at(new THREE.BoxGeometry(len, th, 0.008).rotateZ(a), u, F + dy, zc), c);
  disc(x + w * 0.7, m0 + mh * 0.74, w * 0.2, '#f2c230', 0.012);
  bar(cx, m0 + mh * 0.42, w * 0.94, 0.09, 0.32, '#e86a9a', 0.016);
  bar(cx, m0 + mh * 0.28, w * 0.94, 0.07, -0.22, '#f6f1e6', 0.02);
  B.rel('y', x + w * 0.28 - 0.015, F + 0.014, m0 + mh * 0.3, 0.03, 0.008, mh * 0.25, '#5a3a2a');
  disc(x + w * 0.28, m0 + mh * 0.6, w * 0.17, '#9b7fd4', 0.024);
  disc(x + w * 0.36, m0 + mh * 0.66, w * 0.1, '#b89be6', 0.028);
  B.text('y', cx, F + 0.02, m0 + 0.04, w * 0.86, 0.17, 'ನಮ್ಮ ಬೆಂಗಳೂರು', { color: '#fbf7ee' });
  B.band(x, y, z + h - 0.03, w, d, '#f6f1e6', 0.04, 0.02);
}

// The old café: cream walls, tall arched windows, green doors and a
// Mangalore-tiled roof, its name painted on a green board.
export function oldCafe(B, r, { x, y, z, w, d, h }) {
  const WALL = '#f1e6c8', T = '#fbf7ee', GR = '#2f6b4f';
  B.box(x, y, z, w, d, h, WALL);
  const n = Math.max(2, Math.round(w / 0.36));
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) * w) / n;
    if (i === Math.floor(n / 2)) B.door('y', u, y + d, z, { doorColor: GR });
    else B.window('y', u, y + d, z + 0.32, 0.18, 0.4, { arch: true, trim: T, glass: '#d8b46a', mullions: true, lightsAt: 0.02, sill: false });
  }
  B.rel('y', x + 0.05, y + d - 0.004, z + 0.64, w - 0.1, 0.04, 0.17, GR);
  B.text('y', x + w / 2, y + d + 0.036, z + 0.645, (w - 0.1) * 0.94, 0.16, 'ಹಳೆಯ ಕೆಫೆ', { bg: GR, color: '#f6efd8', glow: 0.5 });
  for (const face of ['x']) B.window(face, y + d / 2, x + w, z + 0.4, 0.18, 0.4, { arch: true, trim: T, glass: '#d8b46a', lightsAt: 0.02 });
  B.band(x, y, z + h - 0.04, w, d, T, 0.04, 0.03);
  B.gable(x, y, z + h, w, d, 0.36, TILE, WALL, 'x', 0.08);
}

// A gateway arch over the lane's mouth, its name lit at night. Runs along y at x.
export function streetArch(B, x, y0, y1, z, label, color = '#2f6b4f') {
  const T = '#f6f1e6', HT = 1.5;
  for (const yy of [y0, y1]) {
    B.box(x - 0.12, yy - 0.12, z, 0.24, 0.24, 0.12, T);
    B.box(x - 0.08, yy - 0.08, z, 0.16, 0.16, HT, color);
    B.box(x - 0.11, yy - 0.11, z + HT, 0.22, 0.22, 0.05, T);
    B.withKind(KIND.lamp, () => B.sphere(x, yy, z + HT + 0.12, 0.07, '#ffd27a', 8));
  }
  B.box(x - 0.07, y0 + 0.08, z + HT - 0.34, 0.14, y1 - y0 - 0.16, 0.32, color);
  B.box(x - 0.09, y0 - 0.1, z + HT - 0.03, 0.18, y1 - y0 + 0.2, 0.05, T);
  B.text('x', (y0 + y1) / 2, x + 0.07, z + HT - 0.31, Math.min(2.6, (y1 - y0) * 0.78), 0.26, label, { bg: color, color: '#f6efd8', glow: 0.7 });
}

// ---- catalogue ----------------------------------------------------------------------------------
const detail = fn => (t, x, y, o) => t.B.scaled(x, y, o.z, DETAIL, () => fn(t.B, o.r, { ...o, x, y, w: o.w / DETAIL, d: o.d / DETAIL, h: (o.h ?? 2) / DETAIL }));
defineAsset('bengaluru.vidhanaSoudha', { tags: ['landmark', 'bengaluru'], size: [7.0, 4.4], build: (t, x, y, o) => vidhanaSoudha(t.B, x + 0.2, y + 0.2, o.z) });
defineAsset('bengaluru.highCourt', { tags: ['landmark', 'bengaluru'], size: [4.4, 1.9], build: (t, x, y, o) => highCourt(t.B, x, y, o.z, o.w, Math.max(1.0, o.d - 0.4)) });
defineAsset('bengaluru.stateLibrary', { tags: ['landmark', 'bengaluru'], size: [2.8, 1.4], build: (t, x, y, o) => stateLibrary(t.B, x, y, o.z) });
defineAsset('bengaluru.palace', { tags: ['landmark', 'bengaluru'], size: [5.6, 2.6], build: (t, x, y, o) => palace(t.B, x, y, o.z) });
defineAsset('bengaluru.techTower', { tags: ['building', 'bengaluru'], size: [1.8, 1.6], build: (t, x, y, o) => techTower(t.B, o.r, { x, y, z: o.z, w: o.w, d: o.d, h: o.h ?? 4.5 }) });
defineAsset('bengaluru.stMarks', { tags: ['landmark', 'bengaluru'], size: [2.2, 3.4], build: (t, x, y, o) => stMarks(t.B, x, y, o.z) });
defineAsset('bengaluru.pub', { tags: ['building', 'bengaluru'], size: [2.0, 1.4], build: detail((B, r, o) => pubFront(B, r, o)) });
defineAsset('bengaluru.shop', { tags: ['building', 'bengaluru'], size: [2.0, 1.4], build: detail((B, r, o) => bazaarShop(B, r, o)) });
defineAsset('bengaluru.bullTemple', { tags: ['landmark', 'bengaluru'], size: [3.0, 2.8], build: (t, x, y, o) => bullTemple(t.B, x + 0.1, y + 0.1, o.z) });
defineAsset('bengaluru.glasshouse', { tags: ['landmark', 'bengaluru'], size: [4.6, 2.2], build: (t, x, y, o) => glasshouse(t.B, x + 0.1, y + 0.1, o.z) });
defineAsset('bengaluru.kempegowdaTower', { tags: ['landmark', 'bengaluru'], size: [1.8, 1.5], build: (t, x, y, o) => kempegowdaTower(t.B, x + 0.9, y + 0.75, o.z) });
defineAsset('bengaluru.tiledHouse', { tags: ['building', 'bengaluru'], size: [1.8, 1.2], build: detail((B, r, o) => tiledHouse(B, r, o)) });
defineAsset('bengaluru.bookshop', { tags: ['building', 'bengaluru'], size: [1.9, 1.6], build: detail((B, r, o) => bookshop(B, r, o)) });
defineAsset('bengaluru.balconyPub', { tags: ['building', 'bengaluru'], size: [2.0, 1.6], build: detail((B, r, o) => balconyPub(B, r, o)) });
defineAsset('bengaluru.muralHouse', { tags: ['building', 'bengaluru'], size: [1.3, 1.6], build: detail((B, r, o) => muralHouse(B, r, o)) });
defineAsset('bengaluru.oldCafe', { tags: ['building', 'bengaluru'], size: [1.0, 1.6], build: detail((B, r, o) => oldCafe(B, r, o)) });
defineAsset('bengaluru.darshini', { tags: ['street', 'bengaluru'], size: [2.2, 2.2], build: (t, x, y, o) => darshini(t.B, x, y, o.z) });
defineAsset('bengaluru.summerPalace', { tags: ['landmark', 'bengaluru'], size: [3.9, 2.5], build: (t, x, y, o) => summerPalace(t.B, x + 0.15, y + 0.15, o.z) });
