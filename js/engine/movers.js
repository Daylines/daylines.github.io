// Vehicles, animals and the PathMover that drives everything that moves.
// Vehicles are one merged, rounded mesh each (one draw call); people live in
// crowd.js as instanced meshes. Models face +X (three). Paths are in plan
// units; PathMover converts to scene units with K.

import * as THREE from 'three';
import { signPlane } from './signs.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { prep, colorize, GLASS, KIND, glassKind } from './build.js';
import { PALETTE as C } from './palette.js';
import { K, view } from './world.js';

export const SKINS = ['#8d5a3b', '#a86f4e', '#c68b62', '#6e4630', '#b97a55', '#d9a47c'];
export const HAIR = ['#3b2a20', '#2b2122', '#5a3a26', '#8a5a3a', '#4a3428', '#c9a06a'];
export const LEGS = ['#5b6f99', '#6f86b3', '#c9b79a', '#8a9bb5', '#efe6d4', '#4a5a7c', '#a88f72', '#3b4a6b'];
export const SHIRTS = [C.terracotta, C.ochre, C.teal, C.rose, '#3f7fae', '#f2efe6', '#7b5ea7', '#e8c33a', '#5e9a4a', '#d9534f', '#f2efe6', '#e88fb4', '#9cc2e3'];
export const randomLook = r => {
  const pick = a => a[Math.floor(r() * a.length)];
  return { shirt: pick(SHIRTS), skin: pick(SKINS), hair: pick(HAIR), legs: pick(LEGS), long: r() < 0.4 };
};

const VEH = 2.45; // vehicles are modelled small and scaled to real size here
// Destination boards down both sides of a bus (x along the bus, y up, at height y0).
function destBoards(m, dest, len, y0, half, x0 = 0) {
  if (!dest) return m;
  for (const s of [1, -1]) {
    const p = signPlane(dest, len * VEH, 0.062 * VEH, { bg: '#2b2527', color: '#ffc04a', glow: 0.8 });
    p.position.set(x0 * VEH, y0 * VEH, s * (half + 0.006) * VEH);
    if (s < 0) p.rotation.y = Math.PI;
    m.add(p);
  }
  return m;
}
const cache = new Map();
const part = (geo, color, x = 0, y = 0, z = 0) => colorize(prep(geo.translate(x, y, z)), color);
const lampPart = (geo, color, x = 0, y = 0, z = 0) => colorize(prep(geo.translate(x, y, z)), color, KIND.lamp);
const rbox = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, r);
function merged(key, scale, build) {
  let g = cache.get(key);
  if (!g) { g = mergeGeometries(build()); g.scale(scale, scale, scale); cache.set(key, g); }
  return g;
}
const wheels = (xs, zs, r = 0.055) => xs.flatMap(x => zs.map(z => part(new THREE.CylinderGeometry(r, r, 0.04, 14).rotateX(Math.PI / 2), '#2b2527', x, r, z)));

// ---- vehicles -------------------------------------------------------------------------
// Models are built small (≈ plan units ÷ VEH) facing +X, merged per type and
// colour. Glass is real glass (it lights up at night via glassKind), lamps
// glow, tail-lights are red.
const WIN = '#5d6d88', CHROME = '#d8d6d0', TYRE = '#2b2527', TAIL = '#d9534f';
const glassPart = (geo, x, y, z) => colorize(prep(geo.translate(x, y, z)), WIN, glassKind(0.2));
function detailWheels(xs, zs, r = 0.055) {
  const out = [];
  for (const x of xs) for (const z of zs) {
    out.push(part(new THREE.CylinderGeometry(r, r, 0.045, 16).rotateX(Math.PI / 2), TYRE, x, r, z));
    out.push(part(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.05, 12).rotateX(Math.PI / 2), CHROME, x, r, z));
  }
  return out;
}
// Shared front/back details for four-wheelers of length L, width W.
function carTrim(L, W, y, color) {
  return [
    part(rbox(0.03, 0.035, W + 0.01, 0.012), CHROME, L / 2 + 0.005, y - 0.03, 0),        // front bumper
    part(rbox(0.03, 0.035, W + 0.01, 0.012), CHROME, -L / 2 - 0.005, y - 0.03, 0),       // rear bumper
    lampPart(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 12).rotateZ(Math.PI / 2), '#f4dc94', L / 2 + 0.005, y, W * 0.32),
    lampPart(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 12).rotateZ(Math.PI / 2), '#f4dc94', L / 2 + 0.005, y, -W * 0.32),
    lampPart(new THREE.BoxGeometry(0.012, 0.022, 0.05), TAIL, -L / 2 - 0.004, y + 0.005, W * 0.33),
    lampPart(new THREE.BoxGeometry(0.012, 0.022, 0.05), TAIL, -L / 2 - 0.004, y + 0.005, -W * 0.33),
    part(new THREE.BoxGeometry(0.06, 0.02, 0.012), '#ffffff', L / 2 - 0.005, y - 0.025, 0),  // number plate
  ];
}

const CAR_TYPES = {
  sedan: (color, roof) => [
    part(rbox(0.6, 0.1, 0.27, 0.04), color, 0, 0.1, 0),
    part(rbox(0.34, 0.1, 0.245, 0.045), color, -0.02, 0.19, 0),
    part(rbox(0.32, 0.02, 0.25, 0.01), roof ?? color, -0.02, 0.245, 0),
    glassPart(new THREE.BoxGeometry(0.02, 0.07, 0.21).rotateZ(-0.5), 0.14, 0.19, 0),       // windscreen
    glassPart(new THREE.BoxGeometry(0.02, 0.07, 0.21).rotateZ(0.5), -0.18, 0.19, 0),       // rear window
    glassPart(new THREE.BoxGeometry(0.11, 0.065, 0.256), 0.05, 0.195, 0),                   // front side windows
    glassPart(new THREE.BoxGeometry(0.11, 0.065, 0.256), -0.085, 0.195, 0),                 // rear side windows
    part(new THREE.BoxGeometry(0.008, 0.07, 0.275), shadeHex(color), -0.02, 0.1, 0),       // door line
    part(rbox(0.03, 0.02, 0.025, 0.008), color, 0.08, 0.17, 0.145), part(rbox(0.03, 0.02, 0.025, 0.008), color, 0.08, 0.17, -0.145), // mirrors
    ...carTrim(0.6, 0.27, 0.1, color),
    ...detailWheels([0.19, -0.19], [0.125, -0.125]),
  ],
  hatch: (color, roof) => [
    part(rbox(0.48, 0.1, 0.26, 0.04), color, 0, 0.1, 0),
    part(rbox(0.3, 0.11, 0.24, 0.045), color, -0.05, 0.19, 0),
    part(rbox(0.28, 0.02, 0.245, 0.01), roof ?? color, -0.05, 0.25, 0),
    glassPart(new THREE.BoxGeometry(0.02, 0.075, 0.2).rotateZ(-0.55), 0.105, 0.19, 0),
    glassPart(new THREE.BoxGeometry(0.2, 0.07, 0.252), -0.05, 0.2, 0),
    part(new THREE.BoxGeometry(0.008, 0.07, 0.265), shadeHex(color), 0.0, 0.1, 0),
    ...carTrim(0.48, 0.26, 0.1, color),
    ...detailWheels([0.15, -0.15], [0.12, -0.12]),
  ],
  van: (color, roof) => [
    part(rbox(0.64, 0.22, 0.28, 0.05), color, 0, 0.16, 0),
    part(rbox(0.6, 0.02, 0.27, 0.01), roof ?? '#f6f1e6', 0, 0.28, 0),
    glassPart(new THREE.BoxGeometry(0.02, 0.09, 0.22).rotateZ(-0.35), 0.3, 0.2, 0),
    glassPart(new THREE.BoxGeometry(0.5, 0.075, 0.285), -0.02, 0.215, 0),
    part(new THREE.BoxGeometry(0.008, 0.14, 0.29), shadeHex(color), 0.12, 0.14, 0),
    part(new THREE.BoxGeometry(0.008, 0.14, 0.29), shadeHex(color), -0.08, 0.14, 0),
    part(new THREE.BoxGeometry(0.64, 0.025, 0.285), '#f6f1e6', 0, 0.12, 0),                // stripe
    ...carTrim(0.64, 0.28, 0.1, color),
    ...detailWheels([0.21, -0.21], [0.13, -0.13]),
  ],
  taxi: () => [
    ...CAR_TYPES.sedan('#2b2527', '#e8c33a'),
    part(rbox(0.34, 0.03, 0.25, 0.01), '#e8c33a', -0.02, 0.23, 0),                         // yellow top half
    lampPart(rbox(0.09, 0.035, 0.05, 0.01), '#e8c33a', -0.02, 0.27, 0),                    // roof sign
  ],
  // The Ambassador: Kolkata's yellow taxi. Rounded, high-shouldered body,
  // a domed roof, a big chrome grille and round headlamps.
  ambassador: (color = '#f2c230') => [
    part(rbox(0.6, 0.12, 0.27, 0.055), color, 0, 0.11, 0),
    part(rbox(0.2, 0.05, 0.28, 0.025), color, 0.19, 0.15, 0),                              // front wings
    part(rbox(0.16, 0.05, 0.28, 0.025), color, -0.2, 0.15, 0),                             // rear wings
    part(rbox(0.34, 0.12, 0.245, 0.06), color, -0.03, 0.21, 0),                            // domed cabin
    glassPart(new THREE.BoxGeometry(0.02, 0.07, 0.2).rotateZ(-0.35), 0.13, 0.21, 0),
    glassPart(new THREE.BoxGeometry(0.02, 0.07, 0.2).rotateZ(0.35), -0.19, 0.21, 0),
    glassPart(new THREE.BoxGeometry(0.11, 0.06, 0.25), 0.04, 0.215, 0),
    glassPart(new THREE.BoxGeometry(0.11, 0.06, 0.25), -0.09, 0.215, 0),
    part(new THREE.BoxGeometry(0.014, 0.05, 0.16), CHROME, 0.302, 0.12, 0),                // grille
    ...[-0.05, -0.025, 0, 0.025, 0.05].map(z => part(new THREE.BoxGeometry(0.016, 0.045, 0.006), '#5a5a5a', 0.305, 0.12, z)),
    part(new THREE.BoxGeometry(0.008, 0.08, 0.275), shadeHex(color), -0.03, 0.11, 0),
    part(new THREE.BoxGeometry(0.6, 0.012, 0.277), '#2b2527', 0, 0.075, 0),                  // black sill
    lampPart(rbox(0.07, 0.025, 0.04, 0.01), '#f6f1e6', -0.03, 0.29, 0),                     // roof "TAXI" lamp
    ...carTrim(0.6, 0.27, 0.11, color),
    ...detailWheels([0.19, -0.19], [0.125, -0.125]),
  ],
  // Auto-rickshaw: three wheels, green body, yellow canopy, open sides.
  rickshaw: (body = '#3d8b5a') => [
    part(rbox(0.34, 0.08, 0.22, 0.04), body, -0.03, 0.09, 0),
    part(rbox(0.12, 0.1, 0.12, 0.04), body, 0.16, 0.11, 0),
    part(rbox(0.36, 0.035, 0.25, 0.03), '#e8c33a', -0.03, 0.31, 0),
    part(new THREE.BoxGeometry(0.02, 0.15, 0.2).rotateZ(-0.25), '#e8c33a', 0.13, 0.23, 0),
    glassPart(new THREE.BoxGeometry(0.012, 0.09, 0.16).rotateZ(-0.25), 0.145, 0.235, 0),
    part(new THREE.BoxGeometry(0.02, 0.18, 0.02), '#2b2527', -0.19, 0.21, 0.11), part(new THREE.BoxGeometry(0.02, 0.18, 0.02), '#2b2527', -0.19, 0.21, -0.11),
    part(rbox(0.12, 0.06, 0.2, 0.02), '#2b2527', -0.08, 0.16, 0),                           // seat
    lampPart(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10).rotateZ(Math.PI / 2), '#f4dc94', 0.225, 0.13, 0),
    lampPart(new THREE.BoxGeometry(0.01, 0.02, 0.04), TAIL, -0.205, 0.1, 0.07), lampPart(new THREE.BoxGeometry(0.01, 0.02, 0.04), TAIL, -0.205, 0.1, -0.07),
    ...detailWheels([0.17], [0], 0.045), ...detailWheels([-0.12], [0.1, -0.1], 0.045),
  ],
};
// Plan-unit half lengths (for queueing at lights).
export const CAR_HALF = { sedan: 0.48, hatch: 0.39, van: 0.51, taxi: 0.48, ambassador: 0.49, rickshaw: 0.33, bus: 0.88 };

export function makeCar(mat, { type = 'sedan', color = '#d9534f', roof, rickshaw } = {}) {
  if (type === 'rickshaw') return new THREE.Mesh(merged(`car|rickshaw|${rickshaw}`, VEH, () => CAR_TYPES.rickshaw(rickshaw)), mat);
  if (type === 'ambassador') return new THREE.Mesh(merged(`car|ambassador|${color}`, VEH, () => CAR_TYPES.ambassador(color)), mat);
  return new THREE.Mesh(merged(`car|${type}|${color}|${roof}`, VEH, () => CAR_TYPES[type](color, roof)), mat);
}

// Double-decker city bus (Mumbai's red BEST buses): two decks of windows,
// a cream belt line, destination board, rounded roof.
// Bus detailing shared by both kinds of bus: window pillars across a glass
// band (so it reads as separate windows, not one strip), a darker skirt,
// black wheel arches, a framed windscreen and a lit destination board.
function busDetail(L, W, glassY, glassH, color, { front = true } = {}) {
  const dark = shadeHex(color, 0.72), out = [];
  for (let x = -L / 2 + 0.1; x < L / 2 - 0.08; x += 0.11) out.push(part(new THREE.BoxGeometry(0.018, glassH + 0.004, W + 0.012), dark, x, glassY, 0));
  out.push(part(new THREE.BoxGeometry(L - 0.04, 0.03, W + 0.012), dark, 0, 0.07, 0));                                   // skirt
  for (const x of [0.36 * L / 1.1, -0.34 * L / 1.1]) out.push(part(new THREE.CylinderGeometry(0.085, 0.085, W + 0.002, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), '#2b2527', x, 0.065, 0));   // arch, just inside the tyres
  if (front) {
    out.push(part(new THREE.BoxGeometry(0.014, glassH + 0.03, W - 0.03), dark, L / 2 + 0.004, glassY, 0));             // windscreen frame
    out.push(part(new THREE.BoxGeometry(0.014, 0.012, W - 0.03), dark, L / 2 + 0.008, glassY, 0));                      // wiper bar
  }
  return out;
}

export function makeBus(mat, { color = '#c8372d', belt = '#f2e6cf', dest = null } = {}) {
  return destBoards(new THREE.Mesh(merged(`bus|${color}`, VEH, () => [
    part(rbox(1.1, 0.22, 0.3, 0.05), color, 0, 0.16, 0),
    part(rbox(1.08, 0.18, 0.3, 0.05), color, 0, 0.37, 0),
    glassPart(new THREE.BoxGeometry(0.98, 0.08, 0.306), -0.03, 0.2, 0),
    glassPart(new THREE.BoxGeometry(1.0, 0.085, 0.306), -0.01, 0.39, 0),
    glassPart(new THREE.BoxGeometry(0.02, 0.1, 0.24), 0.55, 0.21, 0),
    glassPart(new THREE.BoxGeometry(0.02, 0.09, 0.24), 0.545, 0.39, 0),
    part(new THREE.BoxGeometry(1.1, 0.03, 0.307), belt, 0, 0.285, 0),
    part(rbox(1.06, 0.03, 0.28, 0.012), '#efe6d4', 0, 0.47, 0),
    part(new THREE.BoxGeometry(0.012, 0.035, 0.18), '#2b2527', 0.555, 0.32, 0),
    lampPart(new THREE.BoxGeometry(0.01, 0.025, 0.12), '#ffb52e', 0.556, 0.32, 0),
    part(new THREE.BoxGeometry(0.06, 0.14, 0.012), '#2b2527', 0.32, 0.17, 0.152),     // door
    part(new THREE.BoxGeometry(0.07, 0.15, 0.006), shadeHex(color, 0.7), 0.32, 0.17, 0.155),
    ...busDetail(1.1, 0.3, 0.2, 0.08, color),
    ...busDetail(1.08, 0.3, 0.39, 0.085, color, { front: false }).slice(0, 9),
    ...carTrim(1.1, 0.3, 0.1, color),
    ...detailWheels([0.36, -0.34], [0.135, -0.135], 0.065),
  ]), mat), dest, 0.5, 0.285, 0.153, 0.05);
}

// Suburban local-train coach: cream body with a maroon band, door openings,
// barred windows, grey roof; the lead coach carries a pantograph.
export function makeCoach(mat, { lead = false, band = '#7b3550', body = '#ece3cf' } = {}) {
  return new THREE.Mesh(merged(`coach|${lead}|${band}|${body}`, VEH, () => {
    const parts = [
      part(rbox(0.6, 0.17, 0.2, 0.05), body, 0, 0.13, 0),
      part(new THREE.BoxGeometry(0.6, 0.035, 0.205), band, 0, 0.075, 0),
      part(new THREE.BoxGeometry(0.6, 0.012, 0.205), band, 0, 0.205, 0),
      part(rbox(0.58, 0.03, 0.18, 0.015), '#9a948c', 0, 0.225, 0),
      ...[-0.27, -0.01, 0.25].map(x => part(new THREE.BoxGeometry(0.05, 0.13, 0.206), '#3a3340', x, 0.125, 0)),    // open doors
    ];
    for (const x of [-0.17, -0.1, 0.09, 0.16]) parts.push(glassPart(new THREE.BoxGeometry(0.05, 0.05, 0.204), x, 0.15, 0));
    for (const x of [-0.18, 0.18]) for (const z of [0.07, -0.07]) parts.push(part(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 10).rotateX(Math.PI / 2), TYRE, x, 0.035, z));
    if (lead) parts.push(part(new THREE.BoxGeometry(0.15, 0.012, 0.012).rotateZ(0.6), '#3a3340', 0.05, 0.27, 0), part(new THREE.BoxGeometry(0.15, 0.012, 0.012).rotateZ(-0.6), '#3a3340', 0.05, 0.27, 0), part(new THREE.BoxGeometry(0.02, 0.008, 0.14), '#3a3340', 0.05, 0.31, 0));
    return parts;
  }), mat);
}

// Koli fishing boat: tapered wooden hull in bright stripes, a little cabin,
// a mast with bunting.
export function makeFishingBoat(mat, { hull = '#3f7fae', stripe = '#e8c33a', flag = '#d9534f' } = {}) {
  return new THREE.Mesh(merged(`fish|${hull}|${stripe}`, 2.1, () => [
    part(rbox(0.5, 0.09, 0.2, 0.04), hull, -0.02, 0.05, 0),
    part(new THREE.ConeGeometry(0.1, 0.18, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4).scale(1, 0.5, 1), hull, 0.31, 0.06, 0),
    part(new THREE.BoxGeometry(0.54, 0.025, 0.205), stripe, 0, 0.075, 0),
    part(rbox(0.16, 0.1, 0.14, 0.02), '#f6f1e6', -0.1, 0.14, 0),
    part(new THREE.BoxGeometry(0.17, 0.02, 0.15), stripe, -0.1, 0.2, 0),
    part(new THREE.CylinderGeometry(0.008, 0.008, 0.45, 5), '#6b4a2a', 0.08, 0.3, 0),
    part(new THREE.ConeGeometry(0.06, 0.1, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.1), flag, 0.13, 0.48, 0),
    part(new THREE.ConeGeometry(0.04, 0.07, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.1), '#5e9a4a', 0.11, 0.4, 0),
    part(new THREE.ConeGeometry(0.04, 0.07, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.1), '#e8c33a', 0.11, 0.33, 0),
  ]), mat);
}

function shadeHex(hex, f = 0.7) {
  const n = parseInt(hex.slice(1), 16);
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v * f).toString(16).padStart(2, '0')).join('');
}

// Tram / bus: long rounded body, ribbon of windows, roof trim, trolley pole.
export function makeTram(mat, { color = '#d9534f', band = '#e8c33a' } = {}) {
  return new THREE.Mesh(merged(`tram|${color}|${band}`, VEH, () => [
    part(rbox(1.3, 0.24, 0.32, 0.06), color, 0, 0.17, 0),
    // Windows: a glass band clearly proud of the body (no coplanar faces),
    // divided into panes, with the roof band sitting on top of it.
    colorize(prep(new THREE.BoxGeometry(1.2, 0.1, 0.334).translate(0, 0.33, 0)), GLASS, glassKind(0.05)),
    part(new THREE.BoxGeometry(1.3, 0.05, 0.31).translate(0, 0.33, 0), color, 0, 0, 0),
    part(rbox(1.3, 0.06, 0.33, 0.03), band, 0, 0.41, 0),
    part(rbox(1.1, 0.04, 0.24, 0.02), color, 0, 0.46, 0),
    part(new THREE.BoxGeometry(1.3, 0.03, 0.326), band, 0, 0.14, 0),                              // waist stripe
    ...busDetail(1.3, 0.334, 0.33, 0.1, color),
    ...[-0.35, 0.35].map(x => part(new THREE.BoxGeometry(0.1, 0.2, 0.008), shadeHex(color, 0.6), x, 0.18, 0.164)),   // doors
    part(new THREE.BoxGeometry(0.012, 0.035, 0.18), '#2b2527', 0.652, 0.42, 0),
    lampPart(new THREE.BoxGeometry(0.008, 0.022, 0.14), '#ffb52e', 0.659, 0.42, 0),
    lampPart(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 12).rotateZ(Math.PI / 2), '#f4dc94', 0.656, 0.12, 0),
    part(new THREE.BoxGeometry(0.6, 0.012, 0.015).rotateZ(0.5), '#3a3340', 0.1, 0.62, 0),
    ...wheels([0.45, -0.45], [0.14, -0.14], 0.06),
  ]), mat);
}

export function makeBoat(mat, { color }) {
  return new THREE.Mesh(merged(`boat|${color}`, 2.1, () => [
    part(rbox(0.62, 0.1, 0.26, 0.04), '#f6f1e6', 0, 0.05, 0),
    part(rbox(0.64, 0.03, 0.275, 0.012), color, 0, 0.075, 0),
    part(rbox(0.24, 0.12, 0.18, 0.03), '#f6f1e6', -0.06, 0.16, 0),
    part(rbox(0.2, 0.04, 0.185, 0.015), GLASS, -0.06, 0.18, 0),
    part(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10), color, -0.1, 0.28, 0),
  ]), mat);
}

export function makeSailboat(mat, { color = '#f6f1e6' } = {}) {
  return new THREE.Mesh(merged(`sail|${color}`, 2.1, () => [
    part(rbox(0.5, 0.08, 0.18, 0.035), '#f6f1e6', 0, 0.04, 0),
    part(rbox(0.52, 0.025, 0.19, 0.01), '#3f7fae', 0, 0.065, 0),
    part(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6), '#3a3340', 0.02, 0.38, 0),
    part(new THREE.ConeGeometry(0.16, 0.5, 3).scale(1, 1, 0.12), color, -0.08, 0.36, 0),
  ]), mat);
}

// Hand-pulled rickshaw (Kolkata): two tall wheels, a black hood over a red
// seat, long shafts, and the puller in a vest between them, leaning in.
export function makeHandRickshaw(mat, { hood = '#2b2527', seat = '#c8372d', rider = true } = {}) {
  return new THREE.Mesh(merged(`handrick|${hood}|${seat}|${rider}`, 2.45, () => {
    const parts = [
      part(new THREE.TorusGeometry(0.075, 0.008, 6, 18), '#2b2527', -0.05, 0.075, 0.09),
      part(new THREE.TorusGeometry(0.075, 0.008, 6, 18), '#2b2527', -0.05, 0.075, -0.09),
      part(new THREE.CylinderGeometry(0.006, 0.006, 0.19, 4).rotateX(Math.PI / 2), '#2b2527', -0.05, 0.075, 0),
      part(rbox(0.12, 0.03, 0.17, 0.01), '#8a5a3a', -0.05, 0.13, 0),
      part(rbox(0.1, 0.05, 0.16, 0.015), seat, -0.06, 0.165, 0),
      part(new THREE.SphereGeometry(0.09, 10, 6, 0, Math.PI, 0, Math.PI / 2).rotateY(Math.PI / 2).scale(0.9, 1.1, 1), hood, -0.08, 0.17, 0),
      part(new THREE.BoxGeometry(0.28, 0.01, 0.01), '#8a5a3a', 0.13, 0.13, 0.07),
      part(new THREE.BoxGeometry(0.28, 0.01, 0.01), '#8a5a3a', 0.13, 0.13, -0.07),
      part(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 3).rotateX(Math.PI / 2), '#8a5a3a', 0.27, 0.13, 0),
    ];
    if (rider) parts.push(
      part(rbox(0.05, 0.06, 0.05, 0.015), '#f6f1e6', -0.05, 0.215, 0), part(new THREE.SphereGeometry(0.022, 8, 6), '#8a5a3a', -0.05, 0.27, 0),
    );
    // The puller: legs, a white vest, a red gamchha on the head.
    parts.push(
      part(new THREE.CapsuleGeometry(0.012, 0.08, 3, 6).rotateZ(0.25), '#8a5a3a', 0.25, 0.06, 0.02),
      part(new THREE.CapsuleGeometry(0.012, 0.08, 3, 6).rotateZ(-0.25), '#8a5a3a', 0.25, 0.06, -0.02),
      part(rbox(0.045, 0.07, 0.055, 0.015).rotateZ(-0.35), '#f1ece2', 0.24, 0.15, 0),
      part(new THREE.SphereGeometry(0.022, 8, 6), '#8a5a3a', 0.26, 0.2, 0),
      part(new THREE.SphereGeometry(0.024, 8, 6).scale(1, 0.6, 1), '#c8372d', 0.26, 0.215, 0),
    );
    return parts;
  }), mat);
}

// Kolkata private bus: single deck, painted in two bold colours with a
// stripe, open doorways, a roof rack, a conductor hanging off the door.
export function makeCityBus(mat, { color = '#3f7fae', band = '#e8c33a', roof = '#f2ead8', dest = null } = {}) {
  return destBoards(new THREE.Mesh(merged(`citybus|${color}|${band}`, VEH, () => [
    part(rbox(0.98, 0.24, 0.3, 0.05), color, 0, 0.17, 0),
    glassPart(new THREE.BoxGeometry(0.86, 0.09, 0.306), -0.03, 0.23, 0),
    glassPart(new THREE.BoxGeometry(0.02, 0.11, 0.25), 0.49, 0.23, 0),
    part(new THREE.BoxGeometry(0.98, 0.035, 0.307), band, 0, 0.13, 0),
    part(rbox(0.96, 0.03, 0.29, 0.012), roof, 0, 0.3, 0),
    ...[-0.3, -0.1, 0.1, 0.3].map(x => part(new THREE.BoxGeometry(0.012, 0.03, 0.28), '#3a3340', x, 0.33, 0)),     // roof rack
    part(new THREE.BoxGeometry(0.1, 0.16, 0.01), '#3a3340', 0.32, 0.15, 0.153),                                    // front door
    part(new THREE.BoxGeometry(0.1, 0.16, 0.01), '#3a3340', -0.3, 0.15, 0.153),                                    // back door
    part(rbox(0.04, 0.07, 0.04, 0.012), '#f6f1e6', -0.3, 0.18, 0.175), part(new THREE.SphereGeometry(0.02, 8, 6), '#8a5a3a', -0.3, 0.235, 0.175),
    part(new THREE.BoxGeometry(0.012, 0.035, 0.2), '#2b2527', 0.495, 0.315, 0),                                    // destination board
    lampPart(new THREE.BoxGeometry(0.008, 0.022, 0.16), '#ffb52e', 0.502, 0.315, 0),
    part(new THREE.BoxGeometry(0.98, 0.012, 0.31), shadeHex(roof, 0.8), 0, 0.29, 0),                                    // roof line
    ...busDetail(0.98, 0.3, 0.23, 0.09, color),
    ...carTrim(0.98, 0.3, 0.11, color),
    ...detailWheels([0.32, -0.3], [0.14, -0.14], 0.06),
  ]), mat), dest, 0.5, 0.25, 0.153, 0.03);
}

// Thela: a porter's flat handcart piled with sacks, pushed by a man in a vest.
export function makeThela(mat, { load = ['#e8dcc0', '#d8c3a0', '#c9b48e'] } = {}) {
  return new THREE.Mesh(merged(`thela|${load.join()}`, 2.45, () => [
    part(rbox(0.3, 0.02, 0.16, 0.008), '#8a6a45', 0, 0.1, 0),
    part(new THREE.TorusGeometry(0.06, 0.008, 6, 14), '#2b2527', 0.03, 0.06, 0.09),
    part(new THREE.TorusGeometry(0.06, 0.008, 6, 14), '#2b2527', 0.03, 0.06, -0.09),
    ...load.map((c, i) => part(rbox(0.1, 0.05, 0.12, 0.02), c, -0.08 + i * 0.09, 0.135 + (i % 2) * 0.02, 0)),
    part(rbox(0.09, 0.05, 0.11, 0.02), load[0], -0.03, 0.18, 0),
    part(new THREE.BoxGeometry(0.12, 0.01, 0.01), '#8a6a45', -0.2, 0.12, 0.06), part(new THREE.BoxGeometry(0.12, 0.01, 0.01), '#8a6a45', -0.2, 0.12, -0.06),
    part(new THREE.CapsuleGeometry(0.012, 0.08, 3, 6).rotateZ(-0.25), '#8a5a3a', -0.3, 0.06, 0.02),
    part(new THREE.CapsuleGeometry(0.012, 0.08, 3, 6).rotateZ(0.25), '#8a5a3a', -0.3, 0.06, -0.02),
    part(rbox(0.045, 0.07, 0.055, 0.015).rotateZ(0.35), '#f1ece2', -0.28, 0.15, 0),
    part(new THREE.SphereGeometry(0.022, 8, 6), '#8a5a3a', -0.29, 0.2, 0),
  ]), mat);
}

// Nouka: a Bengal country boat, dark wood with an arched bamboo hood and a boatman's oar.
export function makeNouka(mat, { hood = '#c9a46a', hull = '#6b4a2a' } = {}) {
  return new THREE.Mesh(merged(`nouka|${hood}|${hull}`, 2.1, () => [
    part(rbox(0.6, 0.07, 0.18, 0.035), hull, 0, 0.04, 0),
    part(new THREE.ConeGeometry(0.07, 0.16, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4).scale(1, 0.6, 1), hull, 0.36, 0.06, 0),
    part(new THREE.ConeGeometry(0.07, 0.12, 4).rotateZ(Math.PI / 2).rotateX(Math.PI / 4).scale(1, 0.6, 1), hull, -0.34, 0.06, 0),
    part(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 12, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), hood, -0.02, 0.08, 0),
    part(new THREE.CylinderGeometry(0.006, 0.006, 0.32, 4).rotateZ(1.1), '#8a5a3a', -0.28, 0.12, 0.05),
    part(rbox(0.04, 0.06, 0.04, 0.012), '#f6f1e6', -0.24, 0.12, 0), part(new THREE.SphereGeometry(0.02, 8, 6), '#8a5a3a', -0.24, 0.17, 0),
  ]), mat);
}

// Victoria buggy: a white, gilded horse carriage with a coachman (the rides
// round the Victoria Memorial). Facing +X, horse in front.
export function makeBuggy(mat, { horse = '#f1ece2', trim = '#e2b64a' } = {}) {
  return new THREE.Mesh(merged(`buggy|${horse}|${trim}`, 2.45, () => [
    part(new THREE.CapsuleGeometry(0.04, 0.11, 4, 8).rotateZ(Math.PI / 2), horse, 0.22, 0.15, 0),
    part(new THREE.CapsuleGeometry(0.02, 0.06, 4, 6).rotateZ(-0.7), horse, 0.31, 0.2, 0),
    part(rbox(0.06, 0.03, 0.03, 0.01).rotateZ(-0.3), horse, 0.35, 0.23, 0),
    part(new THREE.SphereGeometry(0.02, 6, 5), '#d9534f', 0.3, 0.26, 0),                                     // plume
    ...[[0.27, 0.025], [0.27, -0.025], [0.17, 0.025], [0.17, -0.025]].map(([x, z]) => part(new THREE.CapsuleGeometry(0.01, 0.08, 3, 6), horse, x, 0.06, z)),
    part(new THREE.BoxGeometry(0.2, 0.008, 0.008), '#8a5a3a', 0.1, 0.13, 0.05), part(new THREE.BoxGeometry(0.2, 0.008, 0.008), '#8a5a3a', 0.1, 0.13, -0.05),
    part(rbox(0.2, 0.1, 0.15, 0.03), '#f6f2ea', -0.08, 0.17, 0),
    part(new THREE.BoxGeometry(0.2, 0.015, 0.155), trim, -0.08, 0.22, 0),
    part(new THREE.SphereGeometry(0.09, 10, 6, 0, Math.PI, 0, Math.PI / 2).rotateY(Math.PI / 2).scale(0.8, 0.9, 0.85), '#7b3550', -0.12, 0.22, 0),
    part(new THREE.TorusGeometry(0.06, 0.008, 6, 16), trim, -0.08, 0.06, 0.08), part(new THREE.TorusGeometry(0.06, 0.008, 6, 16), trim, -0.08, 0.06, -0.08),
    part(rbox(0.04, 0.05, 0.04, 0.012), '#c8372d', 0.03, 0.22, 0), part(new THREE.SphereGeometry(0.018, 8, 6), '#8a5a3a', 0.03, 0.27, 0),
  ]), mat);
}

// Camel pulling a flat wooden cart with a driver and a load of sacks,
// facing +X (camel in front). About 1.4 plan units long.
export function makeCamelCart(mat, { load = ['#d9534f', '#e8c33a', '#f6f1e6'], turban = '#e8a23a' } = {}) {
  const CAMEL = '#c9965e', WOOD = '#8a5a3a';
  return new THREE.Mesh(merged(`camelcart|${load.join()}|${turban}`, 2.45, () => [
    // camel
    part(new THREE.CapsuleGeometry(0.06, 0.13, 4, 10).rotateZ(Math.PI / 2), CAMEL, 0.2, 0.25, 0),
    part(new THREE.SphereGeometry(0.055, 10, 8).scale(1.1, 0.9, 0.9), CAMEL, 0.19, 0.31, 0),
    part(new THREE.CapsuleGeometry(0.025, 0.13, 4, 8).rotateZ(-0.55), CAMEL, 0.33, 0.33, 0),
    part(rbox(0.09, 0.04, 0.045, 0.015), CAMEL, 0.4, 0.4, 0),
    ...[[0.26, 0.035], [0.26, -0.035], [0.14, 0.035], [0.14, -0.035]].map(([x, z]) => part(new THREE.CapsuleGeometry(0.014, 0.17, 3, 6), CAMEL, x, 0.11, z)),
    part(new THREE.BoxGeometry(0.1, 0.02, 0.13), '#c8372d', 0.2, 0.3, 0),                      // saddle cloth
    // shafts and cart
    part(new THREE.BoxGeometry(0.22, 0.012, 0.012), WOOD, 0.04, 0.17, 0.05),
    part(new THREE.BoxGeometry(0.22, 0.012, 0.012), WOOD, 0.04, 0.17, -0.05),
    part(new THREE.BoxGeometry(0.3, 0.025, 0.16), WOOD, -0.18, 0.15, 0),
    part(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 14).rotateX(Math.PI / 2), '#5a3a2a', -0.18, 0.085, 0.09),
    part(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 14).rotateX(Math.PI / 2), '#5a3a2a', -0.18, 0.085, -0.09),
    ...load.map((c, i) => part(rbox(0.08, 0.05, 0.06, 0.02), c, -0.26 + i * 0.065, 0.19, (i % 2 ? 0.03 : -0.03))),
    // driver
    part(rbox(0.05, 0.07, 0.05, 0.015), '#f6f1e6', -0.07, 0.2, 0),
    part(new THREE.SphereGeometry(0.022, 8, 6), '#8a5a3a', -0.07, 0.255, 0),
    part(new THREE.SphereGeometry(0.026, 8, 6).scale(1, 0.7, 1), turban, -0.07, 0.272, 0),
  ]), mat);
}

// Elephant in festive paint with a cloth and a howdah, facing +X. Move with
// kind 'dog' for a slow sway.
export function makeElephant(mat, { cloth = '#c8372d', howdah = '#e2b64a' } = {}) {
  const G = '#9a9298';
  return new THREE.Mesh(merged(`elephant|${cloth}|${howdah}`, 2.45, () => [
    part(new THREE.SphereGeometry(0.13, 14, 10).scale(1.25, 0.95, 0.85), G, 0, 0.27, 0),
    part(new THREE.SphereGeometry(0.075, 12, 10), G, 0.17, 0.32, 0),
    part(new THREE.CapsuleGeometry(0.02, 0.15, 4, 8).rotateZ(0.25), G, 0.23, 0.19, 0),
    part(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 12).rotateX(Math.PI / 2).scale(0.8, 1, 1), '#b48a92', 0.14, 0.33, 0.07),
    part(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 12).rotateX(Math.PI / 2).scale(0.8, 1, 1), '#b48a92', 0.14, 0.33, -0.07),
    part(new THREE.SphereGeometry(0.02, 8, 6), '#f4a3b8', 0.235, 0.33, 0),                         // painted forehead
    part(new THREE.ConeGeometry(0.012, 0.06, 6).rotateZ(-1.8), '#f6f1e6', 0.23, 0.26, 0.03),
    part(new THREE.ConeGeometry(0.012, 0.06, 6).rotateZ(-1.8), '#f6f1e6', 0.23, 0.26, -0.03),
    ...[[0.09, 0.06], [0.09, -0.06], [-0.09, 0.06], [-0.09, -0.06]].map(([x, z]) => part(new THREE.CylinderGeometry(0.035, 0.04, 0.17, 10), G, x, 0.085, z)),
    part(new THREE.BoxGeometry(0.2, 0.012, 0.25), cloth, 0, 0.36, 0),
    part(new THREE.BoxGeometry(0.2, 0.08, 0.008), cloth, 0, 0.32, 0.125),
    part(new THREE.BoxGeometry(0.21, 0.015, 0.01), howdah, 0, 0.285, 0.128),
    part(rbox(0.13, 0.06, 0.13, 0.01), howdah, -0.01, 0.4, 0),
    part(new THREE.ConeGeometry(0.08, 0.05, 4).rotateY(Math.PI / 4), cloth, -0.01, 0.47, 0),
    part(new THREE.CapsuleGeometry(0.008, 0.06, 3, 6).rotateZ(-0.6), G, -0.17, 0.25, 0),
  ]), mat);
}

// Scooter or motorbike with a rider in a helmet; optionally a delivery box
// on the back (Bengaluru's streets are full of them). Facing +X.
export function makeScooter(mat, { color = '#d9534f', shirt = '#2f6fb3', helmet = '#f6f1e6', box = null, bike = false } = {}) {
  return new THREE.Mesh(merged(`scooter|${color}|${shirt}|${helmet}|${box}|${bike}`, VEH, () => {
    const parts = [
      part(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 12).rotateX(Math.PI / 2), TYRE, 0.1, 0.035, 0),
      part(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 12).rotateX(Math.PI / 2), TYRE, -0.1, 0.035, 0),
      bike ? part(rbox(0.14, 0.05, 0.05, 0.02), color, 0.0, 0.09, 0) : part(rbox(0.16, 0.035, 0.06, 0.015), color, -0.02, 0.065, 0),
      part(rbox(0.06, 0.08, 0.06, 0.02), color, 0.09, 0.1, 0),                                          // front shield / tank
      part(new THREE.BoxGeometry(0.012, 0.012, 0.09), '#2b2527', 0.11, 0.16, 0),                        // handlebar
      lampPart(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 10).rotateZ(Math.PI / 2), '#f4dc94', 0.125, 0.12, 0),
      part(rbox(0.1, 0.025, 0.055, 0.01), '#2b2527', -0.04, 0.105, 0),                                  // seat
      // rider
      part(new THREE.CapsuleGeometry(0.015, 0.06, 3, 6).rotateZ(1.2), '#3a3340', 0.0, 0.11, 0.022),
      part(new THREE.CapsuleGeometry(0.015, 0.06, 3, 6).rotateZ(1.2), '#3a3340', 0.0, 0.11, -0.022),
      part(rbox(0.05, 0.08, 0.06, 0.018).rotateZ(-0.25), shirt, -0.03, 0.17, 0),
      part(new THREE.CapsuleGeometry(0.011, 0.06, 3, 6).rotateZ(-1.1), shirt, 0.04, 0.17, 0.025),
      part(new THREE.CapsuleGeometry(0.011, 0.06, 3, 6).rotateZ(-1.1), shirt, 0.04, 0.17, -0.025),
      part(new THREE.SphereGeometry(0.026, 10, 8), helmet, -0.015, 0.235, 0),
      part(new THREE.BoxGeometry(0.01, 0.014, 0.036), '#2b2527', 0.008, 0.235, 0),                      // visor
    ];
    if (box) parts.push(part(rbox(0.07, 0.07, 0.07, 0.01), box, -0.1, 0.15, 0));
    return parts;
  }), mat);
}

// Royal Bengal tiger: orange with black stripes, padding about (kind 'dog').
export function makeTiger(mat) {
  const O = '#e2873a', K2 = '#2b2527';
  return new THREE.Mesh(merged('tiger', 1.7, () => [
    part(new THREE.CapsuleGeometry(0.045, 0.14, 4, 10).rotateZ(Math.PI / 2), O, 0, 0.12, 0),
    ...[-0.06, -0.02, 0.02, 0.06].map(x => part(new THREE.BoxGeometry(0.014, 0.095, 0.095), K2, x, 0.125, 0)),
    part(new THREE.SphereGeometry(0.042, 10, 8), O, 0.12, 0.15, 0),
    part(new THREE.SphereGeometry(0.02, 8, 6), '#f6f1e6', 0.155, 0.135, 0),
    part(new THREE.ConeGeometry(0.014, 0.025, 5), O, 0.11, 0.195, 0.025), part(new THREE.ConeGeometry(0.014, 0.025, 5), O, 0.11, 0.195, -0.025),
    ...[[0.06, 0.03], [0.06, -0.03], [-0.06, 0.03], [-0.06, -0.03]].map(([x, z]) => part(new THREE.CapsuleGeometry(0.014, 0.06, 3, 6), O, x, 0.045, z)),
    part(new THREE.CapsuleGeometry(0.009, 0.11, 3, 6).rotateZ(-1.0), O, -0.14, 0.15, 0),
  ]), mat);
}

// A street cow: white, humped, with horns. Wanders very slowly or stands.
export function makeCow(mat, color = '#f1ece2') {
  return new THREE.Mesh(merged(`cow|${color}`, 1.7, () => [
    part(new THREE.CapsuleGeometry(0.055, 0.13, 4, 10).rotateZ(Math.PI / 2), color, 0, 0.16, 0),
    part(new THREE.SphereGeometry(0.035, 8, 6), color, 0.06, 0.22, 0),                                // hump
    part(rbox(0.08, 0.05, 0.05, 0.015).rotateZ(-0.4), color, 0.15, 0.2, 0),
    part(new THREE.ConeGeometry(0.008, 0.045, 5).rotateZ(-0.4), '#3a3340', 0.15, 0.245, 0.02),
    part(new THREE.ConeGeometry(0.008, 0.045, 5).rotateZ(-0.4), '#3a3340', 0.15, 0.245, -0.02),
    part(new THREE.SphereGeometry(0.012, 6, 5), '#e88fb4', 0.19, 0.19, 0),
    ...[[0.07, 0.03], [0.07, -0.03], [-0.07, 0.03], [-0.07, -0.03]].map(([x, z]) => part(new THREE.CapsuleGeometry(0.013, 0.09, 3, 6), color, x, 0.06, z)),
    part(new THREE.CapsuleGeometry(0.007, 0.08, 3, 6).rotateZ(-0.3), color, -0.12, 0.15, 0),
  ]), mat);
}

// Racehorse with a jockey in coloured silks, facing +X. Move it with kind
// 'dog' for a galloping bob.
export function makeHorse(mat, { coat = '#8a5a3a', silk = '#d9534f', cap = '#f6f1e6' } = {}) {
  return new THREE.Mesh(merged(`horse|${coat}|${silk}`, 1.7, () => [
    part(new THREE.CapsuleGeometry(0.06, 0.16, 4, 10).rotateZ(Math.PI / 2), coat, 0, 0.19, 0),
    part(new THREE.CapsuleGeometry(0.03, 0.09, 4, 8).rotateZ(-0.7), coat, 0.13, 0.26, 0),
    part(rbox(0.1, 0.045, 0.05, 0.015).rotateZ(-0.35), coat, 0.19, 0.3, 0),
    part(new THREE.BoxGeometry(0.06, 0.02, 0.012), '#2b2527', 0.12, 0.29, 0),                 // mane
    ...[[0.09, 0.035], [0.09, -0.035], [-0.09, 0.035], [-0.09, -0.035]].map(([x, z]) => part(new THREE.CapsuleGeometry(0.014, 0.12, 3, 6), coat, x, 0.08, z)),
    part(new THREE.CapsuleGeometry(0.013, 0.07, 3, 6).rotateZ(-0.9), '#2b2527', -0.15, 0.2, 0),
    part(new THREE.BoxGeometry(0.1, 0.012, 0.13), '#f6f1e6', -0.01, 0.25, 0),                 // saddle cloth
    part(rbox(0.07, 0.08, 0.07, 0.02).rotateZ(-0.5), silk, 0.0, 0.3, 0),                     // jockey
    part(new THREE.SphereGeometry(0.03, 10, 8), cap, 0.03, 0.36, 0),
  ]), mat);
}

export function makeDog(mat, color = '#b07d55') {
  return new THREE.Mesh(merged(`dog|${color}`, 1.3, () => [
    part(new THREE.CapsuleGeometry(0.035, 0.08, 4, 8).rotateZ(Math.PI / 2), color, 0, 0.085, 0),
    part(new THREE.SphereGeometry(0.038, 10, 8), color, 0.075, 0.125, 0),
    part(new THREE.SphereGeometry(0.018, 8, 6), '#2b2527', 0.11, 0.12, 0),
    ...[[0.05, 0.03], [0.05, -0.03], [-0.05, 0.03], [-0.05, -0.03]].map(([x, z]) => part(new THREE.CapsuleGeometry(0.012, 0.05, 3, 6), color, x, 0.04, z)),
    part(new THREE.CapsuleGeometry(0.01, 0.05, 3, 6).rotateZ(-0.8), color, -0.08, 0.12, 0),
  ]), mat);
}

export class PathMover {
  // path: plan [x, y] points. mode: 'pingpong' | 'loop' | 'wrap' (restart,
  // shrinking in/out at the ends) | 'idle' (stay put and hold a pose:
  // stand | sit | read | fan | cheer | crouch | wave | fish | drink | stretch).
  constructor({ path, speed = 1, mode = 'pingpong', offset = 0, obj, z = 0, kind = 'person', pose = 'stand', excite = null }) {
    this.obj = obj; this.z = z; this.kind = kind; this.mode = mode; this.speed = speed; this.pose = pose; this.excite = excite;
    obj.userData.mover = true;
    const pts = mode === 'loop' ? [...path, path[0]] : path;
    this.pts = pts; this.lens = []; this.total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      this.lens.push(l); this.total += l;
    }
    this.presence = ((offset * 7.31) % 1 + 1) % 1;
    this.s = offset * this.total; this.dir = 1; this.phase = offset * 37.1; this.walk = this.phase; this.yaw = null;
    this.update(0, 0);
  }

  update(dt, t) {
    const pace = this.kind === 'person' || this.kind === 'dog' ? view.pace : 1;
    if (this.mode !== 'idle') this.s += this.speed * pace * dt * this.dir;
    if (this.mode === 'pingpong') {
      if (this.s > this.total) { this.s = 2 * this.total - this.s; this.dir = -1; }
      if (this.s < 0) { this.s = -this.s; this.dir = 1; }
    } else if (this.total > 0) this.s = ((this.s % this.total) + this.total) % this.total;
    let s = this.s, i = 0;
    while (i < this.lens.length - 1 && s > this.lens[i]) { s -= this.lens[i]; i++; }
    const a = this.pts[i], b = this.pts[i + 1] ?? a, L = this.lens[i] || 1, f = Math.min(1, s / L);
    this.x = a[0] + (b[0] - a[0]) * f; this.y = a[1] + (b[1] - a[1]) * f;
    // Paths may carry a height per point ([x, y, z]): ramps and bridges.
    const zNow = a[2] !== undefined ? a[2] + ((b[2] ?? a[2]) - a[2]) * f : this.z;
    const hx = ((b[0] - a[0]) / L) * this.dir, hy = ((b[1] - a[1]) / L) * this.dir;

    const o = this.obj;
    let y = zNow * K;
    if (this.kind === 'person') y += this.mode === 'idle' ? this.hold(o.userData.limbs, t) : this.stride(o.userData.limbs, dt);
    else if (this.kind === 'boat') { y += Math.sin(t * 1.6 + this.phase) * 0.02; o.rotation.x = Math.sin(t * 1.3 + this.phase) * 0.05; }
    else if (this.kind === 'dog') { y += Math.abs(Math.sin(t * 14 + this.phase)) * 0.015; if (this.owner) o.scale.setScalar(Math.max(0.001, this.owner.out ?? 1)); }
    o.position.set(this.x * K, y, this.y * K);
    if (hx || hy) {
      const target = Math.atan2(-hy, hx);
      if (this.yaw === null || dt === 0) this.yaw = target;
      else { const d = Math.atan2(Math.sin(target - this.yaw), Math.cos(target - this.yaw)); this.yaw += d * Math.min(1, dt * 8); }
      o.rotation.y = this.yaw;
    }
    if (this.mode === 'wrap') {
      const out = Math.max(0, Math.min(1, (view.density - this.presence * 0.9) * 8 + 0.5)); // fewer cars at night
      o.scale.setScalar(Math.max(0.001, Math.min(1, this.s / 0.6, (this.total - this.s) / 0.6) * out));
    }
  }

  // Walking / jogging gait. Returns vertical bob.
  stride(lb, dt) {
    const run = this.speed > 0.6;
    this.walk += dt * view.pace * (run ? 15 : 11) * Math.min(1.4, this.speed / 0.35 + 0.3);
    const sw = Math.sin(this.walk) * (run ? 0.85 : 0.55);
    lb.legL.rotation.z = sw; lb.legR.rotation.z = -sw;
    lb.armL.rotation.z = -sw * (run ? 1.1 : 0.8); lb.armR.rotation.z = sw * (run ? 1.1 : 0.8);
    lb.armL.rotation.x = lb.armR.rotation.x = 0;
    return Math.abs(Math.cos(this.walk)) * (run ? 0.03 : 0.012);
  }

  // Standing / sitting poses. Returns vertical offset.
  hold(lb, t) {
    const w = Math.sin(t * 2.2 + this.phase), ph = this.phase;
    let legs = 0, aL = 0.12 * w, aR = -0.12 * w, y = 0;
    switch (this.pose) {
      case 'sit': legs = 1.45; aL = 0.5 + 0.06 * w; aR = 0.5 - 0.06 * w; break;
      case 'read': legs = 1.45; aL = aR = 1.05 + 0.02 * w; break;
      case 'fan': {
        legs = 1.45;
        const ex = this.excite ? this.excite.v : 0;
        const up = (0.2 + 0.8 * ex) * Math.max(0, Math.sin(t * (1.3 + 4 * ex) + ph * 0.31));
        aL = 0.45 + 2.4 * up; aR = 0.45 + 2.4 * up * (0.7 + 0.3 * Math.sin(ph));
        y = ex * Math.max(0, Math.sin(t * 9 + ph)) * 0.02;
        break;
      }
      case 'cheer': { const k = Math.sin(t * 7 + ph); aL = 2.7 + 0.3 * k; aR = 2.7 - 0.3 * k; y = Math.max(0, k) * 0.03; break; }
      case 'crouch': lb.legL.rotation.z = 0.35; lb.legR.rotation.z = -0.2; lb.armL.rotation.z = lb.armR.rotation.z = 0.75; return -0.03;
      case 'wave': aR = 2.7 + 0.35 * Math.sin(t * 8 + ph); aL = 0.1; break;
      case 'strum': aL = 1.25 + 0.04 * w; aR = 0.85 + 0.22 * Math.sin(t * 9 + ph); break;   // a busker with a guitar
      case 'fish': aL = aR = 1.15 + 0.03 * Math.sin(t * 1.5 + ph); break;
      case 'drink': aL = 0.15; aR = 0.5 + 1.75 * Math.pow(Math.max(0, Math.sin(t * 0.6 + ph)), 3); break;   // sipping chai
      case 'stretch': {                                                                                   // yoga flow
        const k = Math.sin(t * 0.7 + ph * 0.2);
        lb.legL.rotation.z = 0.45 * Math.max(0, k); lb.legR.rotation.z = -0.3 * Math.max(0, k);
        lb.armL.rotation.z = lb.armR.rotation.z = 1.6 + 1.4 * k;
        return 0;
      }
      default: aR += 1.0 * Math.pow(Math.max(0, Math.sin(t * 0.8 + ph * 1.7)), 6); // chatting, the odd gesture
    }
    lb.legL.rotation.z = lb.legR.rotation.z = legs;
    lb.armL.rotation.z = aL; lb.armR.rotation.z = aR;
    return y;
  }
}

// Cargo ship: long hull, stacked containers, white bridge at the stern.
export function makeShip(mat, { hull = '#3a3340' } = {}) {
  return new THREE.Mesh(merged(`ship|${hull}`, 2.4, () => {
    const parts = [
      part(rbox(1.6, 0.14, 0.34, 0.05), hull, 0, 0.07, 0),
      part(new THREE.ConeGeometry(0.17, 0.3, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4).scale(1, 0.45, 1), hull, 0.94, 0.08, 0),
      part(new THREE.BoxGeometry(1.62, 0.03, 0.345), '#c8372d', 0, 0.02, 0),
      part(rbox(0.22, 0.24, 0.3, 0.02), '#f2efe6', -0.65, 0.26, 0),
      glassPart(new THREE.BoxGeometry(0.225, 0.04, 0.305), -0.65, 0.34, 0),
      part(new THREE.CylinderGeometry(0.035, 0.04, 0.14, 8), '#c8372d', -0.7, 0.45, 0),
    ];
    const cols = ['#d9534f', '#2f6fb3', '#e8c33a', '#5e9a4a', '#f28c28', '#7b5ea7'];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < (i % 2 ? 2 : 1); k++) parts.push(part(new THREE.BoxGeometry(0.16, 0.07, 0.13), cols[(i * 3 + j + k) % cols.length], -0.4 + i * 0.19, 0.18 + k * 0.075, j ? 0.075 : -0.075));
    return parts;
  }), mat);
}
