// Time of day. Four states, mapped from the viewer's clock (spec):
//   morning 5–11 · afternoon 11–16 · evening 16–19 · night 19–5
// Each state is a set of numbers; switching eases every one of them over
// ~1.5 s: surface tint, which side of buildings catches the light (the light
// swings from the left faces in the morning to the right faces at dusk), the
// paper colour, mist, how many windows are lit (they come on one by one), the
// glow colour, and how many people and cars are out.

import { lightUniforms } from './toon.js';
import { view } from './world.js';

export const TIMES = ['morning', 'afternoon', 'evening', 'night'];
// Where the sun/moon sits: 0..1 is the sun crossing the sky, 1..2 the moon.
const ANGLE = { morning: 0.16, afternoon: 0.5, evening: 0.86, night: 1.45 };

const STATES = {
  morning: {
    tint: [0.97, 0.98, 1.03], shade: [0.16, 0.1, -0.28, -0.3], bg: [0.98, 0.985, 1.0],
    mist: 0.14, mistCol: [0.93, 0.95, 0.99], lights: 0, glow: [1.0, 0.84, 0.5], density: 0.6,
    sun: [0.3, 0.42, 0.86], shadowCol: [0.76, 0.78, 0.9], when: [1, 0, 0, 0], pace: 1.25, traffic: 0.9,
  },
  afternoon: {
    tint: [1.02, 1.0, 0.96], shade: [0.22, -0.02, -0.2, -0.3], bg: [1.0, 1.0, 1.0],
    mist: 0, mistCol: [1, 1, 1], lights: 0, glow: [1.0, 0.84, 0.5], density: 1,
    sun: [0.42, 0.85, 0.32], shadowCol: [0.8, 0.79, 0.88], when: [0, 1, 0, 0], pace: 1, traffic: 0.8,
  },
  evening: {
    tint: [1.07, 0.88, 0.75], shade: [0.08, -0.3, 0.1, -0.34], bg: [1.0, 0.87, 0.75],
    mist: 0.08, mistCol: [0.98, 0.72, 0.52], lights: 0.42, glow: [1.0, 0.8, 0.45], density: 0.85,
    sun: [0.9, 0.38, 0.2], shadowCol: [0.74, 0.66, 0.8], when: [0, 0, 1, 0], pace: 0.8, traffic: 1,
  },
  night: {
    tint: [0.36, 0.42, 0.68], shade: [0.08, -0.04, -0.2, -0.26], bg: [0.2, 0.23, 0.37],
    mist: 0, mistCol: [0.12, 0.15, 0.28], lights: 0.93, glow: [1.0, 0.8, 0.42], density: 0.42,
    sun: [-0.25, 0.85, 0.45], shadowCol: [0.9, 0.9, 0.96], when: [0, 0, 0, 1], pace: 0.9, traffic: 0.35,
  },
};

export function timeForHour(h) {
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 16) return 'afternoon';
  if (h >= 16 && h < 19) return 'evening';
  return 'night';
}

const copy = s => JSON.parse(JSON.stringify(s));
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function mixState(a, b, t) {
  const out = {};
  for (const k of Object.keys(a)) out[k] = Array.isArray(a[k]) ? a[k].map((v, i) => v + (b[k][i] - v) * t) : a[k] + (b[k] - a[k]) * t;
  return out;
}

export class TimeOfDay {
  constructor(post, { duration = 1.9 } = {}) {
    this.post = post; this.duration = duration;
    this.listeners = [];
    this.name = 'afternoon';
    this.cur = copy(STATES.afternoon);
    this.t = 1;
    this.angle = ANGLE.afternoon;
  }

  onChange(fn) { this.listeners.push(fn); }

  set(name, instant = false) {
    if (!STATES[name]) return;
    this.name = name;
    if (instant) { this.cur = copy(STATES[name]); this.t = 1; this.angle = ANGLE[name]; }
    else {
      this.from = copy(this.cur); this.to = STATES[name]; this.t = 0;
      // The sky always moves forward in time (night -> morning goes round).
      this.angle0 = this.angle % 2; let a = ANGLE[name];
      while (a <= this.angle0 + 1e-6) a += 2;
      this.angle1 = a;
    }
    for (const f of this.listeners) f(name);
    this.apply();
  }

  update(dt) {
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.duration);
      const e = ease(this.t), s = mixState(this.from, this.to, e);
      // Lights follow a slightly later curve going to night, so the dusk
      // settles first and then windows come on one after another.
      s.lights = this.from.lights + (this.to.lights - this.from.lights) * Math.min(1, Math.max(0, (this.t - (this.to.lights > this.from.lights ? 0.2 : 0)) / 0.8));
      this.cur = s;
      this.angle = this.angle0 + (this.angle1 - this.angle0) * e;
      if (this.t >= 1) this.angle %= 2;
      this.apply();
    }
    view.sweep = this.t < 1 ? this.t : -1;
    view.timeScale = this.t < 1 ? 1 + 11 * Math.pow(Math.sin(Math.PI * this.t), 1.5) : 1;
    view.dayAngle = this.angle % 2;
  }

  apply() {
    const s = this.cur, L = lightUniforms, P = this.post;
    L.uTint.value.set(...s.tint);
    L.uShade.value.set(...s.shade);
    L.uLights.value = s.lights;
    L.uGlow.value.set(...s.glow);
    L.uSunDir.value.set(...s.sun).normalize();
    L.uShadowCol.value.set(...s.shadowCol);
    P.uBg.value.set(...s.bg);
    P.uMist.value = s.mist;
    P.uMistCol.value.set(...s.mistCol);
    P.uLightsP.value = s.lights;
    P.uGlowCol.value.set(...s.glow);
    view.density = s.traffic;
    view.when = s.when;
    view.pace = s.pace;
  }
}
