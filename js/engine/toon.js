// Materials. Colours are authored sRGB hex and passed through untouched
// (colour management is off), so what's in the palette is what you see.
//
// toon: flat colour from vertex colours, toned by which way a face points:
// top lightest, left (+Z) as authored, right (+X) darker, shade toward warm
// plum, never grey. The colour attribute's 4th channel is a surface "kind":
//   1.0 plain · 0.5 grass (short pencil strokes) · 0.25 paving (faint grid)
// Supports instancing + per-instance colour (crowds).

import * as THREE from 'three';
import { rgbOf } from './color.js';

const v3 = c => new THREE.Vector3(...rgbOf(c).map(v => v / 255));

// Shared so the time-of-day system can retint the whole city in one place.
export const lightUniforms = {
  uLight: { value: v3('#fdf9ef') },
  uDark: { value: v3('#3a2b33') },
  uTint: { value: new THREE.Vector3(1, 1, 1) },
  uTime: { value: 0 },
  // Light by facing: top, left (+Z), right (+X), back. >0 lightens, <0 shades.
  uShade: { value: new THREE.Vector4(0.18, 0, -0.2, -0.3) },
  uLights: { value: 0 },                 // 0 = all off, 1 = every window lit
  uGlow: { value: v3('#ffd27a') },       // colour of lit windows and lamps
  // Sun shadows (renderer fills the map each frame; time.js sets sun + tint).
  tShadow: { value: null },
  uShadowMat: { value: new THREE.Matrix4() },
  uShadowTexel: { value: 1 / 4096 },
  uSunDir: { value: new THREE.Vector3(0.35, 0.85, 0.35).normalize() },
  uShadowCol: { value: new THREE.Vector3(0.8, 0.78, 0.88) },
  uRain: { value: 0 },                  // 0..1 rain: softer shadows, ripples on water
};

// Shared GLSL: soft (3x3 PCF) sun shadow lookup. Faces turned away from the
// sun are left to the toon shading, so no acne on dark sides.
// Wind: foliage (vertex kind KIND.leaf = 0.12) sways gently, each tree a
// little out of step with its neighbours, gustier in the rain. Shared by the
// colour pass and the outline (normal) pass so the ink moves with the leaves.
export const WIND_GLSL = /* glsl */ `
  uniform float uTime, uRain;
  vec3 windSway(vec3 w, float kind) {
    if (abs(kind - 0.12) > 0.03) return vec3(0.0);
    float ph = w.x * 0.31 + w.z * 0.23;
    float g = 1.0 + 1.6 * uRain;
    float s = sin(uTime * 1.5 + ph) * 0.65 + sin(uTime * 2.7 + ph * 1.9) * 0.35;
    float lift = clamp(w.y * 0.35, 0.3, 1.6);          // the higher up, the more it moves
    return vec3(s * 0.07, 0.0, s * 0.045 + sin(uTime * 2.1 + ph) * 0.015) * g * lift;
  }`;

// The outline pass: view-space normals (like MeshNormalMaterial) but with the
// same wind sway as the colour pass, so outlines never drift off the leaves.
export function normalPassMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: lightUniforms.uTime, uRain: lightUniforms.uRain },
    vertexColors: true, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      ${WIND_GLSL}
      varying vec3 vN;
      void main() {
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = m * instanceMatrix;
        #endif
        float kind = 1.0;
        #if defined(USE_COLOR_ALPHA)
          kind = color.a;
        #endif
        vec4 w = m * vec4(position, 1.0);
        w.xyz += windSway(w.xyz, kind);
        vN = normalize((viewMatrix * vec4(mat3(m) * normal, 0.0)).xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vN;
      void main() {
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        gl_FragColor = vec4(n * 0.5 + 0.5, 1.0);
      }`,
  });
}

const SHADOW_GLSL = /* glsl */ `
  uniform sampler2D tShadow;
  uniform float uShadowTexel;
  uniform vec3 uSunDir, uShadowCol;
  uniform float uRain;
  varying vec4 vSh;
  float sunShadow(vec3 n) {
    float ndl = dot(n, uSunDir);
    if (ndl < 0.05) return 0.0;
    vec3 p = vSh.xyz / vSh.w;
    if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 0.0;
    float bias = 0.0003 + 0.0009 * (1.0 - ndl);
    float s = 0.0;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
      s += step(texture2D(tShadow, p.xy + vec2(float(i), float(j)) * uShadowTexel * 1.3).r + bias, p.z);
    return s / 9.0;
  }`;

const toonVert = /* glsl */ `
  uniform mat4 uShadowMat;
  ${WIND_GLSL}
  varying vec4 vColor;
  varying vec3 vN;
  varying vec3 vW;
  varying vec4 vSh;
  void main() {
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = m * instanceMatrix;
    #endif
    vec4 c = vec4(1.0);
    #if defined(USE_COLOR_ALPHA)
      c = color;
    #elif defined(USE_COLOR)
      c = vec4(color, 1.0);
    #endif
    #ifdef USE_INSTANCING_COLOR
      c.rgb *= instanceColor;
    #endif
    vColor = c;
    vN = normalize(mat3(m) * normal);
    vec4 w = m * vec4(position, 1.0);
    w.xyz += windSway(w.xyz, c.a);
    vW = w.xyz;
    vSh = uShadowMat * w;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const toonFrag = /* glsl */ `
  uniform vec3 uLight, uDark, uTint, uGlow;
  uniform vec4 uShade;
  uniform float uLights;
  varying vec4 vColor;
  varying vec3 vN;
  varying vec3 vW;
  ${SHADOW_GLSL}
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // Short pencil strokes scattered over a surface.
  float strokes(vec2 p, float density) {
    vec2 c = floor(p), f = fract(p) - 0.5;
    float h = h2(c);
    if (h > density) return 0.0;
    f -= (vec2(h2(c + 1.7), h2(c + 4.3)) - 0.5) * 0.45;
    float a = 0.35 + (h2(c + 9.1) - 0.5) * 0.7;
    vec2 d = vec2(cos(a), sin(a));
    return smoothstep(0.075, 0.03, abs(dot(f, vec2(-d.y, d.x)))) * smoothstep(0.3, 0.18, abs(dot(f, d)));
  }
  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 base = vColor.rgb;
    float kind = vColor.a;
    bool roof = kind > 0.34 && kind < 0.43;
    bool lamp = kind > 0.63 && kind < 0.71;
    bool glass = kind > 0.73 && kind < 0.97;
    if (n.y > 0.5) {
      if (kind > 0.44 && kind < 0.56) {
        float m = max(strokes(vW.xz * 3.2, 0.5), strokes(vW.xz * 3.2 + 17.3, 0.25));
        base = mix(base, base * vec3(0.7, 0.8, 0.66), m * 0.85);
      } else if (kind > 0.19 && kind < 0.31) {
        vec2 g = abs(fract(vW.xz * vec2(2.2, 2.2)) - 0.5);
        base = mix(base, base * 0.93, smoothstep(0.46, 0.5, max(g.x, g.y)));
      }
    }
    if (roof && n.y > 0.15 && n.y < 0.98) {   // shingle courses on sloped roofs
      float l = abs(fract(vW.y * 8.0) - 0.5);
      base = mix(base, base * 0.84, smoothstep(0.4, 0.5, l));
    }
    float top = max(n.y, 0.0), left = max(n.z, 0.0), right = max(n.x, 0.0);
    float back = max(-n.x, 0.0) + max(-n.z, 0.0) + max(-n.y, 0.0);
    float k = (top * uShade.x + left * uShade.y + right * uShade.z + back * uShade.w) / (top + left + right + back + 1e-4);
    vec3 c = (k > 0.0 ? mix(base, uLight, k) : mix(base, uDark, -k)) * uTint;
    c = mix(c, c * uShadowCol, sunShadow(n) * (1.0 - 0.85 * uRain));
    float em = 0.0;
    if (glass) {
      float th = (kind - 0.75) / 0.2;
      em = smoothstep(th, th + 0.04, uLights);
      c = mix(c, uGlow * (0.9 + 0.1 * fract(kind * 97.0)), em);
    } else if (lamp) {
      em = smoothstep(0.02, 0.18, uLights);
      c = mix(c, uGlow * 1.08, em);
    }
    // Alpha marks glowing pixels for the paper pass (halo); 1 = normal surface.
    gl_FragColor = vec4(c, em > 0.5 ? 0.7 : 1.0);
  }`;

export function toonMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: lightUniforms, vertexShader: toonVert, fragmentShader: toonFrag,
    vertexColors: true, side: THREE.DoubleSide,
  });
}

// Water: flat sea colour with little wave arcs that drift and breathe. The
// arcs are laid out in the iso screen plane so they read as "︶" marks.
const waterVert = /* glsl */ `
  uniform mat4 uShadowMat;
  varying vec3 vW;
  varying vec4 vSh;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vSh = uShadowMat * w;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const waterFrag = /* glsl */ `
  uniform vec3 uSea, uFoam, uDeep, uTint;
  uniform float uTime;
  varying vec3 vW;
  ${SHADOW_GLSL}
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float arcs(vec2 p, float seed, out float kind) {
    vec2 cell = floor(p), f = fract(p) - 0.5;
    float r = h(cell + seed);
    kind = h(cell + seed + 9.1);
    if (r > 0.6) return 0.0;
    float ph = uTime * (0.6 + r) + r * 40.0;
    vec2 c = vec2((h(cell + 3.1) - 0.5) * 0.35 + sin(ph) * 0.08, (h(cell + 7.7) - 0.5) * 0.3);
    vec2 q = f - c;
    float R = 0.2;
    float d = abs(length(q - vec2(0.0, -R * 0.55)) - R);
    float m = smoothstep(0.05, 0.022, d) * step(-R * 0.25, q.y) * smoothstep(R * 0.95, R * 0.55, abs(q.x));
    return m * (0.55 + 0.45 * sin(ph * 1.7));
  }
  void main() {
    vec2 s = vec2(vW.x - vW.z, (vW.x + vW.z) * 0.5);
    vec3 col = uSea;
    float k1, k2;
    float a = arcs(s / 0.55, 0.0, k1);
    float b = arcs((s + vec2(0.27, 0.14)) / 0.55, 17.0, k2);
    col = mix(col, k1 < 0.55 ? uFoam : uDeep, a);
    col = mix(col, k2 < 0.55 ? uFoam : uDeep, b);
    col = mix(col, col * uShadowCol, sunShadow(vec3(0.0, 1.0, 0.0)) * (1.0 - 0.85 * uRain));
    // Raindrop rings.
    if (uRain > 0.01) {
      vec2 q = vW.xz * 2.2, cell = floor(q), f = fract(q) - 0.5;
      float hh = h(cell), ph = fract(uTime * (0.8 + hh) + hh * 7.0);
      float ring = smoothstep(0.035, 0.0, abs(length(f - (vec2(h(cell + 1.3), h(cell + 2.7)) - 0.5) * 0.4) - ph * 0.35)) * (1.0 - ph);
      col = mix(col, uFoam, ring * uRain * step(hh, 0.7));
    }
    gl_FragColor = vec4(col * uTint, 1.0);
  }`;

export function waterMaterial(sea = '#79b1e3') {
  const c = rgbOf(sea);
  return new THREE.ShaderMaterial({
    uniforms: {
      uSea: { value: v3(sea) },
      uFoam: { value: v3('#f6fafd') },
      uDeep: { value: new THREE.Vector3(c[0] * 0.45 / 255, c[1] * 0.55 / 255, c[2] * 0.78 / 255) },
      uTint: lightUniforms.uTint,
      uTime: lightUniforms.uTime,
      tShadow: lightUniforms.tShadow, uShadowMat: lightUniforms.uShadowMat, uShadowTexel: lightUniforms.uShadowTexel,
      uSunDir: lightUniforms.uSunDir, uShadowCol: lightUniforms.uShadowCol, uRain: lightUniforms.uRain,
    },
    vertexShader: waterVert, fragmentShader: waterFrag, side: THREE.DoubleSide,
  });
}
