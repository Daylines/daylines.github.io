// Front door: the landing (a self-drawing title), the city select (four
// self-drawing skyline sketches), and the hand-off into a city. Three.js and
// the city code only load once a city is chosen, so the landing stays light.

import { makePaper } from './engine/paper.js';

const root = document.documentElement;
const params = new URLSearchParams(location.search);
const NS = 'http://www.w3.org/2000/svg';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, reduced ? 0 : ms));

// Each city's pencil colour (its dominant colour in the dioramas).
const COLOURS = ['#2f6fb3', '#d9708a', '#e0a91c', '#5e9a4a'];

function start() {
  document.body.style.backgroundImage = `url(${makePaper('#f2eee5').toDataURL()})`;
  defs();
  buildSelect();
  if (params.has('select')) showSelect();
  else showLanding();
}

// ---- svg helpers -----------------------------------------------------------------------
function el(tag, attrs = {}, text) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
}

// Hatch patterns (one per city colour) for the colour-pencil fill.
function defs() {
  const svg = document.getElementById('pencil-defs'), d = svg.querySelector('defs');
  COLOURS.forEach((c, i) => {
    const p = el('pattern', { id: `hatch${i}`, width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: `rotate(${-38 + i * 7})` });
    p.append(el('rect', { width: 5, height: 5, fill: c, opacity: 0.32 }), el('line', { x1: 1.2, y1: 0, x2: 1.2, y2: 5, stroke: c, 'stroke-width': 2.3, opacity: 0.95 }));
    d.append(p);
  });
}

// ---- landing ---------------------------------------------------------------------------
async function showLanding() {
  const landing = document.getElementById('landing');
  landing.hidden = false;
  await drawTitle(landing.querySelector('.title'));
  landing.classList.add('ready');
  const enter = landing.querySelector('.enter');
  enter.addEventListener('click', async () => {
    landing.classList.add('leaving');
    await wait(520);
    landing.hidden = true;
    history.pushState({}, '', '?select');
    showSelect();
  }, { once: true });
  // Focus once the button has drawn itself in.
  setTimeout(() => enter.focus({ preventScroll: true }), reduced ? 0 : 2600);
}

// "Daylines" written letter by letter: a pencil outline traces each glyph,
// then colour-pencil hatching fills it in, cycling through the four cities'
// colours. Four coloured strokes underline it at the end.
async function drawTitle(svg) {
  try { await document.fonts.load('700 150px Caveat'); } catch { /* fall back to the system hand */ }
  const word = 'Daylines', size = 150;
  const probe = el('text', { x: 0, y: size, class: 't-probe' }, word);
  svg.append(probe);
  const xs = [...word].map((_, i) => probe.getStartPositionOfChar(i).x);
  const w = probe.getComputedTextLength();
  probe.remove();
  svg.setAttribute('viewBox', `-16 18 ${w + 32} ${size + 34}`);
  const g = el('g', { filter: 'url(#pencil)' });
  // Some glyphs (the y) are built from overlapping strokes, so a plain
  // outline would ink their inner crossings too. Each outline is drawn twice
  // as thick and masked by its own letter's fill, so only the outer edge shows.
  const defs = el('defs', {});
  svg.append(defs);
  [...word].forEach((ch, i) => {
    const d = 0.2 + i * 0.16, box = { x: -60, y: -60, width: w + 240, height: size + 240 };
    const mask = el('mask', { id: `tmask${i}`, maskUnits: 'userSpaceOnUse', ...box });
    mask.append(el('rect', { ...box, fill: '#fff' }), el('text', { x: xs[i], y: size, fill: '#000' }, ch));
    defs.append(mask);
    g.append(
      el('text', { x: xs[i], y: size, class: 't-fill', fill: `url(#hatch${i % 4})`, style: `--d:${d + 0.5}s` }, ch),
      el('text', { x: xs[i], y: size, class: 't-line', mask: `url(#tmask${i})`, style: `--d:${d}s` }, ch),
    );
  });
  // Underline: four short coloured strokes, one per city.
  const y = size + 36, seg = w / 4;
  COLOURS.forEach((c, i) => {
    const x0 = i * seg + 4, x1 = (i + 1) * seg - 6, wob = i % 2 ? 2 : -2;
    g.append(el('path', {
      d: `M${x0} ${y + wob * 0.5} C${x0 + seg * 0.35} ${y - wob} ${x1 - seg * 0.35} ${y + wob} ${x1} ${y - wob * 0.3}`,
      pathLength: 1, class: 'stroke', style: `stroke:${c};--d:${1.7 + i * 0.14}s;--t:.35s`,
    }));
  });
  svg.append(g);
}

// ---- city select -----------------------------------------------------------------------
function buildSelect() {
  const row = document.querySelector('#select .cities');
  CITIES.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'city-card' + (c.open ? '' : ' soon');
    b.dataset.city = c.id;
    b.style.setProperty('--c', c.colour);
    if (!c.open) b.setAttribute('aria-disabled', 'true');
    b.setAttribute('aria-label', c.open ? `Open ${c.name}` : `${c.name}, still being drawn`);
    const svg = el('svg', { viewBox: '0 0 200 140', class: 'sketch', 'aria-hidden': 'true' });
    const g = el('g', { filter: 'url(#pencil)' });
    c.washes.forEach((w, k) => g.append(el('path', { d: w.d, class: 'wash', fill: w.fill ?? c.colour, style: `--o:${w.o ?? 0.4};--d:${0.9 + k * 0.08}s` })));
    c.lines().forEach((d, k) => g.append(el('path', { d, pathLength: 1, class: 'stroke', style: `--d:${k * 0.045}s` })));
    svg.append(g);
    b.append(svg);
    const name = document.createElement('span'); name.className = 'name'; name.textContent = c.name;
    const note = document.createElement('span'); note.className = 'note'; note.textContent = c.open ? 'step in →' : 'still sketching…';
    b.append(name, note);
    b.style.setProperty('--i', i);
    // Hover: a little wiggle and the sketch redraws itself.
    b.addEventListener('pointerenter', () => redraw(b));
    b.addEventListener('click', () => (c.open ? enterCity(b, c.id) : nope(b)));
    row.append(b);
  });
}

function showSelect() {
  const sel = document.getElementById('select');
  sel.hidden = false;
  requestAnimationFrame(() => sel.classList.add('drawn'));
}

// Hover redraw: alternate between two identical animations (rd-a / rd-b)
// and never drop the class, so the redraw plays exactly once per hover and
// the card never falls back to (and replays) its first draw-in.
function redraw(card) {
  if (reduced) return;
  const now = performance.now();
  if (now - (card._redrawAt ?? -1e9) < 1100) return;   // still redrawing
  card._redrawAt = now;
  const next = card.classList.contains('rd-a') ? 'rd-b' : 'rd-a';
  card.classList.remove('rd-a', 'rd-b');
  card.classList.add(next);
}

function nope(card) {
  card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
}

async function enterCity(card, id) {
  const sel = document.getElementById('select');
  if (sel.classList.contains('leaving')) return;
  card.classList.add('chosen');
  sel.classList.add('leaving');
  // Start fetching the engine while the select fades.
  for (const href of ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', './js/main.js']) {
    const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = href; document.head.append(l);
  }
  await wait(700);
  history.pushState({}, '', `?city=${id}`);
  sel.hidden = true;
  document.body.style.backgroundImage = '';
  root.classList.add('city');
  await import('./main.js');
}

// ---- the skyline sketches ----------------------------------------------------------------
// Plan in a 200 x 140 box, ground around y = 111. Lines are drawn with a
// wobbly pencil filter, so the coordinates can stay simple.
const GROUND = 'M8 112 C60 110.5 140 113 192 111';
const waves = (x, y, n, w = 7) => `M${x} ${y}` + ` q${w} -4 ${w * 2} 0`.repeat(1) + ` t${w * 2} 0`.repeat(n - 1);
const arches = (x0, x1, y, step, h = 6, w = 4) => {
  let d = '';
  for (let x = x0; x <= x1; x += step) d += `M${x} ${y} L${x} ${y - h + w / 2} C${x} ${y - h - 1} ${x + w} ${y - h - 1} ${x + w} ${y - h + w / 2} L${x + w} ${y} `;
  return d;
};
const rows = (x0, x1, y0, y1, dx, dy, w = 4, h = 4) => {
  let d = '';
  for (let y = y0; y <= y1; y += dy) for (let x = x0; x <= x1; x += dx) d += `M${x} ${y} h${w} v${h} h${-w} Z `;
  return d;
};

const CITIES = [
  {
    id: 'mumbai', name: 'Mumbai', colour: COLOURS[0], open: true,
    washes: [
      { d: `${GROUND} L192 134 L8 134 Z`, o: 0.42 },
      { d: 'M152 111 L152.5 34 L174 33.5 L174 111 Z', o: 0.28 },
      { d: 'M24 111 L24.5 50 L44 49.5 L44 111 Z', o: 0.2 },
      { d: 'M60 111 L60.5 64 L139.5 63.5 L140 111 Z M62 57 L62 45 L72 45 L72 57 Z M128 57 L128 45 L138 45 L138 57 Z M90 57 C90 41 110 41 110 57 Z', fill: '#e9c98f', o: 0.6 },
    ],
    lines: () => [
      GROUND,
      'M24 111 L24.5 50 L44 49.5 L44 111', 'M30 58 L38 58 M30 68 L38 68 M30 78 L38 78 M30 88 L38 88 M30 98 L38 98',
      'M152 111 L152.5 34 L174 33.5 L174 111', 'M158 44 L168 44 M158 54 L168 54 M158 64 L168 64 M158 74 L168 74 M158 84 L168 84 M158 94 L168 94',
      'M60 111 L60.5 64 L139.5 63.5 L140 111',
      'M57 64 L143 63.6 M58 64 L58 57 L142 56.6 L142.5 64',
      'M85 111 L85 86 C85 72 115 72 115 86 L115 111',
      'M66 100 L66 80 C66 74 76 74 76 80 L76 100 M124 100 L124 80 C124 74 134 74 134 80 L134 100',
      'M62 57 L62 45 L72 45 L72 57 M128 57 L128 45 L138 45 L138 57',
      'M62 45 C62.5 37 71.5 37 72 45 M128 45 C128.5 37 137.5 37 138 45',
      'M90 57 C90 41 110 41 110 57 M100 43 L100 37',
      waves(14, 122, 3), waves(88, 128, 4), waves(150, 120, 2, 6),
      'M84 22 q5 -5 9 0 q4 -5 9 0', 'M118 30 q3 -3 6 0 q3 -3 6 0',
    ],
  },
  {
    id: 'jaipur', name: 'Jaipur', colour: COLOURS[1], open: true,
    washes: [
      { d: 'M44 111 L44 76 L58 76 L58 62 L72 62 L72 48 L86 48 L86 34 L114 34 L114 48 L128 48 L128 62 L142 62 L142 76 L156 76 L156 111 Z', o: 0.45 },
      { d: 'M168 30 L176 22 L184 30 L176 38 Z', fill: '#e0a91c', o: 0.75 },
    ],
    lines: () => [
      GROUND,
      'M44 111 L44 76 L58 76 L58 62 L72 62 L72 48 L86 48 L86 34 L114 34 L114 48 L128 48 L128 62 L142 62 L142 76 L156 76 L156 111',
      'M47 76 C47 70 55 70 55 76 M61 62 C61 56 69 56 69 62 M75 48 C75 42 83 42 83 48 M89 34 C89 26 98 26 98 34 M102 34 C102 26 111 26 111 34 M117 48 C117 42 125 42 125 48 M131 62 C131 56 139 56 139 62 M145 76 C145 70 153 70 153 76',
      'M93.5 27 L93.5 22 M106.5 27 L106.5 22',
      'M46 86 L154 86 M46 98 L154 98 M60 72 L140 72 M74 58 L126 58 M88 44 L112 44',
      arches(50, 146, 95, 9), arches(64, 132, 70, 9), arches(78, 118, 56, 9), arches(92, 104, 42, 9),
      'M92 111 L92 104 C92 99 108 99 108 104 L108 111',
      'M168 30 L176 22 L184 30 L176 38 Z', 'M176 38 q-5 9 1 17 q6 8 -2 17',
      'M24 40 q4 -4 8 0 q4 -4 8 0',
    ],
  },
  {
    id: 'kolkata', name: 'Kolkata', colour: COLOURS[2], open: true,
    washes: [
      { d: 'M100 44 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0', o: 0.55 },
      { d: 'M6 108 L194 108 L194 134 L6 134 Z', fill: '#8fa9b8', o: 0.4 },
      { d: 'M84 100 L84 93 L88 89 L100 89 L104 93 L104 100 Z', o: 0.95 },
    ],
    lines: () => [
      'M6 108 C60 107 140 109 194 107.5',
      'M8 100 L192 100 M8 104 L192 104',
      'M56 104 L57 38 M66 104 L66 38 M134 104 L134 38 M144 104 L143 38',
      'M54 38 L68 38 M132 38 L146 38',
      'M8 86 L56.5 38 M66 41 C86 63 114 63 134 41 M143.5 38 L192 86',
      'M16 100 L22 78 L30 100 L38 64 L46 100 L52 46',
      'M70 100 L76 48 L84 100 L92 57 L100 100 L108 57 L116 100 L124 48 L130 100',
      'M148 46 L154 100 L162 64 L170 100 L178 78 L184 100',
      'M84 100 L84 93 L88 89 L100 89 L104 93 L104 100',
      waves(14, 118, 3), waves(110, 124, 4), 'M30 128 L52 128 L48 132 L34 132 Z M41 128 L41 118 L48 126',
    ],
  },
  {
    id: 'bengaluru', name: 'Bengaluru', colour: COLOURS[3], open: true,
    washes: [
      { d: 'M16 96 C4 96 4 78 12 76 C14 66 26 68 26 76 C32 80 30 96 16 96 Z', o: 0.6 },
      { d: 'M184 96 C172 96 172 78 180 76 C182 66 194 68 194 76 C200 80 198 96 184 96 Z', o: 0.6 },
      { d: 'M86 46 C86 26 114 26 114 46 Z', fill: '#b9b3aa', o: 0.45 },
      { d: 'M34 111 L34 76 L166 76 L166 111 Z', fill: '#e9e2cf', o: 0.8 },
    ],
    lines: () => [
      GROUND,
      'M34 111 L34 76 L166 76 L166 111', 'M30 76 L170 76 M32 76 L32 72 L168 72 L168 76',
      'M78 72 L78 58 L122 58 L122 72', 'M74 58 L100 46 L126 58 L74 58',
      'M86 46 C86 26 114 26 114 46 M100 28 L100 18 M97 20 L103 20',
      'M40 72 C40 64 50 64 50 72 M150 72 C150 64 160 64 160 72',
      'M84 76 L84 104 M92 76 L92 104 M100 76 L100 104 M108 76 L108 104 M116 76 L116 104',
      'M76 111 L124 111 M78 107.5 L122 107.5 M80 104 L120 104',
      rows(40, 70, 82, 98, 8, 9), rows(128, 158, 82, 98, 8, 9),
      'M16 111 L16 94 M16 96 C4 96 4 78 12 76 C14 66 26 68 26 76 C32 80 30 96 16 96',
      'M184 111 L184 94 M184 96 C172 96 172 78 180 76 C182 66 194 68 194 76 C200 80 198 96 184 96',
    ],
  },
];

// ---- go --------------------------------------------------------------------------------
if (root.classList.contains('city')) import('./main.js');
else start();

// Browser back/forward between the landing, the select and a city: reload.
addEventListener('popstate', () => location.reload());
