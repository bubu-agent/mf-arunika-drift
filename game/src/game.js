// ARUNIKA DRIFT — a 2D survey-console space exploration game.
// Fly the SV Arunika across the Shattered Deep: scan and harvest 11 orbiting
// worlds, recover 4 lost Chart Fragments, dodge drift pirates, and light the
// Far Beacon. Canvas renders the sector; the DOM is the ship's console.

const TAU = Math.PI * 2;
const WORLD_R = 1600;               // playable radius around the star
const DAY_SECONDS = 20;             // one expedition day, in real seconds
const MAX_DAYS = 160;
const SCAN_TIME = 3.0;
const RECOVER_TIME = 2.0;
const BEACON_TIME = 3.0;

const BIOMES = {
  ocean:   { label: 'Ocean',    sky: ['#7fd4e8', '#2b7fb8', '#144a75'], spot: '#bdeef7' },
  ice:     { label: 'Ice',      sky: ['#eef7ff', '#a9cbe8', '#5f87ad'], spot: '#ffffff' },
  desert:  { label: 'Desert',   sky: ['#f2c98a', '#cf8f4e', '#8a5427'], spot: '#ffe3ae' },
  gas:     { label: 'Gas giant', sky: ['#e8c07a', '#b57e3e', '#6e4517'], spot: '#ffedb8' },
  violet:  { label: 'Fungal',   sky: ['#c99ae8', '#7d4fa3', '#3f2260'], spot: '#e9ccff' },
  lava:    { label: 'Lava',     sky: ['#5a1710', '#93290f', '#ffb347'], spot: '#ffcf7a' },
  rocky:   { label: 'Rocky',    sky: ['#b8b0a4', '#7a7268', '#453f38'], spot: '#e5ded2' },
  verdant: { label: 'Verdant',  sky: ['#8fe3a0', '#3f9e5f', '#14532d'], spot: '#d2ffd9' },
};

// name, biome, orbit radius (game units — real AU order, compressed spacing),
// body radius, fragment?, yields {ice, crystal, alloy, bio}, science,
// then REAL catalog data: AU, period, size, equilibrium temperature, kind, fact.
// Values: NASA Exoplanet Archive / discovery papers (see README table).
const WORLD_DEFS = [
  ['GJ 1214 b', 'ocean', 392, 52, false, { ice: 26, crystal: 4, alloy: 1, bio: 8 }, 130,
    '0.0145', '1.58 d', '2.74 R\u2295 sub-Neptune', '547 K', 'Sub-Neptune', 'a water-rich world under thick haze, 48 ly away', 'GJ 1214 · red dwarf', '48 ly', '2009 · transit (MEarth)', '8.2 M\u2295', '\u22481.1 g', 'A sub-Neptune that may be a true water world. JWST found its skies so hazy the surface stays hidden \u2014 it may be wrapped in a steamy water atmosphere.'],
  ['Kepler-10b', 'lava', 411, 44, true, { ice: 0, crystal: 10, alloy: 26, bio: 0 }, 170,
    '0.0167', '0.84 d', '1.47 R\u2295 rocky', '2,169 K', 'Lava world', 'the first rocky exoplanet found \u2014 its dayside is a lava ocean', 'Kepler-10 · Sun-like star', '607 ly', '2011 · transit (Kepler)', '3.2 M\u2295', '\u22481.5 g', 'The first confirmed rocky exoplanet. It whips around its star in 20 hours, and its dayside is hot enough to melt rock \u2014 an ocean of lava under a permanent noon.'],
  ['TRAPPIST-1e', 'verdant', 488, 40, false, { ice: 10, crystal: 3, alloy: 4, bio: 24 }, 160,
    '0.0293', '6.10 d', '0.92 R\u2295 Earth-size', '251 K', 'Habitable zone', 'the most Earth-like of the seven TRAPPIST-1 worlds, likely rocky with a compact atmosphere', 'TRAPPIST-1 · ultracool dwarf', '39 ly', '2017 · transit', '0.69 M\u2295', '0.82 g', 'The most Earth-like of the seven TRAPPIST-1 worlds: rocky, Earth-size, squarely in the habitable zone \u2014 and a prime JWST target in the hunt for an atmosphere.'],
  ['HD 189733 b', 'gas', 497, 74, false, { ice: 0, crystal: 8, alloy: 0, bio: 4 }, 150,
    '0.0313', '2.22 d', '1.14 R\u2643 hot Jupiter', '1,200 K', 'Hot Jupiter', 'deep blue, with molten glass raining sideways in 8,700 km/h winds', ['#4a7fc9', '#2c4f86', '#7fa8dd'], 'HD 189733 A · K dwarf', '64.5 ly', '2005 · transit', '1.13 M\u2643', '\u22482.2 g', 'The best-studied hot Jupiter in the sky. Its sunset is deep blue, its winds reach 8,700 km/h, and molten glass rains sideways through the haze.'],
  ['Proxima Centauri b', 'rocky', 559, 42, true, { ice: 12, crystal: 5, alloy: 6, bio: 20 }, 180,
    '0.0486', '11.19 d', '\u22651.07 M\u2295', '234 K', 'Habitable zone', 'the nearest exoplanet to Earth \u2014 4.25 ly \u2014 battered by its red dwarf\u2019s flares', 'Proxima Centauri · red dwarf', '4.25 ly', '2016 · radial velocity (ESO)', '\u22651.07 M\u2295', 'not measured', 'The closest exoplanet to Earth, sitting in its star\u2019s habitable zone \u2014 close enough that interstellar probe concepts already dream of visiting it.'],
  ['51 Pegasi b', 'gas', 571, 80, false, { ice: 0, crystal: 6, alloy: 0, bio: 2 }, 140,
    '0.0527', '4.23 d', '0.46 M\u2643 hot Jupiter', '1,250 K', 'Hot Jupiter', 'the first exoplanet found around a Sun-like star (1995, Nobel Prize 2019)', '51 Pegasi · Sun-like star', '50.9 ly', '1995 · radial velocity', '0.46 M\u2643', 'not measured', 'The first exoplanet ever found around a Sun-like star \u2014 a hot Jupiter where theory said none could exist. Its discovery won the 2019 Nobel Prize in Physics.'],
  ['Kepler-138 d', 'ocean', 706, 50, false, { ice: 30, crystal: 5, alloy: 2, bio: 18 }, 175,
    '0.1288', '23.09 d', '1.51 R\u2295 ocean world', '345 K', 'Ocean world', 'a global ocean world \u2014 water may be a large share of its whole mass (218 ly)', 'Kepler-138 · red dwarf', '218 ly', '2014 · transit (Kepler)', '2.1 M\u2295', '0.92 g', 'A global ocean world. Hubble and Spitzer data point to a deep water layer \u2014 water may account for a large share of the entire planet\u2019s mass.'],
  ['Kepler-186f', 'verdant', 943, 44, false, { ice: 14, crystal: 4, alloy: 3, bio: 22 }, 185,
    '0.432', '130 d', '1.17 R\u2295 Earth-size', '208 K', 'Habitable zone', 'the first Earth-size planet found in another star\u2019s habitable zone', 'Kepler-186 · red dwarf', '\u2248580 ly', '2014 · transit (Kepler)', 'not measured (\u22481.4 M\u2295 est.)', 'not measured', 'The first Earth-size planet found in another star\u2019s habitable zone. Its dim red sun would hang like a permanent red noon in its sky.'],
  ['Kepler-16b', 'desert', 1077, 62, true, { ice: 16, crystal: 12, alloy: 8, bio: 0 }, 190,
    '0.705', '229 d', '0.75 R\u2643 circumbinary', '200 K', 'Two suns', 'it orbits two stars \u2014 its sunsets are double, a real Tatooine', 'Kepler-16 A+B · two stars', '\u2248245 ly', '2011 · transit (Kepler)', '0.33 M\u2643', '\u22481.5 g', 'A Saturn-size world orbiting two suns. Stand on it and the sunset is double \u2014 a real Tatooine, found by watching two stars eclipse each other.'],
  ['Kepler-452b', 'verdant', 1218, 44, false, { ice: 10, crystal: 7, alloy: 5, bio: 28 }, 200,
    '1.046', '385 d', '1.63 R\u2295 super-Earth', '265 K', 'Habitable zone', 'Earth\u2019s older cousin \u2014 1,400 ly away, around a star 1.5 billion years older than the Sun', 'Kepler-452 · Sun-like star', '\u22481,400 ly', '2015 · transit (Kepler)', 'not measured (\u22485 M\u2295 est.)', 'not measured', 'Earth\u2019s older cousin: a super-Earth in the habitable zone of a near-twin of our Sun, in a system about 1.5 billion years older than our own.'],
  ['OGLE-2016-BLG-1195Lb', 'ice', 1330, 38, true, { ice: 38, crystal: 6, alloy: 2, bio: 0 }, 195,
    '1.16', '\u22481,634 d (est.)', '1.43 M\u2295 ice Earth', 'deep freeze', 'Ice world', 'an Earth-mass ice planet found by microlensing, 12,750 ly away around an ultracool dwarf', 'OGLE-2016-BLG-1195L · ultracool dwarf', '12,750 ly', '2017 · microlensing (OGLE + Spitzer)', '1.43 M\u2295', '\u22481.17 g', 'An Earth-mass ice planet found by microlensing \u2014 its star\u2019s gravity briefly magnified a background star and betrayed it. A frozen world far beyond its snow line.'],
];

const state = {
  started: false,
  over: false,
  won: false,
  day: 1,
  dayClock: 0,
  score: 0,
  science: 0,
  credits: 120,
  fragments: 0,
  fuel: 88,
  o2: 92,
  hull: 100,
  scanTarget: null,
  scanProgress: 0,
  recoverProgress: 0,
  beaconProgress: 0,
  pulseCooldown: 0,
  bannerUntil: 0,
  sound: true,
  chartOpen: false,
  zoom: 1750,
  frozen: false,
  keys: {},
};

const NEBULAE = [
  { x: -900, y: -700, r: 1150, c: '109,64,168' },
  { x: 1300, y: 500, r: 1000, c: '24,92,116' },
  { x: 300, y: 1500, r: 900, c: '64,44,128' },
  { x: -1600, y: 900, r: 850, c: '16,74,94' },
];

const ship = { x: 0, y: 300, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false };
const camera = { x: 0, y: 0 };

const worlds = WORLD_DEFS.map((d, i) => ({
  name: d[0], biome: d[1], orbitR: d[2], radius: d[3], hasFragment: d[4],
  yields: d[5], scienceValue: d[6],
  au: d[7], period: d[8], size: d[9], temp: d[10], kind: d[11], fact: d[12],
  tintSky: Array.isArray(d[13]) ? d[13] : null,
  host: d[Array.isArray(d[13]) ? 14 : 13], ly: d[Array.isArray(d[13]) ? 15 : 14],
  disc: d[Array.isArray(d[13]) ? 16 : 15], mass: d[Array.isArray(d[13]) ? 17 : 16],
  grav: d[Array.isArray(d[13]) ? 18 : 17], desc: d[Array.isArray(d[13]) ? 19 : 18],
  angle: (i / WORLD_DEFS.length) * TAU + i * 1.37,
  speed: 0.055 / Math.sqrt(d[2] / 442),
  x: 0, y: 0,
  scanned: false, harvested: false, fragmentTaken: false,
}));;




// The dwarf belt: minor bodies between the majors — not part of the 11-world
// chart, but they fill the Deep and carry their own names on the console.
const MINOR_DEFS = [
  ['TRAPPIST-1b', 'rocky', 370, 19], ['Kepler-42b', 'lava', 396, 15], ['Kepler-42c', 'rocky', 424, 16],
  ['TRAPPIST-1d', 'rocky', 470, 17], ['Kepler-42d', 'desert', 530, 15], ['TRAPPIST-1f', 'ice', 590, 20],
  ['TRAPPIST-1g', 'ocean', 640, 21], ['Kepler-62c', 'desert', 668, 14], ['Kepler-11b', 'ocean', 724, 18],
  ['Kepler-37b', 'rocky', 762, 13],
];
const minors = MINOR_DEFS.map((d, i) => ({
  name: d[0], biome: d[1], orbitR: d[2], radius: d[3],
  angle: (i / MINOR_DEFS.length) * TAU + i * 2.13,
  speed: 0.055 / Math.sqrt(d[2] / 442),
  x: 0, y: 0,
}));

worlds.find(w => w.name === 'Kepler-16b').rings = true;
const beacon = { x: 0, y: 0, angle: 0, lit: false };
const pirates = [
  { x: 900, y: -700, vx: 0, vy: 0, stun: 0 },
  { x: -1500, y: 1200, vx: 0, vy: 0, stun: 0 },
];
const particles = [];
const stars = [];
for (let i = 0; i < 650; i++) {
  stars.push({ x: (Math.random() - 0.5) * 6400, y: (Math.random() - 0.5) * 6400, r: Math.random() * 1.6 + 0.4, p: Math.random() * 0.5 + 0.15 });
}
const asteroids = [];
for (let i = 0; i < 170; i++) {
  const a = Math.random() * TAU, r = 200 + Math.random() * 1900;
  asteroids.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, s: 4 + Math.random() * 13, rot: Math.random() * TAU });
}

// ---------- tiny synth ----------
let audioCtx = null;
function beep(freq, dur = 0.08, type = 'sine', gain = 0.04) {
  if (!state.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* audio is decoration only */ }
}

// ---------- discovery log ----------
const logEl = document.getElementById('log-entries');
function log(html) {
  const div = document.createElement('div');
  div.className = 'entry';
  div.innerHTML = `<span class="d">DAY ${Math.floor(state.day)}</span> · ${html}`;
  logEl.prepend(div);
  while (logEl.children.length > 3) logEl.lastChild.remove();
}

function banner(title, sub, seconds = 4.5) {
  document.getElementById('banner-title').textContent = title;
  document.getElementById('banner-sub').textContent = sub;
  document.getElementById('banner').classList.remove('hidden');
  state.bannerUntil = performance.now() + seconds * 1000;
}

// ---------- world helpers ----------
function worldPos(w, t) {
  const a = w.angle + t * w.speed * 0.016;
  return { x: Math.cos(a) * w.orbitR, y: Math.sin(a) * w.orbitR, a };
}
function sectorOf(w) { return w.orbitR < 640 ? 1 : w.orbitR < 1000 ? 2 : 3; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function nearestWorld() {
  let best = null, bd = Infinity;
  for (const w of worlds) {
    const d = dist(ship.x, ship.y, w.x, w.y);
    if (d < bd) { bd = d; best = w; }
  }
  return { world: best, d: bd };
}
function scanRange(w) { return w.radius + 210; }
function chartedCount() { return worlds.filter(w => w.scanned).length; }

// ---------- actions ----------
function completeScan(w) {
  w.scanned = true;
  state.science += w.scienceValue;
  state.score += 150 + w.scienceValue;
  beep(880, 0.12, 'sine', 0.05); setTimeout(() => beep(1320, 0.14), 90);
  log(`World charted: <b>${w.name}</b> — ${BIOMES[w.biome].label} world. +${w.scienceValue} science.`);
  if (w.hasFragment && !w.fragmentTaken) {
    banner('✦ FRAGMENT SIGNAL DETECTED — ' + w.name.toUpperCase(),
      `${BIOMES[w.biome].label} world — hold E alongside to recover Chart Fragment ${state.fragments + 1} of 4.`);
  } else {
    banner('◎ WORLD CHARTED — ' + w.name.toUpperCase(),
      `${chartedCount()} of 11 worlds on the chart. Harvest with F while in range.`);
  }
}

function recoverFragment(w) {
  w.fragmentTaken = true;
  state.fragments += 1;
  state.score += 500;
  beep(660, 0.1); setTimeout(() => beep(990, 0.16), 100);
  log(`<span class="gold">Chart Fragment ${state.fragments}/4 recovered</span> at <b>${w.name}</b>.`);
  if (state.fragments >= 4) {
    banner('✦ ALL FRAGMENTS RECOVERED', 'The Far Beacon beyond Kepler-452b is awake — fly to the beacon and hold E to light it.');
    log('<span class="gold">All fragments aboard.</span> The Far Beacon waits beyond Kepler-452b.');
  } else {
    banner(`✦ CHART FRAGMENT ${state.fragments} OF 4 RECOVERED`, `${4 - state.fragments} signal${4 - state.fragments > 1 ? 's' : ''} still broadcasting in the Deep.`);
  }
}

function harvest(w) {
  w.harvested = true;
  const y = w.yields;
  state.fuel = Math.min(100, state.fuel + y.ice * 0.9);
  state.o2 = Math.min(100, state.o2 + y.bio * 0.8);
  state.hull = Math.min(100, state.hull + y.alloy * 0.35);
  state.credits += y.crystal * 9;
  state.score += 120;
  beep(520, 0.1, 'triangle');
  log(`Harvested <b>${w.name}</b>: ice +${y.ice}, crystal +${y.crystal} (${y.crystal * 9} cr), alloy +${y.alloy}, bio +${y.bio}.`);
  banner('⛏ HARVEST COMPLETE — ' + w.name.toUpperCase(), 'Ice to fuel, bio-mass to oxygen, alloy to the hull, crystal to the purse.');
}

function firePulse() {
  if (state.pulseCooldown > 0 || state.fuel < 4) return;
  state.fuel -= 4;
  state.pulseCooldown = 5;
  beep(180, 0.25, 'sawtooth', 0.05);
  for (const p of pirates) {
    if (dist(ship.x, ship.y, p.x, p.y) < 460) {
      p.stun = 6;
      const a = Math.atan2(p.y - ship.y, p.x - ship.x);
      p.vx = Math.cos(a) * 320; p.vy = Math.sin(a) * 320;
    }
  }
  for (let i = 0; i < 26; i++) particles.push({ x: ship.x, y: ship.y, a: (i / 26) * TAU, life: 0.5, kind: 'pulse' });
  log('Pulse array fired — pirates scattered.');
}

function endGame(wonGame) {
  state.over = true;
  state.won = wonGame;
  document.getElementById('end-title').innerHTML = wonGame
    ? '<span class="star">✦</span> THE FAR BEACON BURNS'
    : '<span class="star">✦</span> THE WINDOW CLOSES';
  document.getElementById('end-sub').textContent = wonGame
    ? 'FINAL TRANSMISSION · LEGENDARY CARTOGRAPHER'
    : 'FINAL TRANSMISSION · THE DEEP KEEPS ITS CHART';
  document.getElementById('end-text').textContent = wonGame
    ? 'All four Chart Fragments recovered. The beacon is lit, the Deep is charted, and the fleet has its road home.'
    : 'The survey window closed over the Shattered Deep. What you charted still sails home with you.';
  document.getElementById('end-score').textContent = Math.floor(state.score).toLocaleString('en-US');
  document.getElementById('end-worlds').textContent = `${chartedCount()}/11`;
  document.getElementById('end-days').textContent = Math.floor(state.day);
  document.getElementById('end-science').textContent = state.science.toLocaleString('en-US');
  showModal('end-modal');
  beep(wonGame ? 1046 : 220, 0.4, 'sine', 0.06);
}

// ---------- update ----------
let simT = 0;
function update(dt) {
  if (!state.started || state.over || state.chartOpen) return;
  simT += dt;

  for (const w of worlds) { const p = worldPos(w, simT); w.x = p.x; w.y = p.y; }
  for (const m of minors) { const p = worldPos(m, simT); m.x = p.x; m.y = p.y; }
  const ba = 4.42 + simT * 0.004;
  beacon.x = Math.cos(ba) * 1470; beacon.y = Math.sin(ba) * 1470;

  // flight
  const k = state.keys;
  ship.thrusting = false;
  let ax = 0, ay = 0;
  if (k['KeyA'] || k['ArrowLeft']) ax -= 1;
  if (k['KeyD'] || k['ArrowRight']) ax += 1;
  if (k['KeyW'] || k['ArrowUp']) ay -= 1;
  if (k['KeyS'] || k['ArrowDown']) ay += 1;
  const mag = Math.hypot(ax, ay);
  if (mag > 0 && state.fuel > 0) {
    const boost = (k['ShiftLeft'] || k['ShiftRight']) ? 2.1 : 1;
    ax = ax / mag * 260 * boost; ay = ay / mag * 260 * boost;
    ship.vx += ax * dt; ship.vy += ay * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.thrusting = true;
    state.fuel = Math.max(0, state.fuel - dt * (boost > 1 ? 2.6 : 1.1));
    if (Math.random() < 0.6) particles.push({ x: ship.x - Math.cos(ship.angle) * 14, y: ship.y - Math.sin(ship.angle) * 14, a: ship.angle + Math.PI + (Math.random() - 0.5) * 0.7, life: 0.4, kind: 'thrust' });
  }
  if (k['Space']) { ship.vx *= Math.pow(0.02, dt); ship.vy *= Math.pow(0.02, dt); }
  ship.vx *= Math.pow(0.55, dt); ship.vy *= Math.pow(0.55, dt);
  ship.x += ship.vx * dt; ship.y += ship.vy * dt;
  const rr = Math.hypot(ship.x, ship.y);
  if (rr > WORLD_R + 260) { ship.x *= (WORLD_R + 260) / rr; ship.y *= (WORLD_R + 260) / rr; }

  // life support & clock
  state.o2 = Math.max(0, state.o2 - dt * 0.55);
  state.dayClock += dt;
  if (state.dayClock >= DAY_SECONDS) {
    state.dayClock = 0; state.day += 1;
    state.score += 10;
    if (state.day > MAX_DAYS) return endGame(false);
  }
  if (state.o2 <= 0 || state.hull <= 0) return endGame(false);
  if (state.pulseCooldown > 0) state.pulseCooldown -= dt;

  // pirates
  for (const p of pirates) {
    if (p.stun > 0) { p.stun -= dt; }
    else {
      const d = dist(ship.x, ship.y, p.x, p.y);
      if (d < 620 && d > 40) {
        const a = Math.atan2(ship.y - p.y, ship.x - p.x);
        p.vx += Math.cos(a) * 130 * dt; p.vy += Math.sin(a) * 130 * dt;
      }
      if (d <= 44) {
        state.hull = Math.max(0, state.hull - dt * 6);
        if (Math.random() < dt * 2) log('<b class="gold">Pirate alongside!</b> Hull taking fire — pulse with Q or burn away.');
      }
    }
    p.vx *= Math.pow(0.4, dt); p.vy *= Math.pow(0.4, dt);
    p.x += p.vx * dt; p.y += p.vy * dt;
  }

  // interactions
  const { world: nw, d: nd } = nearestWorld();
  const inScan = nw && nd < scanRange(nw);
  if (k['KeyE'] && inScan && !nw.scanned) {
    state.scanTarget = nw; state.scanProgress += dt / SCAN_TIME;
    if (state.scanProgress >= 1) { state.scanProgress = 0; completeScan(nw); }
  } else if (k['KeyE'] && inScan && nw.scanned && nw.hasFragment && !nw.fragmentTaken) {
    state.recoverProgress += dt / RECOVER_TIME;
    if (state.recoverProgress >= 1) { state.recoverProgress = 0; recoverFragment(nw); }
  } else { state.scanProgress = Math.max(0, state.scanProgress - dt * 2); state.recoverProgress = Math.max(0, state.recoverProgress - dt * 2); }

  if (k['KeyF'] && inScan && nw.scanned && !nw.harvested) harvest(nw);
  if (k['KeyQ']) firePulse();

  // beacon
  if (state.fragments >= 4 && dist(ship.x, ship.y, beacon.x, beacon.y) < 190) {
    if (k['KeyE']) {
      state.beaconProgress += dt / BEACON_TIME;
      if (state.beaconProgress >= 1) { beacon.lit = true; state.score += 1500; return endGame(true); }
    } else state.beaconProgress = Math.max(0, state.beaconProgress - dt * 2);
  }

  // particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    if (p.kind === 'thrust') { p.x += Math.cos(p.a) * 60 * dt; p.y += Math.sin(p.a) * 60 * dt; }
  }

  camera.x += (ship.x - camera.x) * Math.min(1, dt * 4);
  camera.y += (ship.y - camera.y) * Math.min(1, dt * 4);
  if (performance.now() > state.bannerUntil) document.getElementById('banner').classList.add('hidden');
}

// ---------- rendering ----------
const cv = document.getElementById('space');
const ctx = cv.getContext('2d');
function resize() { cv.width = innerWidth; cv.height = innerHeight; }
addEventListener('resize', resize); resize();

function drawPlanetShape(c, w, x, y, r) {
  const b = BIOMES[w.biome];
  const sky = w.tintSky || b.sky;
  // light comes from the star at the world origin
  const ll = Math.hypot(w.x, w.y) || 1;
  const lx = -w.x / ll, ly = -w.y / ll;
  const la = Math.atan2(ly, lx);

  // atmosphere halo
  c.save();
  c.beginPath(); c.arc(x, y, r * 1.12, 0, TAU);
  c.strokeStyle = sky[0]; c.globalAlpha = 0.16; c.lineWidth = r * 0.16;
  c.shadowColor = sky[0]; c.shadowBlur = 14; c.stroke();
  c.restore();

  // ring system, back half
  if (w.rings) {
    c.save();
    c.translate(x, y); c.rotate(-0.32);
    c.beginPath(); c.ellipse(0, 0, r * 1.85, r * 0.5, 0, Math.PI, TAU);
    c.strokeStyle = 'rgba(216,196,160,.5)'; c.lineWidth = r * 0.30; c.stroke();
    c.beginPath(); c.ellipse(0, 0, r * 2.2, r * 0.6, 0, Math.PI, TAU);
    c.strokeStyle = 'rgba(216,196,160,.22)'; c.lineWidth = r * 0.10; c.stroke();
    c.restore();
  }

  // lit sphere base
  const g = c.createRadialGradient(x + lx * r * 0.5, y + ly * r * 0.5, r * 0.15, x, y, r * 1.05);
  g.addColorStop(0, sky[0]); g.addColorStop(0.55, sky[1]); g.addColorStop(1, sky[2]);
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = g; c.fill();
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();

  if (w.biome === 'gas') {
    for (let i = -4; i <= 4; i++) {
      c.fillStyle = `rgba(255,255,255,${0.04 + Math.abs(i % 2) * 0.07})`;
      c.beginPath();
      c.ellipse(x, y + i * r * 0.21, r * 1.02, r * 0.13, 0, 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.38)';
    c.beginPath(); c.ellipse(x + r * 0.34, y + r * 0.28, r * 0.20, r * 0.11, -0.2, 0, TAU); c.fill();
  }
  if (w.biome === 'desert') {
    for (let i = -3; i <= 3; i++) {
      c.fillStyle = `rgba(120,72,30,${0.05 + Math.abs(i % 2) * 0.05})`;
      c.fillRect(x - r, y + i * r * 0.26 - r * 0.09, r * 2, r * 0.14);
    }
  }
  if (w.biome === 'lava') {
    c.strokeStyle = 'rgba(255,179,71,.9)'; c.lineWidth = 2;
    c.shadowColor = 'rgba(255,140,40,.9)'; c.shadowBlur = 6;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      const yy = y - r + (i + 0.7) * r * 0.33;
      c.moveTo(x - r * 0.9, yy); c.lineTo(x - r * 0.2, yy + 8); c.lineTo(x + r * 0.4, yy - 6); c.lineTo(x + r * 0.95, yy + 5);
      c.stroke();
    }
    c.shadowBlur = 0;
  }
  if (w.biome === 'ocean' || w.biome === 'verdant' || w.biome === 'violet') {
    c.fillStyle = b.spot; c.globalAlpha = 0.5;
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + w.orbitR, px = x + Math.cos(a) * r * 0.5, py = y + Math.sin(a) * r * 0.42;
      c.beginPath(); c.ellipse(px, py, r * 0.3, r * 0.16, a, 0, TAU); c.fill();
    }
    c.globalAlpha = 0.35; c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1, r * 0.05);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + w.orbitR * 0.7;
      c.beginPath(); c.arc(x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, r * (0.22 + i * 0.07), a, a + 1.5); c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (w.biome === 'ice') {
    c.fillStyle = 'rgba(255,255,255,.6)';
    c.beginPath(); c.ellipse(x, y - r * 0.88, r * 0.55, r * 0.2, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(x, y + r * 0.9, r * 0.45, r * 0.16, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(140,190,230,.5)'; c.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      const yy = y - r * 0.4 + i * r * 0.22;
      c.moveTo(x - r * 0.7, yy); c.lineTo(x - r * 0.1, yy + 5); c.lineTo(x + r * 0.55, yy - 3); c.stroke();
    }
  }
  if (w.biome === 'rocky' || w.biome === 'desert') {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.7 + w.orbitR * 1.3, cr = r * (0.10 + (i % 3) * 0.05);
      const px = x + Math.cos(a) * r * 0.52, py = y + Math.sin(a) * r * 0.5;
      c.fillStyle = 'rgba(0,0,0,.20)';
      c.beginPath(); c.arc(px, py, cr, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1;
      c.beginPath(); c.arc(px, py, cr, Math.PI * 0.9, Math.PI * 1.7); c.stroke();
    }
  }
  c.restore();

  // night side: terminator shadow away from the star
  const tg = c.createLinearGradient(x + lx * r, y + ly * r, x - lx * r, y - ly * r);
  tg.addColorStop(0.35, 'rgba(3,6,18,0)');
  tg.addColorStop(1, 'rgba(3,6,18,0.58)');
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = tg; c.fill();

  // rim light on the star side
  c.save();
  c.beginPath(); c.arc(x, y, r - 0.8, la - 1.15, la + 1.15);
  c.strokeStyle = sky[0]; c.globalAlpha = 0.75; c.lineWidth = Math.max(1.2, r * 0.045);
  c.shadowColor = sky[0]; c.shadowBlur = 7; c.stroke();
  c.restore();

  // ring system, front half over the body
  if (w.rings) {
    c.save();
    c.translate(x, y); c.rotate(-0.32);
    c.beginPath(); c.ellipse(0, 0, r * 1.85, r * 0.5, 0, 0, Math.PI);
    c.strokeStyle = 'rgba(226,208,175,.65)'; c.lineWidth = r * 0.30; c.stroke();
    c.beginPath(); c.ellipse(0, 0, r * 2.2, r * 0.6, 0, 0, Math.PI);
    c.strokeStyle = 'rgba(226,208,175,.28)'; c.lineWidth = r * 0.10; c.stroke();
    c.restore();
  }
}


// nebula backdrop, pre-rendered once
const neb = document.createElement('canvas'); neb.width = 1024; neb.height = 1024;
{
  const nctx = neb.getContext('2d');
  const blobs = [
    [230, 300, 330, '88,60,180'], [760, 210, 280, '24,110,140'], [540, 720, 360, '150,50,110'],
    [150, 830, 240, '40,80,170'], [880, 640, 300, '70,40,150'], [420, 120, 220, '20,130,120'],
  ];
  for (const [bx, by, br, col] of blobs) {
    const ng = nctx.createRadialGradient(bx, by, 10, bx, by, br);
    ng.addColorStop(0, `rgba(${col},0.27)`); ng.addColorStop(1, `rgba(${col},0)`);
    nctx.fillStyle = ng; nctx.fillRect(0, 0, 1024, 1024);
  }
}

function render() {
  const W = cv.width, H = cv.height;
  ctx.fillStyle = '#04070f'; ctx.fillRect(0, 0, W, H);
  const viewW = state.zoom, scale = W / viewW;
  const ox = W / 2 - camera.x * scale, oy = H / 2 - camera.y * scale;
  const X = wx => ox + wx * scale, Y = wy => oy + wy * scale;

  // nebula wash (very faint, deep parallax)
  for (const n of NEBULAE) {
    const nx = X(n.x), ny = Y(n.y);
    const ng = ctx.createRadialGradient(nx, ny, 10, nx, ny, n.r * scale);
    ng.addColorStop(0, `rgba(${n.c},0.20)`); ng.addColorStop(1, `rgba(${n.c},0)`);
    ctx.fillStyle = ng;
    ctx.fillRect(nx - n.r * scale, ny - n.r * scale, n.r * scale * 2, n.r * scale * 2);
  }

  // starfield (two parallax layers)
  for (const s of stars) {
    const px = ((s.x - camera.x * s.p) % 2400 + 2400) % 2400 - 200;
    const py = ((s.y - camera.y * s.p) % 1600 + 1600) % 1600 - 200;
    ctx.globalAlpha = 0.35 + s.p * 0.8;
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath(); ctx.arc(px * (W / 2000), py * (H / 1200), s.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // the star Arunika
  const sg = ctx.createRadialGradient(X(0), Y(0), 4, X(0), Y(0), 200 * scale);
  sg.addColorStop(0, 'rgba(255,240,205,1)'); sg.addColorStop(0.18, 'rgba(255,214,120,.9)');
  sg.addColorStop(0.45, 'rgba(255,170,70,.32)'); sg.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(X(0), Y(0), 200 * scale, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(X(0), Y(0), 26 * scale, 0, TAU); ctx.fill();

  // orbit rings
  ctx.strokeStyle = 'rgba(110,180,215,.20)'; ctx.lineWidth = 1;
  for (const w of worlds) { ctx.beginPath(); ctx.arc(X(0), Y(0), w.orbitR * scale, 0, TAU); ctx.stroke(); }

  // asteroids
  ctx.fillStyle = 'rgba(150,140,128,.8)';
  for (const a of asteroids) {
    ctx.save(); ctx.translate(X(a.x), Y(a.y)); ctx.rotate(a.rot); ctx.scale(scale, scale);
    ctx.fillRect(-a.s / 2, -a.s / 3, a.s, a.s * 0.66); ctx.restore();
  }

  // beacon
  if (state.fragments >= 4 || beacon.lit) {
    const bx = X(beacon.x), by = Y(beacon.y);
    const pulse = 1 + Math.sin(performance.now() / 300) * 0.15;
    ctx.strokeStyle = 'rgba(255,217,122,.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, 30 * scale * pulse, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.moveTo(bx, by - 16 * scale); ctx.lineTo(bx + 13 * scale, by + 10 * scale); ctx.lineTo(bx - 13 * scale, by + 10 * scale); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd97a'; ctx.font = `600 ${13 * scale + 3}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('THE FAR BEACON', bx, by + 52 * scale);
    if (state.beaconProgress > 0) ringProgress(bx, by, 44 * scale, state.beaconProgress, '#ffd97a');
  }


  // asteroid belt rings (dense dust bands between the sectors)
  ctx.fillStyle = 'rgba(168,152,132,.5)';
  for (let i = 0; i < 210; i++) {
    const band = i % 2 === 0 ? 700 : 1330;
    const a = i * 2.39996, r = band + ((i * 53) % 90) - 45;
    const bx = X(Math.cos(a) * r), by = Y(Math.sin(a) * r);
    if (bx < -10 || bx > W + 10 || by < -10 || by > H + 10) continue;
    ctx.fillRect(bx, by, 2.2, 2.2);
  }

  // dwarf belt worlds
  for (const m of minors) {
    const x = X(m.x), y = Y(m.y), r = m.radius * scale;
    if (x < -80 || x > W + 80 || y < -80 || y > H + 80) continue;
    drawPlanetShape(ctx, m, x, y, r);
    ctx.fillStyle = 'rgba(178,205,228,.72)';
    ctx.font = `600 ${Math.max(9, 10.5 * scale)}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(m.name, x, y + r + 13 * scale + 4);
  }

  // worlds
  const { world: nw } = nearestWorld();
  for (const w of worlds) {
    const x = X(w.x), y = Y(w.y), r = w.radius * scale;
    if (x < -160 || x > W + 160 || y < -160 || y > H + 160) continue;
    if (w === nw) {
      ctx.strokeStyle = 'rgba(87,215,232,.30)';
      ctx.setLineDash([6, 7]);
      ctx.beginPath(); ctx.arc(x, y, scanRange(w) * scale, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawPlanetShape(ctx, w, x, y, r);
    if (w.hasFragment && !w.fragmentTaken) {
      ctx.fillStyle = '#ffd97a';
      ctx.font = `${Math.max(13, 15 * scale)}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText('✦', x + r * 0.72, y - r * 0.72);
    }
    ctx.fillStyle = w.scanned ? '#aee6f5' : 'rgba(190,215,235,.75)';
    ctx.font = `600 ${Math.max(12, 14 * scale)}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(w.name, x, y + r + 20 * scale + 6);
    ctx.fillStyle = 'rgba(143,176,201,.85)';
    ctx.font = `${Math.max(9, 10.5 * scale)}px sans-serif`;
    ctx.fillText(`${BIOMES[w.biome].label.toUpperCase()}${w.scanned ? ' ✓' : ''}`, x, y + r + 36 * scale + 6);
    if (state.scanTarget === w && state.scanProgress > 0) {
      ringProgress(x, y, r + 12 * scale, state.scanProgress, '#57d7e8');
      ctx.fillStyle = '#aee6f5'; ctx.font = `600 ${Math.max(11, 12 * scale)}px sans-serif`;
      ctx.fillText(`SCANNING ${w.name} — ${Math.floor(state.scanProgress * 100)}%`, x, y - r - 18 * scale);
    }
    if (w.scanned && w.hasFragment && !w.fragmentTaken && w === nw && state.recoverProgress > 0) {
      ringProgress(x, y, r + 12 * scale, state.recoverProgress, '#ffd97a');
    }
  }

  // pirates
  for (const p of pirates) {
    const x = X(p.x), y = Y(p.y);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(p.vy, p.vx) || 0);
    ctx.fillStyle = p.stun > 0 ? '#8a8f96' : '#ff6b5e';
    ctx.beginPath(); ctx.moveTo(13 * scale, 0); ctx.lineTo(-9 * scale, 8 * scale); ctx.lineTo(-9 * scale, -8 * scale); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,107,94,.9)'; ctx.font = `${Math.max(9, 10 * scale)}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('PIRATE!', x, y - 18 * scale);
  }

  // particles
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life * 1.6);
    ctx.fillStyle = p.kind === 'pulse' ? '#57d7e8' : '#ffb35e';
    const px = p.kind === 'pulse' ? X(ship.x + Math.cos(p.a) * (1 - p.life) * 380) : X(p.x);
    const py = p.kind === 'pulse' ? Y(ship.y + Math.sin(p.a) * (1 - p.life) * 380) : Y(p.y);
    ctx.beginPath(); ctx.arc(px, py, 2.4, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // ship
  const sx = X(ship.x), sy = Y(ship.y);
  if (ship.thrusting) {
    const fg = ctx.createRadialGradient(sx - Math.cos(ship.angle) * 16 * scale, sy - Math.sin(ship.angle) * 16 * scale, 1, sx - Math.cos(ship.angle) * 16 * scale, sy - Math.sin(ship.angle) * 16 * scale, 26 * scale);
    fg.addColorStop(0, 'rgba(255,190,90,.95)'); fg.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(sx - Math.cos(ship.angle) * 16 * scale, sy - Math.sin(ship.angle) * 16 * scale, 26 * scale, 0, TAU); ctx.fill();
  }
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(ship.angle);
  ctx.fillStyle = '#eef6ff';
  ctx.beginPath(); ctx.moveTo(17 * scale, 0); ctx.lineTo(-11 * scale, 9 * scale); ctx.lineTo(-6 * scale, 0); ctx.lineTo(-11 * scale, -9 * scale); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#57d7e8'; ctx.beginPath(); ctx.arc(4 * scale, 0, 3.4 * scale, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(215,230,245,.9)'; ctx.font = `600 ${Math.max(10, 11 * scale)}px sans-serif`; ctx.textAlign = 'center';
  ctx.fillText('SV ARUNIKA', sx, sy - 24 * scale);
}

function ringProgress(x, y, r, frac, color) {
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + frac * TAU); ctx.stroke();
}

// ---------- minimap + big chart ----------
function drawChart(c, W, H, big) {
  c.clearRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - (big ? 26 : 8);
  c.strokeStyle = 'rgba(110,180,215,.25)';
  for (const rr of [0.33, 0.66, 1]) { c.beginPath(); c.arc(cx, cy, R * rr, 0, TAU); c.stroke(); }
  c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(cx, cy, big ? 5 : 3, 0, TAU); c.fill();
  for (const w of worlds) {
    const a = Math.atan2(w.y, w.x), rr = Math.hypot(w.x, w.y) / (WORLD_R + 200) * R;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    if (big) drawPlanetShape(c, w, px, py, 7);
    else { c.fillStyle = w.scanned ? '#57d7e8' : 'rgba(150,175,200,.45)';
    c.beginPath(); c.arc(px, py, 3, 0, TAU); c.fill(); }
    if (big) { c.fillStyle = 'rgba(215,230,245,.85)'; c.font = '11px sans-serif'; c.textAlign = 'left'; c.fillText(w.name + (w.scanned ? ' ✓' : ''), px + 8, py + 4); }
    if (w.hasFragment && !w.fragmentTaken) { c.fillStyle = '#ffd97a'; c.font = big ? '12px sans-serif' : '9px sans-serif'; c.fillText('✦', px - 3, py - (big ? 8 : 5)); }
  }
  const sa = Math.atan2(ship.y, ship.x), sr = Math.hypot(ship.x, ship.y) / (WORLD_R + 200) * R;
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(cx + Math.cos(sa) * sr, cy + Math.sin(sa) * sr, big ? 4 : 2.6, 0, TAU); c.fill();
  if (state.fragments >= 4) {
    const ba = Math.atan2(beacon.y, beacon.x), br = Math.hypot(beacon.x, beacon.y) / (WORLD_R + 200) * R;
    c.fillStyle = '#ffd97a'; c.font = big ? '15px sans-serif' : '10px sans-serif'; c.textAlign = 'center';
    c.fillText('✦', cx + Math.cos(ba) * br, cy + Math.sin(ba) * br + 4);
  }
}

// ---------- HUD sync ----------
const $ = id => document.getElementById(id);
function fmt(n) { return Math.floor(n).toLocaleString('en-US'); }
function syncHUD() {
  $('c-fuel').textContent = Math.floor(state.fuel);
  $('c-o2').textContent = Math.floor(state.o2);
  $('c-hull').innerHTML = `${Math.floor(state.hull)}<small>%</small>`;
  $('c-credits').innerHTML = `${fmt(state.credits)} <small>cr</small>`;
  $('c-science').textContent = fmt(state.science);
  $('c-frag').innerHTML = `${state.fragments}<small>/4</small>`;
  $('c-day').innerHTML = `${Math.floor(state.day)}<small>/${MAX_DAYS}</small>`;
  $('c-score').textContent = fmt(state.score);
  $('chip-fuel').className = 'chip' + (state.fuel < 25 ? ' bad' : state.fuel < 45 ? ' warn' : '');
  $('chip-o2').className = 'chip' + (state.o2 < 25 ? ' bad' : state.o2 < 45 ? ' warn' : '');
  $('chip-hull').className = 'chip' + (state.hull < 30 ? ' bad' : state.hull < 55 ? ' warn' : '');
  const setBar = (id, nId, v) => { const b = $(id); b.style.width = `${Math.max(0, Math.min(100, v))}%`; b.classList.toggle('fill-low', v < 30); $(nId).textContent = `${Math.floor(v)} / 100`; };
  setBar('s-fuel', 's-fuel-n', state.fuel); setBar('s-o2', 's-o2-n', state.o2); setBar('s-hull', 's-hull-n', state.hull);

  const charted = chartedCount();
  const sector = sectorOf(nearestWorld().world || worlds[0]);
  $('obj-sector').textContent = `SECTOR ${sector} OF 3`;
  $('obj-title').textContent = state.fragments >= 4
    ? 'Light the Far Beacon beyond Kepler-452b.'
    : 'Recover 4 Chart Fragments, then light the Far Beacon beyond Kepler-452b.';
  $('obj-sub').textContent = `The Shattered Deep · ${charted}/11 charted (${Math.round(charted / 11 * 100)}%) · Day ${Math.floor(state.day)}/${MAX_DAYS}`;
  $('obj-bar').style.width = `${(state.fragments / 4) * 100}%`;
  $('obj-left').textContent = `Fragments ${state.fragments}/4`;
  $('obj-right').textContent = beacon.lit ? 'Beacon: LIT ✦' : 'Beacon: unlit';
  $('chart-pct').textContent = `${Math.round(charted / 11 * 100)}% CHARTED`;

  const { world: w, d } = nearestWorld();
  if (w) {
    $('w-name').textContent = w.name;
    $('w-dist').textContent = `${w.au} AU ORBIT`;
    const tags = [`<span class="tag">${w.kind}</span>`, `<span class="tag">${w.size}</span>`];
    if (w.hasFragment && !w.fragmentTaken) tags.push('<span class="tag hot">✦ Fragment signal</span>');
    if (w.scanned) tags.push('<span class="tag ok">✓ Scanned</span>');
    else tags.push('<span class="tag">unscanned</span>');
    $('w-tags').innerHTML = tags.join('');
    const y = w.yields;
    $('w-yields').innerHTML = w.scanned
      ? `<tr><td>Ice — fuel</td><td>${y.ice} <span class="unit">units</span></td></tr>
         <tr><td>Crystal — cr</td><td>${y.crystal} <span class="unit">units</span></td></tr>
         <tr><td>Alloy — hull</td><td>${y.alloy} <span class="unit">units</span></td></tr>
         <tr><td>Bio — science</td><td>${y.bio} <span class="unit">units</span></td></tr>`
      : `<tr><td>Ice — fuel</td><td>?</td></tr><tr><td>Crystal — cr</td><td>?</td></tr>
         <tr><td>Alloy — hull</td><td>?</td></tr><tr><td>Bio — science</td><td>?</td></tr>`;
    $('w-stats').textContent = `${w.au} AU · year ${w.period} · Teq ${w.temp} · ${w.size}${w.harvested ? ' · harvested' : ''}`;
    $('w-fact').textContent = w.fact;
    const inR = d < scanRange(w);
    let action = 'Out of scanner range', key = 'E';
    if (inR && !w.scanned) action = state.scanProgress > 0 ? `Scanning… ${Math.floor(state.scanProgress * 100)}%` : 'Hold E to Scan — in scanner range';
    else if (inR && w.hasFragment && !w.fragmentTaken) { action = state.recoverProgress > 0 ? `Recovering… ${Math.floor(state.recoverProgress * 100)}%` : 'Hold E to Recover Fragment'; }
    else if (inR && !w.harvested) { action = 'Press F to Harvest'; key = 'F'; }
    else if (inR) action = 'Survey complete here — fly on';
    $('w-action').innerHTML = `<span class="key">${key}</span><span>${action}</span>`;
  }
  const mc = $('chart'); drawChart(mc.getContext('2d'), mc.width, mc.height, false);
}


// ---------- world dossier ----------
function openDossier(w) {
  showModal('dossier-modal');
  $('d-title').textContent = w.name;
  $('d-sub').textContent = `${w.kind.toUpperCase()} · ORBITS ${w.host.toUpperCase()}`;
  const rows = [
    ['Host star', w.host], ['Distance from Earth', w.ly], ['Discovered', w.disc],
    ['Mass', w.mass], ['Size', w.size], ['Surface gravity', w.grav],
    ['Orbit', `${w.au} AU`], ['Year length', w.period], ['Equilibrium temp.', w.temp],
  ];
  $('d-grid').innerHTML = rows.map(r => `<div class="drow"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
  $('d-desc').textContent = w.desc;
  $('d-yields').textContent = w.scanned
    ? 'Survey yields — ' + Object.entries(w.yields).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`).join(' · ')
    : 'Survey yields unknown — scan this world (hold E alongside) to reveal them.';
}
$('w-dossier-btn').addEventListener('click', () => { const w = nearestWorld().world; if (w) openDossier(w); });
$('d-close').addEventListener('click', () => hideModals());

// ---------- modals & input ----------
function showModal(id) {
  $('modal-veil').classList.remove('hidden');
  for (const m of document.querySelectorAll('.modal')) m.classList.add('hidden');
  if (id) $(id).classList.remove('hidden');
}
function hideModals() { $('modal-veil').classList.add('hidden'); state.chartOpen = false; }
function openChart() {
  state.chartOpen = true;
  showModal('chart-modal');
  const bc = $('bigchart'); drawChart(bc.getContext('2d'), bc.width, bc.height, true);
  $('chart-modal-sub').textContent = `THE SHATTERED DEEP · ${Math.round(chartedCount() / 11 * 100)}% CHARTED`;
  $('chart-modal-list').innerHTML = worlds.map((w, i) => `<span class="dlink" data-i="${i}">${w.name}</span> — ${BIOMES[w.biome].label}${w.scanned ? ' ✓' : ''}${w.hasFragment && !w.fragmentTaken ? ' ✦' : ''}`).join(' · ');
  document.querySelectorAll('.dlink').forEach(el => el.addEventListener('click', () => { $('chart-modal').classList.add('hidden'); openDossier(worlds[+el.dataset.i]); }));
}

addEventListener('keydown', e => {
  state.keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyM' && state.started && !state.over) state.chartOpen ? hideModals() : openChart();
  if (e.code === 'KeyV' && state.started && !state.over) { const w = nearestWorld().world; if (w) openDossier(w); }
  if (e.code === 'Enter' && !state.started) launch();
});
addEventListener('keyup', e => { state.keys[e.code] = false; });

function launch() {
  if (state.started) return;
  state.started = true;
  hideModals();
  beep(740, 0.1); setTimeout(() => beep(1108, 0.12), 110);
  log('Expedition launched. <b>11 real exoplanets</b> on the board — 4 of them carry Chart Fragments.');
  banner('✦ EXPEDITION UNDERWAY', 'Scan worlds with E. Kepler-10b, the lava world, is already whispering a fragment signal.');
}
$('btn-launch').addEventListener('click', launch);
$('btn-chart').addEventListener('click', () => state.started && openChart());
$('btn-close-chart').addEventListener('click', hideModals);
$('btn-new').addEventListener('click', () => location.reload());
$('btn-again').addEventListener('click', () => location.reload());
$('btn-sound').addEventListener('click', () => { state.sound = !state.sound; $('sound-state').textContent = state.sound ? 'On' : 'Off'; });

// ---------- screenshot staging (?shot=) ----------
const shot = new URLSearchParams(location.search).get('shot');
function seedMidGame() {
  state.started = true;
  state.day = 47; state.score = 5957; state.science = 214; state.credits = 286;
  state.fuel = 64; state.o2 = 78; state.hull = 86; state.fragments = 2;
  for (const w of worlds) { const p = worldPos(w, simT); w.x = p.x; w.y = p.y; }
  for (const m of minors) { const p = worldPos(m, simT); m.x = p.x; m.y = p.y; }
  const chartedNames = ['GJ 1214 b', 'Kepler-10b', 'TRAPPIST-1e', 'HD 189733 b', 'Proxima Centauri b'];
  for (const w of worlds) if (chartedNames.includes(w.name)) { w.scanned = true; if (w.hasFragment) w.fragmentTaken = true; }
  worlds.find(w => w.name === 'GJ 1214 b').harvested = true;
  log('World charted: <b>HD 189733 b</b> — hot Jupiter. +150 science.');
  log('Harvested <b>GJ 1214 b</b>: ice +26, crystal +4, bio +8.');
  log('<span class="gold">Chart Fragment 2/4 recovered</span> at <b>Proxima Centauri b</b>.');
}
function placeWorld(w, x, y) {
  // set the world's orbital angle so it sits at (x, y) at the current simT
  const r = Math.hypot(x, y);
  w.angle = Math.atan2(y, x) - simT * w.speed * 0.016;
  w.orbitR = r;
  w.x = x; w.y = y;
}
if (shot) {
  simT = 260;
  seedMidGame();
  hideModals();
  state.frozen = true;
  const target = worlds.find(w => w.name === 'Kepler-16b');
  if (shot === 'console') {
    state.zoom = 2300;
    placeWorld(target, 1330, -470);
    placeWorld(worlds.find(w => w.name === 'HD 189733 b'), 560, -700);
    placeWorld(worlds.find(w => w.name === 'TRAPPIST-1e'), 730, -140);
    placeWorld(worlds.find(w => w.name === 'Proxima Centauri b'), 1080, 40);
    placeWorld(worlds.find(w => w.name === 'Kepler-138 d'), 240, -520);
    ship.x = 1130; ship.y = -410; ship.angle = 0.5; ship.thrusting = true;
    camera.x = ship.x; camera.y = ship.y;
    state.scanTarget = target; state.scanProgress = 0.62;
    pirates[0].x = 1500; pirates[0].y = -620; pirates[0].vx = -40; pirates[0].vy = -18;
    banner('✦ FRAGMENT SIGNAL DETECTED — KEPLER-16B', 'Circumbinary world — finish the scan to recover fragment 3 of 4 · pirate closing astern', 9999);
    log('Pirate wake detected astern of <b>Kepler-16b</b>.');
  } else if (shot === 'world') {
    target.scanned = true; target.fragmentTaken = true;
    state.fragments = 3; state.science += 190; state.score = 6457;
    placeWorld(worlds.find(w => w.name === 'HD 189733 b'), target.x - 760, target.y - 420);
    ship.x = target.x + 170; ship.y = target.y - 80; ship.angle = 2.6;
    camera.x = ship.x; camera.y = ship.y;
    banner('✦ CHART FRAGMENT RECOVERED — 3 OF 4', 'Kepler-16b yields its fragment. One signal remains, far out at OGLE-2016-BLG-1195Lb.', 9999);
    log('<span class="gold">Chart Fragment 3/4 recovered</span> at <b>Kepler-16b</b>.');
  } else if (shot === 'chart') {
    ship.x = target.x - 300; ship.y = target.y + 200; camera.x = ship.x; camera.y = ship.y;
    openChart();
  } else if (shot === 'dossier') {
    seedMidGame();
    openDossier(worlds.find(w => w.name === 'Kepler-16b'));
  } else if (shot === 'beacon') {
    state.fragments = 4; state.score = 9241; state.science = 1180; state.day = 118;
    for (const w of worlds) w.scanned = true;
    const ba = 4.42 + simT * 0.004;
    beacon.x = Math.cos(ba) * 1470; beacon.y = Math.sin(ba) * 1470;
    ship.x = beacon.x - 120; ship.y = beacon.y + 60; ship.angle = 0.3;
    camera.x = ship.x; camera.y = ship.y;
    endGame(true);
  }
  syncHUD();
} else {
  showModal('briefing-modal');
  log('Console awake. Awaiting launch orders.');
  syncHUD();
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else if (!state.frozen) { // unstaged shot scenes drift slowly
    simT += dt * 0.15;
    for (const w of worlds) { const p = worldPos(w, simT); w.x = p.x; w.y = p.y; }
  }
  render();
  if (!shot) syncHUD();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
