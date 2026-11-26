import { Camera } from './engine/camera.js';
import { Renderer } from './engine/renderer.js';
import { TimeOfDay, TIMES, timeForHour } from './engine/time.js';
import { view } from './engine/world.js';
import { buildSandbox } from './scenes/sandbox.js';
import { buildMumbai } from './cities/mumbai/index.js';
import { buildJaipur } from './cities/jaipur/index.js';
import { buildKolkata } from './cities/kolkata/index.js';
import { buildBengaluru } from './cities/bengaluru/index.js';
import { buildGallery } from './scenes/gallery.js';
import { SIGN_FONTS } from './engine/signs.js';

const params = new URLSearchParams(location.search);
const debug = params.has('debug');
const canvas = document.getElementById('city');
const camera = new Camera();
const renderer = new Renderer(canvas, camera);
const CITIES = { mumbai: buildMumbai, jaipur: buildJaipur, kolkata: buildKolkata, bengaluru: buildBengaluru, sandbox: buildSandbox };
const cityName = CITIES[params.get('city')] ? params.get('city') : 'mumbai';
// Signs are painted with Devanagari, Bengali and Kannada lettering: give the
// fonts a moment to arrive (but never hold the city up for long).
await Promise.race([Promise.all(SIGN_FONTS.map(([f, sample]) => document.fonts.load(f, sample).catch(() => null))), new Promise(r => setTimeout(r, 2500))]);
const scene = params.has('gallery') ? buildGallery() : CITIES[cityName]();
if (!params.has('gallery')) document.querySelector('.label span').textContent = scene.name ?? 'engine test';
renderer.setScene(scene);
camera.attach(canvas);

// ---- time of day: opens at the viewer's local time ----------------------------------
const time = new TimeOfDay(renderer.post.uniforms);
const buttons = [...document.querySelectorAll('#time button')];
// Each button carries a scribbled ring; CSS draws it on round the chosen time.
const SVG_NS = 'http://www.w3.org/2000/svg';
for (const b of buttons) {
  const ring = document.createElementNS(SVG_NS, 'svg'), path = document.createElementNS(SVG_NS, 'path');
  ring.setAttribute('class', 'ring'); ring.setAttribute('viewBox', '0 0 100 100'); ring.setAttribute('preserveAspectRatio', 'none'); ring.setAttribute('aria-hidden', 'true');
  path.setAttribute('pathLength', '1');
  path.setAttribute('d', document.querySelector('#scribble path').getAttribute('d'));
  ring.append(path); b.prepend(ring);
}
time.onChange(name => {
  document.body.dataset.time = name;
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.time === name));
});
const asked = params.get('time');
time.set(TIMES.includes(asked) ? asked : timeForHour(new Date().getHours()), true);
for (const b of buttons) b.addEventListener('click', () => time.set(b.dataset.time));
renderer.onFrame.push(dt => time.update(dt));

// ---- rain: a small toggle; eases in and out ----------------------------------------------
const rainBtn = document.getElementById('rain');
let raining = params.has('rain');
const setRain = on => { raining = on; rainBtn.setAttribute('aria-pressed', String(on)); };
setRain(raining);
rainBtn.addEventListener('click', () => setRain(!raining));
// A city can ask for its own weather (Bengaluru drizzles some mornings); the
// toggle always wins when it is on.
renderer.onFrame.push(dt => { const want = raining ? 1 : (scene.drizzle?.(renderer.simT ?? 0) ?? 0); view.rain += (want - view.rain) * Math.min(1, dt * 1.6); });

addEventListener('keydown', e => {
  if (e.key === 'r' || e.key === 'R') scene.replay?.();
  if (e.key === 'm' || e.key === 'M') setRain(!raining);
  const i = '1234'.indexOf(e.key);
  if (i >= 0) time.set(TIMES[i]);
});

// ---- sun & moon: ride an arc across the sky as the time of day changes ----------------
const sunEl = document.querySelector('#sky .sun'), moonEl = document.querySelector('#sky .moon');
const rays = document.querySelector('#sky .rays');
// A shallow arc in the sky above the city, pinned to the drawing: it pans
// and zooms with the city and always rides above its highest rooftop, so it
// never crosses over the buildings.
const arcAt = a => {
  const b = renderer.viewBounds;
  if (!b) return [innerWidth * (0.28 + a * 0.44), 34 + (1 - Math.sin(Math.PI * a)) * 46];
  const [x] = renderer.viewToScreen(b.x0 + (b.x1 - b.x0) * (0.2 + a * 0.6), b.y0);
  const [, top] = renderer.viewToScreen(0, b.y0);
  return [x, top - 34 - Math.sin(Math.PI * a) * 40];
};
let spin = 0, cloudT = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clouds = [...document.querySelectorAll('#sky .cloud')].map((el, i) => ({ el, period: i ? 140 : 95, phase: i ? 0.55 : 0.1, dy: i ? -26 : 10, s: i ? 0.8 : 1 }));
renderer.onFrame.push(dt => {
  const a = view.dayAngle, fade = u => Math.max(0, Math.min(1, u / 0.07, (1 - u) / 0.07));
  const sa = a < 1 ? a : -1, ma = a >= 1 ? a - 1 : -1;
  // Rays turn slowly at rest, and whirl during a time change.
  if (!reducedMotion) spin += dt * (view.sweep >= 0 ? 60 : 4);
  if (sa >= 0) {
    const [x, y] = arcAt(sa);
    sunEl.style.transform = `translate(${x - 21}px, ${y - 21}px)`;
    sunEl.style.opacity = fade(sa);
    // Low sun turns orange.
    const low = 1 - Math.sin(Math.PI * sa);
    sunEl.style.setProperty('--sun', `rgb(${242}, ${Math.round(193 - 70 * low)}, ${Math.round(78 - 20 * low)})`);
    rays.style.transform = `rotate(${spin}deg)`;
  } else sunEl.style.opacity = 0;
  if (ma >= 0) {
    const [x, y] = arcAt(ma);
    moonEl.style.transform = `translate(${x - 21}px, ${y - 21}px)`;
    moonEl.style.opacity = fade(ma);
  } else moonEl.style.opacity = 0;
  // Clouds drift slowly left to right along the sky band, fading at the ends,
  // and pass behind the sun now and then.
  cloudT += dt;
  clouds.forEach((c, i) => {
    const u = ((cloudT / c.period + c.phase) % 1 + 1) % 1;
    const [x, y] = arcAt(u * 1.1 - 0.05);
    const fadeC = Math.min(1, u / 0.12, (1 - u) / 0.12);
    c.el.style.transform = `translate(${x - 39}px, ${y - 16 + c.dy}px) scale(${c.s})`;
    c.el.style.opacity = (0.92 * fadeC).toFixed(3);
  });
});

// ---- labels (gallery): the name appears only for the asset under the pointer ----------
if (scene.labels) {
  const tag = document.createElement('div');
  tag.className = 'tag';
  document.body.appendChild(tag);
  let mx = -1, my = -1;
  canvas.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
  canvas.addEventListener('pointerleave', () => { mx = my = -1; });
  // Screen outline of a plinth and the asset above it: the convex hull of
  // its corners at plinth height and raised by the asset's height.
  const hull = pts => {
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of [...pts].reverse()) { while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  };
  const inside = (poly, x, y) => {
    const s = poly.map((a, i) => { const b = poly[(i + 1) % poly.length]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); });
    return s.every(v => v >= 0) || s.every(v => v <= 0);
  };
  renderer.onFrame.push(() => {
    let hit = null;
    if (mx >= 0) scene.labels.forEach(l => {
      const [cx, cy, P] = l.cell, z0 = l.at[2];
      const pts = [];
      for (const [x, y] of [[cx, cy], [cx + P, cy], [cx + P, cy + P], [cx, cy + P]]) { pts.push(renderer.project(x, y, z0)); pts.push(renderer.project(x, y, z0 + l.h)); }
      if (inside(hull(pts), mx, my) && (!hit || cx + cy > hit.cell[0] + hit.cell[1])) hit = l;
    });
    tag.classList.toggle('on', !!hit);
    canvas.style.cursor = hit ? 'pointer' : '';
    if (!hit) return;
    tag.textContent = hit.text;
    const [x, y] = renderer.project(...hit.at);
    tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, 4px)`;
  });
  document.querySelector('.label span').textContent = 'asset gallery';
}

// ---- city <-> asset list ----------------------------------------------------------------
// Keeps the current time of day (and ?debug) when switching.
const mode = document.getElementById('mode');
const inGallery = params.has('gallery');
mode.innerHTML = inGallery ? '&larr; back to the city' : 'asset list &rarr;';
const linkFor = () => {
  const q = new URLSearchParams();
  if (!inGallery) q.set('gallery', '');
  else if (params.get('city')) q.set('city', params.get('city'));
  if (!inGallery && cityName !== 'mumbai') q.set('city', cityName);
  q.set('time', time.name);
  if (debug) q.set('debug', '');
  return '?' + q.toString().replace('gallery=&', 'gallery&').replace(/=(&|$)/g, '$1');
};
const syncMode = () => { mode.href = linkFor(); };
time.onChange(syncMode); syncMode();

renderer.start();
window.daylines = { camera, renderer, time };

if (debug) {
  const hud = document.getElementById('hud');
  hud.hidden = false;
  setInterval(() => {
    const s = renderer.stats;
    hud.textContent = `${s.fps} fps · zoom ${s.zoom.toFixed(2)} · ${s.calls} draw calls · ${(s.tris / 1000).toFixed(0)}k tris · ${time.name}`;
  }, 250);
}
