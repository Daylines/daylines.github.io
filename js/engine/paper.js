// Procedural paper. Two tileable textures, generated once at startup:
//  - paper: the warm sheet under everything (grain, fibres, soft blotches)
//  - tooth: an alpha mask punched out of the drawing so strokes skip over
//    the paper's grain the way real colour pencil does.

import { mulberry32 } from './rng.js';
import { rgbOf } from './color.js';

// Tileable value noise on a `cells` x `cells` grid.
function valueNoise(size, cells, r) {
  const g = new Float32Array(cells * cells).map(() => r());
  const out = new Float32Array(size * size), cs = size / cells;
  for (let y = 0; y < size; y++) {
    const gy = y / cs, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy);
    for (let x = 0; x < size; x++) {
      const gx = x / cs, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx);
      const a = g[(y0 % cells) * cells + (x0 % cells)], b = g[(y0 % cells) * cells + ((x0 + 1) % cells)];
      const c = g[((y0 + 1) % cells) * cells + (x0 % cells)], d = g[((y0 + 1) % cells) * cells + ((x0 + 1) % cells)];
      out[y * size + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    }
  }
  return out;
}

export function makePaper(baseColor, size = 512) {
  const r = mulberry32(7);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size), d = img.data;
  const [br, bg, bb] = rgbOf(baseColor);
  const blot = valueNoise(size, 4, r), mid = valueNoise(size, 32, r), fine = valueNoise(size, 128, r);
  for (let i = 0; i < size * size; i++) {
    const n = (blot[i] - 0.5) * 10 + (mid[i] - 0.5) * 7 + (fine[i] - 0.5) * 6 + (r() - 0.5) * 9;
    d[i * 4] = br + n; d[i * 4 + 1] = bg + n * 0.95; d[i * 4 + 2] = bb + n * 0.85; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // Fibres: faint short curls, drawn wrapped so the tile stays seamless.
  g.lineCap = 'round';
  for (let i = 0; i < 140; i++) {
    const x = r() * size, y = r() * size, a = r() * 6.28, l = 4 + r() * 14;
    g.strokeStyle = r() < 0.5 ? 'rgba(120,90,60,0.07)' : 'rgba(255,255,250,0.22)';
    g.lineWidth = 0.6 + r() * 0.6;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      g.beginPath();
      g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + Math.cos(a + 0.6) * l * 0.6, y + oy + Math.sin(a + 0.6) * l * 0.6, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
      g.stroke();
    }
  }
  return c;
}

export function makeTooth(size = 256) {
  const r = mulberry32(11);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size), d = img.data;
  const mid = valueNoise(size, 64, r), coarse = valueNoise(size, 16, r);
  for (let i = 0; i < size * size; i++) {
    const v = mid[i] * 0.55 + coarse[i] * 0.2 + r() * 0.25;
    d[i * 4 + 3] = Math.max(0, Math.min(1, (v - 0.52) * 2.4)) * 150;
  }
  g.putImageData(img, 0, 0);
  return c;
}
