// Asset gallery (?gallery): every registered asset on its own little plinth,
// named on hover, so the catalogue can be reviewed and designed from.

import { toonMaterial, waterMaterial } from '../engine/toon.js';
import { listAssets, place } from '../engine/assets.js';
import '../cities/mumbai/assets.js';   // registers the Mumbai catalogue
import '../cities/jaipur/assets.js';   // and the Jaipur one
import '../cities/kolkata/assets.js';  // and Kolkata's
import '../cities/bengaluru/assets.js'; // and Bengaluru's
import { mulberry32 } from '../engine/rng.js';
import { Tile, Assembly } from '../engine/tiles.js';
import { KIND } from '../engine/build.js';

const CELL = 7.2, COLS = 7, H = 0.3;

export function buildGallery() {
  const r = mulberry32(7);
  const ctx = { toon: toonMaterial(), water: waterMaterial(), r };
  const tiles = [], labels = [];
  listAssets().forEach((a, i) => {
    const cx = (i % COLS) * CELL, cy = Math.floor(i / COLS) * CELL;
    const [w, d] = a.size, P = Math.max(3.4, Math.max(w, d) + 0.8);
    const t = new Tile(ctx, { x: cx, y: cy, w: P, d: P, h: H, drop: 6 });
    t.B.slab(cx, cy, P, P, H, '#efe9dd', '#d9d2c4', 0, KIND.paving);
    place(t, a.name, cx + P / 2 - w / 2, cy + P / 2 - d / 2, {});
    tiles.push(t);
    labels.push({ text: a.name, at: [cx + P, cy + P, H], cell: [cx, cy, P], h: Math.max(1.5, a.size[0] * 0.6 + 1) });
  });
  const objects = tiles.map(t => t.finish());
  const assembly = new Assembly(tiles, { stagger: 0.05 });
  return {
    objects, labels,
    update(dt, time) { assembly.update(time); for (const t of tiles) t.update(dt, time); },
    replay() { assembly.replay(); },
  };
}
