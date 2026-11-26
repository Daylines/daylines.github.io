// Small colour helpers. Colours are '#rrggbb' strings or [r, g, b] arrays.

const cache = new Map();
export function rgbOf(c) {
  if (typeof c !== 'string') return c;
  let v = cache.get(c);
  if (!v) { const n = parseInt(c.slice(1), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; cache.set(c, v); }
  return v;
}

export function css(c, a = 1) {
  if (typeof c === 'string' && a === 1) return c;
  const [r, g, b] = rgbOf(c);
  return a === 1 ? `rgb(${r | 0},${g | 0},${b | 0})` : `rgba(${r | 0},${g | 0},${b | 0},${a})`;
}

export function mix(a, b, t) {
  const A = rgbOf(a), B = rgbOf(b);
  return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
}

// Lighten toward warm paper, darken toward warm plum-brown (never grey/black).
const LIGHT = [252, 246, 232], DARK = [52, 36, 44];
export const shade = (c, t) => (t >= 0 ? mix(c, LIGHT, t) : mix(c, DARK, -t));
