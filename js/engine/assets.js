// Asset catalogue. Every reusable thing a city is built from is registered
// here once, by name, with tags and a default footprint, and placed with
// place(tile, name, x, y, opts). City modules ask for assets by name instead
// of calling builders directly, and ?gallery shows the whole catalogue.
//
//   place(tile, 'building.townhouse', 2, 3, { w: 1.8, d: 1.5, h: 2 })
//
// Sizes are plan units. Buildings are drawn with DETAIL-scaled facades
// (bigger, fewer windows) inside the footprint you ask for.

import * as P from './props.js';
import { DETAIL } from './world.js';
import { PASTELS, ROOFS, AWNINGS, SIGNS } from './palette-sets.js';

const REG = new Map();
const pick = (r, a) => a[Math.floor(r() * a.length)];

export function defineAsset(name, def) { REG.set(name, { name, tags: [], size: [1, 1], ...def }); }
export function getAsset(name) { return REG.get(name); }
export function listAssets(tag) { return [...REG.values()].filter(a => !tag || a.tags.includes(tag)); }

export function place(tile, name, x, y, o = {}) {
  const a = REG.get(name);
  if (!a) throw new Error(`Unknown asset "${name}"`);
  const [w, d] = [o.w ?? a.size[0], o.d ?? a.size[1]];
  a.build(tile, x, y, { ...o, w, d, z: o.z ?? tile.h, r: tile.ctx.r });
  return { x, y, w, d };
}

// Buildings get their facade detail scaled up about the plot corner.
function detailed(fn) {
  return (t, x, y, o) => t.B.scaled(x, y, o.z, DETAIL, () => fn(t.B, o.r, { ...o, x, y, w: o.w / DETAIL, d: o.d / DETAIL, h: o.h / DETAIL }));
}

// ---- buildings --------------------------------------------------------------------------
defineAsset('building.townhouse', {
  tags: ['building', 'residential'], size: [1.8, 1.5], heights: [1.6, 2.1],
  build: detailed((B, r, o) => P.townhouse(B, { ...o, wall: o.wall ?? pick(r, PASTELS), roof: o.roof ?? pick(r, ROOFS), shutters: r() < 0.45 ? pick(r, ['#5f9c95', '#3f7fae', '#d9534f']) : undefined, hood: pick(r, ['tri', 'arch', 'flat']) })),
});
defineAsset('building.shop', {
  tags: ['building', 'commercial'], size: [2.2, 1.3], heights: [1.55, 2.15],
  build: detailed((B, r, o) => P.shop(B, r, { ...o, wall: o.wall ?? pick(r, PASTELS), awning: o.awning ?? pick(r, AWNINGS), sign: o.sign ?? pick(r, SIGNS), tank: o.tank ?? r() < 0.3 })),
});
defineAsset('building.apartment', {
  tags: ['building', 'residential'], size: [2.6, 1.7], heights: [2.4, 3.1],
  build: detailed((B, r, o) => P.apartment(B, r, { ...o, wall: o.wall ?? pick(r, PASTELS) })),
});
defineAsset('building.office', {
  tags: ['building', 'commercial'], size: [2.4, 1.8], heights: [3.3, 4.8],
  build: detailed((B, r, o) => P.office(B, { ...o, wall: o.wall ?? pick(r, ['#eef0f2', '#f3ece0', '#dfe6ea', '#f1e6d2']), glass: o.glass ?? pick(r, ['#6f9ccf', '#8fb3d9', '#5f8fc9']) }, r)),
});
defineAsset('building.villa', {
  tags: ['building', 'residential'], size: [2.4, 2.0], heights: [1.5, 1.8],
  build: detailed((B, r, o) => P.villa(B, r, { ...o, wall: o.wall ?? pick(r, ['#f4ede0', '#f2d3a8', '#eba9b6', '#a9d4b3']), roof: o.roof ?? pick(r, ['#c86a4c', '#a8533f', '#5f9c95']) })),
});
for (const name of ['building.townhouse', 'building.shop', 'building.apartment', 'building.office', 'building.villa']) {
  const a = REG.get(name), base = a.build;
  a.build = (t, x, y, o) => base(t, x, y, { ...o, h: o.h ?? a.heights[0] + o.r() * (a.heights[1] - a.heights[0]) });
}

// ---- landmarks ------------------------------------------------------------------------
defineAsset('landmark.clockTower', { tags: ['landmark'], size: [1.05, 1.05], build: (t, x, y, o) => P.clockTower(t.B, { x, y, z: o.z, s: o.w, h: o.h ?? 3.1 }) });
defineAsset('landmark.lighthouse', { tags: ['landmark'], size: [0.9, 0.9], build: (t, x, y, o) => P.lighthouse(t.B, x + o.w / 2, y + o.d / 2, o.z) });
defineAsset('landmark.pavilion', { tags: ['landmark', 'park'], size: [1.4, 1.4], build: (t, x, y, o) => P.pavilion(t.B, x + o.w / 2, y + o.d / 2, o.z, o.w * 0.42, o.roof ?? '#d9534f') });
defineAsset('landmark.radioMast', { tags: ['landmark'], size: [0.8, 0.8], build: (t, x, y, o) => P.latticeTower(t.B, x + o.w / 2, y + o.d / 2, o.z, o.h ?? 3.4) });
defineAsset('landmark.rotunda', {
  tags: ['landmark', 'park'], size: [2, 2],
  build: (t, x, y, o) => {
    const B = t.B, cx = x + o.w / 2, cy = y + o.d / 2, R = o.w * 0.38;
    B.cyl(cx, cy, o.z, R + 0.2, 0.1, '#e3d8c4', 24);
    P.colonnade(B, cx, cy, o.z + 0.1, R, 0, Math.PI * 2, 10, 0.8, '#efe6d4');
    B.cyl(cx, cy, o.z + 1.05, R + 0.07, 0.12, '#efe6d4', 24);
    B.dome(cx, cy, o.z + 1.17, R, R * 0.82, '#d9654a');
    B.sphere(cx, cy, o.z + 1.2 + R * 0.82, 0.06, '#e2b64a');
  },
});

// ---- small buildings -------------------------------------------------------------------
defineAsset('kiosk.shed', { tags: ['kiosk'], size: [0.85, 0.7], build: (t, x, y, o) => P.shed(t.B, { x, y, z: o.z, w: o.w, d: o.d, roof: o.roof ?? pick(o.r, ['#d9534f', '#5f9c95', '#3f7fae']), wall: o.wall ?? pick(o.r, ['#f4ede0', '#ebc85c', '#a9d4b3']) }) });

// ---- street furniture ------------------------------------------------------------------
const at = fn => (t, x, y, o) => fn(t.B, x, y, o.z, o);
defineAsset('street.lamp', { tags: ['street'], size: [0.1, 0.1], build: at((B, x, y, z) => P.lamp(B, x, y, z)) });
defineAsset('street.bench', { tags: ['street'], size: [0.45, 0.15], build: at((B, x, y, z, o) => P.bench(B, x, y, z, o.axis ?? 'x')) });
defineAsset('street.stall', { tags: ['street', 'market'], size: [0.62, 0.42], build: at((B, x, y, z, o) => P.stall(B, x, y, z, o.color ?? pick(o.r, AWNINGS))) });
defineAsset('street.cart', { tags: ['street', 'market'], size: [0.42, 0.24], build: at((B, x, y, z, o) => P.cart(B, x, y, z, o.color ?? '#e8c33a')) });
defineAsset('street.cafeTable', { tags: ['street'], size: [0.3, 0.3], build: at((B, x, y, z, o) => P.umbrellaTable(B, x, y, z, o.color ?? pick(o.r, AWNINGS))) });
defineAsset('street.statue', { tags: ['street'], size: [0.32, 0.32], build: at((B, x, y, z) => P.statue(B, x, y, z)) });
defineAsset('street.planter', { tags: ['street'], size: [0.3, 0.3], build: at((B, x, y, z) => P.planter(B, x, y, z, 1.4)) });
defineAsset('street.flagpole', { tags: ['street'], size: [0.1, 0.1], build: at((B, x, y, z, o) => P.flagpole(B, x, y, z, o.color ?? '#d9534f')) });
defineAsset('street.waterTank', { tags: ['street'], size: [0.4, 0.4], build: at((B, x, y, z) => P.waterTank(B, x, y, z)) });
defineAsset('street.fountain', {
  tags: ['street'], size: [1.2, 1.2],
  build: (t, x, y, o) => {
    const B = t.B, cx = x + o.w / 2, cy = y + o.d / 2, R = o.w / 2;
    B.cyl(cx, cy, o.z, R, 0.15, '#e3d8c4', 22);
    t.W.flat(Array.from({ length: 24 }, (_, i) => [cx + Math.cos(i / 24 * 6.283) * R * 0.86, cy + Math.sin(i / 24 * 6.283) * R * 0.86]), o.z + 0.155, '#000');
    B.cyl(cx, cy, o.z, 0.07, 0.45, '#efe6d4', 10); B.cyl(cx, cy, o.z + 0.4, 0.2, 0.05, '#efe6d4', 14); B.sphere(cx, cy, o.z + 0.52, 0.08, '#efe6d4', 12);
  },
});

// ---- nature ---------------------------------------------------------------------------
defineAsset('nature.tree', { tags: ['nature'], size: [0.6, 0.6], build: at((B, x, y, z, o) => P.tree(B, x, y, z, o.s ?? 1.1)) });
defineAsset('nature.cypress', { tags: ['nature'], size: [0.3, 0.3], build: at((B, x, y, z, o) => P.cypress(B, x, y, z, o.s ?? 1.2)) });
defineAsset('nature.palm', { tags: ['nature'], size: [0.5, 0.5], build: at((B, x, y, z, o) => P.palm(B, x, y, z, o.s ?? 1)) });
defineAsset('nature.bush', { tags: ['nature'], size: [0.35, 0.3], build: at((B, x, y, z, o) => P.bush(B, x, y, z, o.s ?? 1.3)) });
defineAsset('nature.flowerBed', { tags: ['nature'], size: [0.9, 0.45], build: (t, x, y, o) => P.flowerBed(t.B, o.r, x, y, o.z, o.w, o.d) });

// ---- play ---------------------------------------------------------------------------
defineAsset('play.court', { tags: ['play'], size: [1.5, 2.3], build: (t, x, y, o) => P.court(t.B, x, y, o.z, o.w, o.d) });
defineAsset('play.swings', { tags: ['play'], size: [0.75, 0.35], build: at((B, x, y, z) => P.swings(B, x, y, z)) });
defineAsset('play.slide', { tags: ['play'], size: [0.9, 0.3], build: at((B, x, y, z) => P.slide(B, x, y, z)) });
