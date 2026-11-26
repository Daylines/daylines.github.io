// Camera: centre (cx, cy) in map px + zoom. Drag to pan (with a little
// momentum), wheel / pinch / double-click to zoom, all clamped to the world.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Camera {
  constructor() {
    this.cx = 0; this.cy = 0; this.z = 1; this.tz = 1;
    this.vw = 1; this.vh = 1;
    this.minZ = 0.2; this.maxZ = 4;
    this.bounds = null;
    this.vx = 0; this.vy = 0;
    this.anchor = null;
    this.dragging = false; this.pinching = false;
    this.fitZ = 1;
    this.touched = false; // until the viewer moves the camera, resizes re-fit the city
  }

  setWorld(bounds) { this.bounds = bounds; }

  setViewport(vw, vh, refit) {
    this.vw = vw; this.vh = vh;
    const b = this.bounds;
    if (!b) return;
    this.fitZ = Math.min(vw / (b.x1 - b.x0), vh / (b.y1 - b.y0)) * 0.92;
    this.minZ = this.fitZ * 0.8;
    this.maxZ = Math.max(this.fitZ * 1.5, Math.min(4, this.fitZ * 12));   // close enough to read the signs
    if (refit || !this.touched) this.reset();
    this.z = this.tz = clamp(this.tz, this.minZ, this.maxZ);
    this.clampPan();
  }

  reset() {
    const b = this.bounds;
    this.cx = (b.x0 + b.x1) / 2; this.cy = (b.y0 + b.y1) / 2;
    this.z = this.tz = this.fitZ;
    this.vx = this.vy = 0;
  }

  toMap(sx, sy) { return [(sx - this.vw / 2) / this.z + this.cx, (sy - this.vh / 2) / this.z + this.cy]; }
  toScreen(mx, my) { return [(mx - this.cx) * this.z + this.vw / 2, (my - this.cy) * this.z + this.vh / 2]; }

  zoomAt(factor, sx, sy) {
    this.touched = true;
    this.tz = clamp(this.tz * factor, this.minZ, this.maxZ);
    const [mx, my] = this.toMap(sx, sy);
    this.anchor = { sx, sy, mx, my };
  }

  get zooming() { return this.pinching || Math.abs(this.tz - this.z) > this.z * 0.003; }

  update(dt) {
    if (this.tz !== this.z) {
      if (Math.abs(this.tz - this.z) < this.z * 0.0005) this.z = this.tz;
      else this.z += (this.tz - this.z) * (1 - Math.exp(-dt * 16));
      if (this.anchor) {
        const a = this.anchor;
        this.cx = a.mx - (a.sx - this.vw / 2) / this.z;
        this.cy = a.my - (a.sy - this.vh / 2) / this.z;
      }
    } else this.anchor = null;
    if (!this.dragging && !this.pinching && (this.vx || this.vy)) {
      this.cx += this.vx * dt; this.cy += this.vy * dt;
      const k = Math.exp(-dt * 6);
      this.vx *= k; this.vy *= k;
      if (Math.hypot(this.vx, this.vy) < 2) this.vx = this.vy = 0;
    }
    this.clampPan();
  }

  clampPan() {
    const b = this.bounds;
    if (!b) return;
    this.cx = clamp(this.cx, b.x0, b.x1);
    this.cy = clamp(this.cy, b.y0, b.y1);
  }

  attach(el) {
    const pts = new Map();
    let last = null, lastT = 0, pinch = null;
    el.style.touchAction = 'none';

    const pinchState = () => {
      const [a, b] = [...pts.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };

    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId);
      this.touched = true;
      pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      this.vx = this.vy = 0; this.anchor = null; this.tz = this.z;
      if (pts.size === 1) { this.dragging = true; last = { x: e.offsetX, y: e.offsetY }; lastT = e.timeStamp; el.classList.add('grabbing'); }
      if (pts.size === 2) { this.dragging = false; this.pinching = true; pinch = pinchState(); }
    });

    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      if (this.pinching && pts.size === 2) {
        const p = pinchState();
        const [mx, my] = this.toMap(pinch.x, pinch.y);
        this.z = this.tz = clamp(this.z * (p.d / pinch.d), this.minZ, this.maxZ);
        this.cx = mx - (p.x - this.vw / 2) / this.z;
        this.cy = my - (p.y - this.vh / 2) / this.z;
        this.clampPan();
        pinch = p;
      } else if (this.dragging) {
        const dx = e.offsetX - last.x, dy = e.offsetY - last.y;
        const dt = Math.max(1, e.timeStamp - lastT) / 1000;
        this.cx -= dx / this.z; this.cy -= dy / this.z;
        this.clampPan();
        this.vx = this.vx * 0.6 + (-dx / this.z / dt) * 0.4;
        this.vy = this.vy * 0.6 + (-dy / this.z / dt) * 0.4;
        last = { x: e.offsetX, y: e.offsetY }; lastT = e.timeStamp;
      }
    });

    const up = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (this.pinching && pts.size < 2) {
        this.pinching = false;
        this.vx = this.vy = 0;
        if (pts.size === 1) { this.dragging = true; last = [...pts.values()][0]; lastT = e.timeStamp; }
        return;
      }
      if (pts.size === 0) {
        this.dragging = false;
        el.classList.remove('grabbing');
        if (e.timeStamp - lastT > 80) this.vx = this.vy = 0; // held still before release: no fling
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    el.addEventListener('wheel', e => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : 1;
      const k = e.ctrlKey ? 0.01 : 0.0018; // ctrlKey = trackpad pinch
      this.zoomAt(Math.exp(-e.deltaY * unit * k), e.offsetX, e.offsetY);
    }, { passive: false });

    el.addEventListener('dblclick', e => this.zoomAt(1.8, e.offsetX, e.offsetY));

    window.addEventListener('keydown', e => {
      if (e.key === '+' || e.key === '=') this.zoomAt(1.4, this.vw / 2, this.vh / 2);
      else if (e.key === '-' || e.key === '_') this.zoomAt(1 / 1.4, this.vw / 2, this.vh / 2);
      else if (e.key === '0') { this.anchor = null; this.reset(); }
    });
  }
}
