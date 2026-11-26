// Painted signboards with real words: Devanagari, Bengali, Kannada or Latin.
// A builder records signs (B.text); when a tile is finished each becomes a
// small plane with its lettering painted onto a canvas. Signs follow the
// time-of-day tint, and shop signs can glow once the lights come on.

import * as THREE from 'three';
import { K } from './world.js';
import { lightUniforms } from './toon.js';

const FONTS = {
  deva: '"Noto Sans Devanagari", "Kohinoor Devanagari", "Devanagari Sangam MN", "Nirmala UI", "Mangal", sans-serif',
  beng: '"Noto Sans Bengali", "Kohinoor Bangla", "Bangla Sangam MN", "Nirmala UI", "Vrinda", sans-serif',
  knda: '"Noto Sans Kannada", "Kannada Sangam MN", "Nirmala UI", "Tunga", sans-serif',
  latn: '"Caveat", "Bradley Hand", sans-serif',
};
// Which script a string is written in (by its first Indic character).
export function scriptOf(text) {
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if (c >= 0x0900 && c <= 0x097f) return 'deva';
    if (c >= 0x0980 && c <= 0x09ff) return 'beng';
    if (c >= 0x0c80 && c <= 0x0cff) return 'knda';
  }
  return 'latn';
}
// Fonts the signs need; main.js waits (briefly) for these before building.
// [font, sample text]: the sample makes the browser fetch that script's slice.
export const SIGN_FONTS = [['700 40px "Noto Sans Devanagari"', 'चाय'], ['700 40px "Noto Sans Bengali"', 'চা'], ['700 40px "Noto Sans Kannada"', 'ಕಾಫಿ'], ['700 40px "Caveat"', 'Aa']];

const textures = new Map();
function texture(text, color, bg, aspect) {
  const key = `${text}|${color}|${bg}|${aspect.toFixed(2)}`;
  if (textures.has(key)) return textures.get(key);
  // Keep the canvas the board's own shape, so long thin boards don't stretch their letters.
  let H = 112, W = Math.round(H * aspect);
  if (W > 2048) { W = 2048; H = Math.max(24, Math.round(W / aspect)); }
  if (W < 96) { W = 96; H = Math.round(W / aspect); }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  if (bg) {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(40, 30, 30, 0.35)'; g.lineWidth = Math.max(3, H * 0.05); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, W - g.lineWidth, H - g.lineWidth);
  }
  const font = FONTS[scriptOf(text)];
  let size = H * 0.62;
  g.font = `700 ${size}px ${font}`;
  const maxW = W * 0.86;
  const w = g.measureText(text).width;
  if (w > maxW) { size *= maxW / w; g.font = `700 ${size}px ${font}`; }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, W / 2, H * 0.54);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  textures.set(key, tex);
  return tex;
}

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const frag = /* glsl */ `
  uniform sampler2D map;
  uniform vec3 uTint, uGlow;
  uniform float uLights, glow, cut;
  varying vec2 vUv;
  void main() {
    vec4 t = texture2D(map, vUv);
    if (t.a < cut) discard;                                  // letters only, for signs with no board
    vec3 c = t.rgb * uTint;
    float em = glow * smoothstep(0.02, 0.2, uLights);
    c = mix(c, t.rgb * 1.08 + uGlow * 0.08, em);
    gl_FragColor = vec4(c, em > 0.5 ? 0.7 : 1.0);
  }`;
const materials = new Map();
function material(tex, glow, cut) {
  const key = `${tex.uuid}|${glow}|${cut}`;
  if (!materials.has(key)) materials.set(key, new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, uTint: lightUniforms.uTint, uGlow: lightUniforms.uGlow, uLights: lightUniforms.uLights, glow: { value: glow }, cut: { value: cut } },
    vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
  }));
  return materials.get(key);
}

// A bare sign plane w x h (scene units, facing +z) for things that move, such
// as the destination boards on buses.
export function signPlane(text, w, h, o = {}) {
  const tex = texture(text, o.color ?? '#fbf7ee', o.bg ?? null, w / h);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), material(tex, o.glow ?? 0, o.bg ? 0 : 0.35));
}

// One sign: { x, y, z (bottom centre, plan units), w, h, face: 'y' | 'x', text,
// color, bg (null = letters only), glow (0..1) }.
export function signMesh(s) {
  const tex = texture(s.text, s.color ?? '#fbf7ee', s.bg, s.w / s.h);
  const geo = new THREE.PlaneGeometry(s.w * K, s.h * K);
  if (s.face === 'x') geo.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(geo, material(tex, s.glow ?? 0, s.bg ? 0 : 0.35));
  m.position.set(s.x * K, (s.z + s.h / 2) * K, s.y * K);
  return m;
}
