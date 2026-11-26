// Hand-drawn ambient motion: flags that flutter and steam that curls up from
// chai kettles and food carts. Both move in steps, eight drawings a second
// (animating "on threes"), so they read as frames of a flip book rather than
// smooth tweens, in keeping with the boiling ink lines.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { prep, colorize } from './build.js';
import { K, view } from './world.js';

export const STEP_FPS = 8;
const WIND = Math.PI / 4;   // every flag in the city streams the same way, broadside to the camera

// Builds the animated pieces a tile's builder recorded, and registers their updates.
export function sketchBits(tile) {
  const out = [], toon = tile.ctx.toon;
  for (const F of tile.B.flags) out.push(flag(tile, toon, F));
  for (const P of tile.B.puffs) out.push(...puffs(tile, toon, P));
  return out;
}

function flag(tile, toon, F) {
  const n = F.colors.length, parts = [];
  F.colors.forEach((c, i) => parts.push(colorize(prep(new THREE.BoxGeometry(F.w, F.fh / n, 0.01, 8, 1, 1).translate(F.w / 2, -F.fh * (i + 0.5) / n, 0)), c)));
  if (F.chakra) parts.push(colorize(prep(new THREE.BoxGeometry(F.fh * 0.22, F.fh * 0.22, 0.016).translate(F.w / 2, -F.fh / 2, 0)), '#2a3a8a'));
  const g = mergeGeometries(parts).scale(K, K, K);
  const pos = g.attributes.position, base = Float32Array.from(pos.array);
  const m = new THREE.Mesh(g, toon);
  const seed = (F.x * 7.3 + F.y * 3.1) % 6.283;
  m.position.set(F.x * K, (F.z + F.h + 0.03) * K, F.y * K);
  m.rotation.y = WIND + Math.sin(seed) * 0.25;
  let last = -1;
  tile.onUpdate((dt, t) => {
    const step = Math.floor(t * STEP_FPS);
    if (step === last) return;
    last = step;
    const T = step / STEP_FPS, gust = 1 + view.rain * 0.8 + 0.3 * Math.sin(T * 0.7 + seed);
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1], bz = base[i * 3 + 2], u = Math.max(0, bx / (F.w * K));
      let y = by;
      if (F.tri) y = -F.fh * K * 0.5 + (by + F.fh * K * 0.5) * (1 - u * 0.92);   // taper to a point
      pos.array[i * 3] = bx * (1 - 0.06 * u * Math.abs(Math.sin(T * 3 + seed)));
      pos.array[i * 3 + 1] = y - u * u * 0.03 * K / gust;
      pos.array[i * 3 + 2] = bz + Math.sin(u * 8.5 - T * 7 + seed) * 0.045 * K * u * gust;
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  });
  return m;
}

function puffs(tile, toon, P) {
  const g = colorize(prep(new THREE.IcosahedronGeometry(1, 1)), P.color).scale(K, K, K), out = [];
  const seed = (P.x * 5.1 + P.y * 9.7) % 1;
  for (let k = 0; k < P.n; k++) {
    const m = new THREE.Mesh(g, toon);
    m.layers.set(3);   // inked, but no shadow
    let last = -1;
    tile.onUpdate((dt, t) => {
      const step = Math.floor(t * STEP_FPS);
      if (step === last) return;
      last = step;
      const u = ((step / STEP_FPS) * P.speed + k / P.n + seed) % 1;
      const s = P.size * (0.55 + u * 1.2) * (u > 0.7 ? (1 - u) / 0.3 : 1) * (1 + view.rain * -0.3);
      m.visible = s > P.size * 0.12;
      m.scale.setScalar(Math.max(0.001, s));
      m.position.set((P.x + Math.sin(u * 5 + k * 2.1) * 0.05 + u * 0.06) * K, (P.z + u * P.rise) * K, (P.y + Math.cos(u * 4 + k) * 0.03) * K);
    });
    out.push(m);
  }
  return out;
}
