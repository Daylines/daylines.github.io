// Renderer (Three.js, orthographic isometric camera).
//
// Per frame:
//   1. normal pass  -> view-space normals + depth
//   2. colour pass  -> flat three-tone colour (toon / water materials)
//   3. paper pass   -> ink outlines from depth & normal breaks, colour-pencil
//                      grain on fills, paper where nothing is drawn, vignette
//
// Real 3D means real occlusion: people, cars and boats pass behind whatever
// is in front of them. The static city is one merged mesh (one draw call).

import * as THREE from 'three';
import { makePaper, makeTooth } from './paper.js';
import { PALETTE } from './palette.js';
import { rgbOf } from './color.js';
import { lightUniforms, normalPassMaterial } from './toon.js';
import { view, K } from './world.js';

// View units: 1 world tile edge = 32·√2 "map px" across the screen at zoom 1.
export const S = 32 * Math.SQRT2;
const EL = Math.PI / 6; // camera elevation: 30° gives the classic 2:1 iso
const BACK = new THREE.Vector3(Math.cos(EL) / Math.SQRT2, Math.sin(EL), Math.cos(EL) / Math.SQRT2);
const RIGHT = new THREE.Vector3(1, 0, -1).normalize();
const UP = new THREE.Vector3(-Math.sin(EL) / Math.SQRT2, Math.cos(EL), -Math.sin(EL) / Math.SQRT2);
const NEAR = 1, FAR = 900, DIST = 450;
const BOIL_FPS = 6;   // matches the UI's #boil filter in index.html
const SHADOW_BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

const v3 = c => new THREE.Vector3(...rgbOf(c).map(v => v / 255));

const postVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const postFrag = /* glsl */ `
  uniform sampler2D tColor, tNormal, tDepth, tPaper, tTooth;
  uniform vec2 uRes, uOrigin;
  uniform float uPx, uBoil, uDepthScale, uWobble;
  uniform vec3 uInk, uPaper;
  uniform float uTintInk;
  uniform vec3 uBg, uMistCol, uGlowCol;
  uniform float uMist, uLightsP, uHalo, uSweep, uRain, uRainT;
  varying vec2 vUv;
  // Lit windows and lamps write alpha 0.7 in the colour pass.
  float glowAt(vec2 uv) { float a = texture2D(tColor, uv).a; return step(0.55, a) * step(a, 0.85); }

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float D(vec2 uv) { return texture2D(tDepth, uv).x; }
  vec3 N(vec2 uv) { return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }

  void main() {
    vec2 px = 1.0 / uRes;
    vec2 fc = vUv * uRes;
    vec2 pc = vec2(fc.x - uOrigin.x, (uRes.y - fc.y) - uOrigin.y); // pinned to the city, not the screen

    // Hand wobble: sample the edges through a slow, slightly shifting warp.
    // Time-of-day sweep: a band crossing the page diagonally where the
    // pencil lines shimmer as if being redrawn in the new light.
    float diag = vUv.x * 0.62 + (1.0 - vUv.y) * 0.38;
    float sweepPos = uSweep * 1.5 - 0.25;
    float band = uSweep < 0.0 ? 0.0 : 1.0 - smoothstep(0.0, 0.11, abs(diag - sweepPos));
    float lead = uSweep < 0.0 ? 0.0 : (1.0 - smoothstep(0.0, 0.007, abs(diag - sweepPos - 0.09)));
    vec2 wob = vec2(noise(pc / 46.0 + uBoil * 3.7 + band * uSweep * 40.0), noise(pc / 46.0 + 19.3 + uBoil * 2.9 + band * uSweep * 37.0)) - 0.5;
    vec2 uv = vUv + wob * px * uWobble * (1.0 + band * 4.0);
    // Snap the taps to texel centres, a whole number of pixels apart. Off-grid
    // taps on the nearest-filtered depth make the laplacian of flat, receding
    // ground non-zero, which shows up as blotchy contour lines when zoomed out.
    uv = (floor(uv * uRes) + 0.5) / uRes;
    float step_ = max(1.0, floor(uPx + 0.5));
    vec2 ox = vec2(px.x * step_, 0.0), oy = vec2(0.0, px.y * step_);
    float dc = D(uv), dl = D(uv - ox), dr = D(uv + ox), dd = D(uv - oy), du = D(uv + oy);
    // Depth breaks, inked on the near side only so lines stay one stroke thin.
    // (The laplacian ignores smoothly receding planes like the ground.)
    float lap = (abs(dl + dr - 2.0 * dc) + abs(dd + du - 2.0 * dc)) * uDepthScale;
    float nearer = step(dc, 0.25 * (dl + dr + dd + du) - 0.00002);
    float eD = smoothstep(0.05, 0.12, lap) * nearer;
    // Creases: compare with two neighbours only (one-sided).
    vec3 nc = N(uv);
    float nd = max(1.0 - dot(nc, N(uv + ox)), 1.0 - dot(nc, N(uv + oy)));
    float eN = smoothstep(0.14, 0.32, nd) * step(dc, 0.99999);
    float edge = max(eD, eN);

    vec4 cs = texture2D(tColor, vUv);
    vec3 rawPaper = texture2D(tPaper, pc / 512.0).rgb;
    // Each boil step re-lays the pencil: the colouring's grain and tooth shift
    // to a fresh spot, as if every frame were coloured in again by hand.
    vec2 boilOff = vec2(hash(vec2(uBoil, 1.7)), hash(vec2(uBoil, 8.3))) * 173.0;
    vec3 fillPaper = texture2D(tPaper, (pc + boilOff) / 512.0).rgb;
    vec3 paper = rawPaper * uBg;                       // paper tinted by time of day
    float tooth = texture2D(tTooth, pc / 256.0).a;
    float fillTooth = texture2D(tTooth, (pc + boilOff) / 256.0).a;
    vec3 col = paper;
    if (cs.a > 0.5) {
      tooth = fillTooth;
      float grain = dot(fillPaper, vec3(0.3333)) / dot(uPaper, vec3(0.3333));
      col = cs.rgb * mix(1.0, grain, 0.8);
      col = mix(col, max(col, paper * 1.04), tooth * 0.3);  // pencil skipping over paper tooth
    }
    // People carry a flat (0,0,1) normal: soften their outline so small
    // figures read as colour, not ink.
    float person = 1.0 - step(0.02, length(nc - vec3(0.0, 0.0, 1.0)));
    float ink = edge * (0.76 + 0.24 * noise(pc / 2.5 + uBoil * 13.1)) * (1.0 - tooth * 0.3) * mix(1.0, 0.45, person);
    // Coloured line art: a deeper, richer shade of the surface the line sits
    // on (like outlining in a matching colour pencil). Pale and grey
    // surfaces fall back to a warm brown-grey so white buildings stay crisp.
    vec3 src = cs.a > 0.5 ? cs.rgb : uPaper;
    float lum = dot(src, vec3(0.299, 0.587, 0.114));
    float chroma = max(src.r, max(src.g, src.b)) - min(src.r, min(src.g, src.b));
    vec3 rich = mix(vec3(lum), src, 1.5) * mix(0.55, 0.36, lum);
    rich = mix(rich, vec3(0.38, 0.29, 0.27), clamp(1.0 - chroma * 3.5, 0.0, 1.0) * 0.75);
    vec3 lineCol = mix(uInk, clamp(rich, 0.0, 1.0), uTintInk);
    col = mix(col, lineCol, ink);

    // Soft halo round lit windows and lamps (evening and night).
    if (uLightsP > 0.01) {
      float halo = 0.0;
      for (int i = 0; i < 8; i++) {
        float a = float(i) * 0.7853982 + 0.3;
        vec2 d = vec2(cos(a), sin(a)) * px * uHalo;
        halo += glowAt(vUv + d) + 0.6 * glowAt(vUv + d * 2.3);
      }
      col += uGlowCol * (halo / 12.8) * 0.5 * uLightsP;
    }
    col = mix(col, uMistCol, uMist);                   // morning mist, dusk haze
    // Rain: a cool grey wash and slanting streaks (screen space).
    if (uRain > 0.01) {
      col = mix(col, col * vec3(0.84, 0.88, 0.96) + vec3(0.03, 0.035, 0.05), uRain);
      float streak = 0.0;
      for (int l = 0; l < 2; l++) {
        float sc = l == 0 ? 0.03 : 0.05;
        vec2 p = fc / (uRes.y * sc);
        p.x += p.y * 0.22;
        p.y += uRainT * (l == 0 ? 7.0 : 5.0);
        vec2 c = floor(p), f = fract(p);
        float hh = hash(c + float(l) * 17.0);
        float x = 0.15 + hash(c + 3.1) * 0.7;
        streak += step(hh, 0.32) * smoothstep(0.05, 0.0, abs(f.x - x)) * smoothstep(0.0, 0.3, f.y) * smoothstep(0.85, 0.45, f.y) * (l == 0 ? 1.0 : 0.6);
      }
      col = mix(col, vec3(0.93, 0.95, 1.0), clamp(streak, 0.0, 1.0) * 0.5 * uRain);
    }
    // The sweep: a soft lightening band with a scribbled graphite leading edge.
    col = mix(col, mix(col, vec3(1.0, 0.97, 0.9), 0.22), band);
    col = mix(col, uInk, lead * 0.16 * smoothstep(0.35, 0.75, noise(pc / 5.0 + uSweep * 40.0)));

    vec2 q = vUv - 0.5;
    col = mix(col, col * vec3(0.97, 0.95, 0.92), smoothstep(0.3, 0.9, dot(q, q) * 2.0));
    gl_FragColor = vec4(col, 1.0);
  }`;

export class Renderer {
  constructor(canvas, camera) {
    THREE.ColorManagement.enabled = false;
    this.cam = camera;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.gl.setClearColor(0x000000, 0);
    this.gl.info.autoReset = false;
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.scene = new THREE.Scene();
    this.view = new THREE.OrthographicCamera(-1, 1, 1, -1, NEAR, FAR);
    this.rtColor = new THREE.WebGLRenderTarget(1, 1);
    this.rtNormal = new THREE.WebGLRenderTarget(1, 1);
    this.rtNormal.depthTexture = new THREE.DepthTexture(1, 1, THREE.FloatType);
    this.normalMat = normalPassMaterial();   // view normals, with the same wind sway as the colour pass
    // Sun shadows: a depth map rendered from the sun each frame (people and
    // cars move), sampled by the toon and water shaders.
    const SH = 4096;
    this.rtShadow = new THREE.WebGLRenderTarget(SH, SH);
    this.rtShadow.depthTexture = new THREE.DepthTexture(SH, SH, THREE.FloatType);
    this.sunCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    this.sunCam.layers.set(0); this.sunCam.layers.enable(2); // not paper shadows
    this.shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    this.sunCentre = new THREE.Vector3(); this.sunRadius = 30;
    lightUniforms.tShadow.value = this.rtShadow.depthTexture;
    lightUniforms.uShadowTexel.value = 1 / SH;
    this.flatNormalMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.5, 1.0), side: THREE.DoubleSide });

    const tex = c => {
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.NoColorSpace;
      return t;
    };
    this.post = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: this.rtColor.texture },
        tNormal: { value: this.rtNormal.texture },
        tDepth: { value: this.rtNormal.depthTexture },
        tPaper: { value: tex(makePaper(PALETTE.paper)) },
        tTooth: { value: tex(makeTooth()) },
        uRes: { value: new THREE.Vector2(1, 1) },
        uOrigin: { value: new THREE.Vector2() },
        uPx: { value: 1 },
        uWobble: { value: 1.5 },
        uBoil: { value: 0 },
        uDepthScale: { value: FAR - NEAR },
        uInk: { value: v3('#3a3236') },
        uTintInk: { value: 0.85 }, // 0 = graphite lines, 1 = fully coloured
        uBg: { value: new THREE.Vector3(1, 1, 1) },
        uMist: { value: 0 },
        uMistCol: { value: new THREE.Vector3(1, 1, 1) },
        uLightsP: { value: 0 },
        uGlowCol: { value: new THREE.Vector3(1, 0.84, 0.5) },
        uHalo: { value: 6 },
        uSweep: { value: -1 },
        uRain: { value: 0 },
        uRainT: { value: 0 },
        uPaper: { value: v3(PALETTE.paper) },
      },
      vertexShader: postVert, fragmentShader: postFrag, depthTest: false, depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post);
    quad.frustumCulled = false;
    this.postScene = new THREE.Scene();
    this.postScene.add(quad);
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.stats = { fps: 0, zoom: 0, calls: 0, tris: 0 };
    this.onFrame = [];
    this._acc = 0; this._n = 0;
    window.addEventListener('resize', () => this.resize());
  }

  // def: { objects: Object3D[], update(dt, t) }
  setScene(def) {
    this.def = def;
    for (const o of def.objects) this.scene.add(o);
    // World bounds in view units, for camera fit and pan limits.
    // Projects every static vertex once (tiles at rest), so the fit hugs the
    // real silhouette. Movers are skipped.
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const v = new THREE.Vector3();
    const visit = o => {
      if (o.userData.mover) return;
      if (o.isMesh && o.layers.isEnabled(0)) {
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const [vx, vy] = toView(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
          if (vx < x0) x0 = vx; if (vx > x1) x1 = vx; if (vy < y0) y0 = vy; if (vy > y1) y1 = vy;
        }
      }
      for (const c of o.children) visit(c);
    };
    for (const o of def.objects) { o.updateMatrixWorld(true); visit(o); }
    const box = new THREE.Box3();
    for (const o of def.objects) box.expandByObject(o);
    box.getCenter(this.sunCentre);
    this.sunRadius = box.getSize(new THREE.Vector3()).length() / 2 + 2;
    this.viewBounds = { x0, y0, x1, y1 };   // the city's silhouette, in view units
    const pad = 20;
    this.cam.setWorld({ x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad });
    this.resize(true);
  }

  resize(refit = false) {
    const w = innerWidth, h = innerHeight;
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.gl.setPixelRatio(this.dpr);
    this.gl.setSize(w, h);
    const W = Math.round(w * this.dpr), H = Math.round(h * this.dpr);
    this.rtColor.setSize(W, H);
    this.rtNormal.setSize(W, H);
    this.post.uniforms.uRes.value.set(W, H);
    this.post.uniforms.uWobble.value = 1.15 * this.dpr;   // line boil: how far strokes wander between steps
    this.post.uniforms.uHalo.value = 5 * this.dpr;
    this.cam.setViewport(w, h, refit);
  }

  // Plan-unit point -> CSS pixel position on screen (for labels, UI pins).
  // View units -> screen px (follows pan and zoom).
  viewToScreen(vx, vy) {
    const c = this.cam;
    return [(vx - c.cx) * c.z + c.vw / 2, (vy - c.cy) * c.z + c.vh / 2];
  }

  project(x, y, z = 0) {
    const [vx, vy] = toView(new THREE.Vector3(x * K, z * K, y * K)), c = this.cam;
    return [(vx - c.cx) * c.z + c.vw / 2, (vy - c.cy) * c.z + c.vh / 2];
  }

  renderShadows() {
    const gl = this.gl, L = lightUniforms, cam = this.sunCam, R = this.sunRadius;
    const dir = L.uSunDir.value;
    cam.position.copy(this.sunCentre).addScaledVector(dir, R * 2);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.sunCentre);
    cam.left = -R; cam.right = R; cam.top = R; cam.bottom = -R; cam.near = 0.1; cam.far = R * 4;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    gl.setRenderTarget(this.rtShadow);
    this.scene.overrideMaterial = this.shadowMat;
    gl.clear();
    gl.render(this.scene, cam);
    this.scene.overrideMaterial = null;
    L.uShadowMat.value.multiplyMatrices(SHADOW_BIAS, cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  }

  start() {
    const loop = now => { this.frame(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  frame(now) {
    const t = now / 1000;
    const dt = Math.min(0.05, t - (this.lastT ?? t));
    this.lastT = t;
    const cam = this.cam, gl = this.gl, u = this.post.uniforms;
    cam.update(dt);
    // People grow a little on the zoomed-out view so they stay readable.
    view.boost = Math.min(1.5, Math.max(1, 1 + (0.62 - cam.z) * 1.4));
    u.uSweep.value = view.sweep;
    u.uRain.value = view.rain; u.uRainT.value = t; lightUniforms.uRain.value = view.rain;
    // Simulation clock: runs faster during a time-of-day change (timelapse),
    // so people, traffic and games visibly rush into their new routine.
    const sdt = dt * view.timeScale;
    // Substep: during a time change the clock runs up to 12x, and one big step
    // could carry a car through a whole signal phase. Never step more than 0.1 s.
    const t0 = this.simT ?? t, n = Math.max(1, Math.ceil(sdt / 0.1));
    for (let k = 1; k <= n; k++) { this.simT = t0 + (sdt * k) / n; this.def.update?.(sdt / n, this.simT); }
    lightUniforms.uTime.value = this.simT;

    // Place the orthographic camera so view point (cx, cy) is centred.
    const T = RIGHT.clone().multiplyScalar(cam.cx / S).addScaledVector(UP, -cam.cy / S);
    this.view.position.copy(T).addScaledVector(BACK, DIST);
    this.view.lookAt(T);
    const hw = cam.vw / 2 / (cam.z * S), hh = cam.vh / 2 / (cam.z * S);
    this.view.left = -hw; this.view.right = hw; this.view.top = hh; this.view.bottom = -hh;
    this.view.updateProjectionMatrix();

    u.uOrigin.value.set((cam.vw / 2 - cam.cx * cam.z) * this.dpr, (cam.vh / 2 - cam.cy * cam.z) * this.dpr);
    u.uBoil.value = this.reducedMotion ? 0 : Math.floor(t * BOIL_FPS) % 7;
    // Thinner ink when zoomed out (like the reference overview), bolder close up.
    u.uPx.value = Math.max(1, this.dpr * Math.min(1.05, Math.max(0.6, 0.5 + cam.z * 0.3)));

    gl.info.reset();
    this.renderShadows();
    gl.setRenderTarget(this.rtNormal);
    this.scene.overrideMaterial = this.normalMat;
    this.view.layers.set(0); this.view.layers.enable(3);   // outlines: everything except paper shadows
    gl.clear();
    gl.render(this.scene, this.view);
    // People (layer 2) get one flat normal: a clean silhouette outline with
    // no busy creases between head, body and limbs.
    this.scene.overrideMaterial = this.flatNormalMat;
    this.view.layers.set(2);
    gl.autoClear = false;
    gl.render(this.scene, this.view);
    gl.autoClear = true;
    gl.setRenderTarget(this.rtColor);
    this.scene.overrideMaterial = null;
    this.view.layers.enable(0); this.view.layers.enable(1); this.view.layers.enable(3); // colour: shadows, people, wires too
    gl.clear();
    gl.render(this.scene, this.view);
    gl.setRenderTarget(null);
    gl.render(this.postScene, this.postCam);

    this._acc += dt; this._n++;
    if (this._acc > 0.5) { this.stats.fps = Math.round(this._n / this._acc); this._acc = 0; this._n = 0; }
    this.stats.zoom = cam.z;
    this.stats.calls = gl.info.render.calls;
    this.stats.tris = gl.info.render.triangles;
    for (const f of this.onFrame) f(dt, t);
  }
}

export function toView(v) { return [v.dot(RIGHT) * S, -v.dot(UP) * S]; }
