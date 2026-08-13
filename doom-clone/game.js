import * as THREE from 'three';
import { LEVEL, validateLevel } from './map.js';

const MAP_ERRORS = validateLevel();
if (MAP_ERRORS.length) {
  document.body.innerHTML = '<pre style="color:#ff5040;font-family:monospace;padding:20px">ERRO NO MAPA:\n' + MAP_ERRORS.join('\n') + '</pre>';
  throw new Error(MAP_ERRORS.join('\n'));
}

window.addEventListener('error', (e) => {
  if (document.body && !document.getElementById('fatal')) {
    const d = document.createElement('div');
    d.id = 'fatal';
    d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#000;color:#ff5040;font-family:monospace;padding:30px;white-space:pre-wrap;overflow:auto';
    const stack = (e.error && e.error.stack) ? '\n\n' + e.error.stack : '';
    d.textContent = 'ERRO AO CARREGAR O JOGO.\n' + (e.message || '') + stack + '\n\nRode um servidor local:\n  npx serve doom-clone\n  # ou\n  python -m http.server\n\ne abra http://localhost:3000 (ou :8000)';
    document.body.appendChild(d);
  }
});

const WALL_H = 3;
const EYE = 1.55;
const grid = LEVEL.rows.map(r => [...r]);
const H = grid.length;
const W = grid[0].length;
const isWall = (cx, cz) => cx < 0 || cz < 0 || cx >= W || cz >= H || grid[cz][cx] === '#';

const player = { x: 1.5, z: 1.5, hp: 100 };
let yaw = -Math.PI / 2, pitch = 0, eyeY = EYE, bobPhase = 0, moving = false;

const spawns = { enemies: [], pickups: [] };
let exitCell = null;
grid.forEach((row, z) => row.forEach((ch, x) => {
  if (ch === 'P') { player.x = x + 0.5; player.z = z + 0.5; }
  else if (LEVEL.enemies[ch]) spawns.enemies.push({ type: LEVEL.enemies[ch], x: x + 0.5, z: z + 0.5 });
  else if (LEVEL.pickups[ch]) spawns.pickups.push({ kind: LEVEL.pickups[ch], x: x + 0.5, z: z + 0.5 });
  else if (ch === 'E') exitCell = { x: x + 0.5, z: z + 0.5 };
}));

const SLOTS = ['pistol', 'shotgun', 'chaingun', 'plasma'];
const WEAPONS = {
  pistol: {
    name: 'PISTOLA', ammo: null, dmg: 12, cd: 0.32, pellets: 1, spread: 0.006, auto: false,
    kick: 7, light: 2.6, sound: 'shootPistol', flash: [0, -13.6], flashColor: '#ffe9a0',
    parts: [
      { x: -4.2, y: -11, w: 8.4, h: 3.2, c: '#2c2f36' },
      { x: -4.2, y: -7.8, w: 8.4, h: 0.7, c: '#41454e' },
      { x: -1.5, y: -12.6, w: 3, h: 1.6, c: '#383c44' },
      { x: -0.6, y: -13.3, w: 1.2, h: 0.7, c: '#50555e' },
      { x: -2.8, y: -7.8, w: 4.6, h: 2.6, c: '#24262c' },
      { x: -0.9, y: -5.2, w: 2.2, h: 5.2, c: '#1d1f24' },
      { x: 0.7, y: -4.8, w: 1.0, h: 4.8, c: '#30343b' },
      { x: -0.5, y: -4.6, w: 0.5, h: 3.0, c: '#0c0d10' },
      { x: -4.6, y: -10.4, w: 0.8, h: 2.2, c: '#4c515a' },
      { x: 3.8, y: -10.4, w: 0.8, h: 2.2, c: '#4c515a' }
    ],
    polys: [{ c: '#1a1c20', pts: [[-2.6, -5.2], [2.0, -5.2], [1.2, 0], [-1.6, 0]] }]
  },
  shotgun: {
    name: 'ESCOPETA', ammo: 'shells', dmg: 7, cd: 0.95, pellets: 8, spread: 0.085, auto: false,
    kick: 16, light: 4.5, sound: 'shootShotgun', flash: [0, -16.4], flashColor: '#ffe9a0',
    parts: [
      { x: -2.4, y: -15.4, w: 4.8, h: 7.8, c: '#2c2f36' },
      { x: -2.4, y: -15.9, w: 4.8, h: 0.7, c: '#4c515a' },
      { x: -2.0, y: -14.8, w: 0.8, h: 6.8, c: '#3f434c' },
      { x: -3.4, y: -7.8, w: 6.8, h: 2.8, c: '#7a5230' },
      { x: -3.8, y: -7.4, w: 0.7, h: 2.2, c: '#5d3d22' },
      { x: -3.0, y: -5.0, w: 6.0, h: 2.8, c: '#23252a' },
      { x: -3.4, y: -2.2, w: 6.8, h: 2.2, c: '#2c2f36' }
    ],
    polys: [{ c: '#2b1d12', pts: [[-3.4, -2.2], [3.2, -2.2], [4.8, 1.6], [3.8, 3.6], [-3.6, 3.6]] }]
  },
  chaingun: {
    name: 'METRALHADORA', ammo: 'bullets', dmg: 9, cd: 0.085, pellets: 1, spread: 0.022, auto: true,
    kick: 4, light: 2.2, sound: 'shootChaingun', flash: [-4.6, -15.8], flashColor: '#ffe9a0',
    parts: [
      { x: -8.8, y: -10.6, w: 17.6, h: 5.6, c: '#22252b' },
      { x: -8.8, y: -11.4, w: 17.6, h: 0.9, c: '#3a3e46' },
      { x: -7.6, y: -15.0, w: 2.6, h: 4.2, c: '#2c2f36' },
      { x: -4.6, y: -15.0, w: 2.6, h: 4.2, c: '#2c2f36' },
      { x: -1.6, y: -15.0, w: 2.6, h: 4.2, c: '#2c2f36' },
      { x: -7.9, y: -15.5, w: 3.2, h: 0.9, c: '#4c515a' },
      { x: -4.9, y: -15.5, w: 3.2, h: 0.9, c: '#4c515a' },
      { x: -1.9, y: -15.5, w: 3.2, h: 0.9, c: '#4c515a' },
      { x: 3.2, y: -9.8, w: 3.8, h: 3.8, c: '#4a3a12' },
      { x: 3.8, y: -9.2, w: 2.6, h: 2.6, c: '#6e5314' },
      { x: -3.2, y: -5.0, w: 3.8, h: 5.0, c: '#1d1f24' },
      { x: -6.6, y: -7.8, w: 2.8, h: 2.4, c: '#383c44' },
      { x: -8.2, y: -9.6, w: 1.2, h: 3.0, c: '#101215' }
    ]
  },
  plasma: {
    name: 'CANHAO DE PLASMA', ammo: 'cells', dmg: 30, cd: 0.3, pellets: 1, spread: 0.01, auto: true,
    kick: 8, light: 3.2, sound: 'shootPlasma', flash: [0, -9.8], flashColor: '#9aeaff', projectile: true,
    core: { x: 0, y: -6.8, r: 1.7 },
    parts: [
      { x: -7.2, y: -8.2, w: 14.4, h: 5.0, c: '#141c2c' },
      { x: -7.2, y: -9.0, w: 14.4, h: 0.8, c: '#2a3a58' },
      { x: -6.6, y: -11.8, w: 1.6, h: 3.2, c: '#223046' },
      { x: 5.0, y: -11.8, w: 1.6, h: 3.2, c: '#223046' },
      { x: -3.4, y: -5.6, w: 2.8, h: 3.0, c: '#10161f' },
      { x: 0.6, y: -5.6, w: 2.8, h: 3.0, c: '#10161f' },
      { x: -4.6, y: -3.2, w: 9.2, h: 3.2, c: '#141c2c' },
      { x: -3.0, y: -8.6, w: 1.0, h: 1.0, c: '#5fd8ff' },
      { x: 2.0, y: -8.6, w: 1.0, h: 1.0, c: '#5fd8ff' }
    ]
  }
};
const owned = new Set(['pistol']);
const ammo = { bullets: 60, shells: 0, cells: 0 };
let current = 0, fireCd = 0, switching = false, switchT = 1, kickOffset = 0, flashT = 0, flashLevel = 0;
let kills = 0, totalEnemies = 0, shotsFired = 0, shotsHit = 0;
let started = false, locked = false, gameOver = false, mouseDown = false;
let hurtFlash = 0, shake = 0, noAmmoMsgT = 0, exitHintT = 0;
const startTime = performance.now();

const audio = {
  ctx: null, master: null, muted: false, noiseBuf: null,
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.ambient();
  },
  tone(type, f0, f1, dur, vol, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(f0, 1), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol, filterType, f0, f1, when = 0, q = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf; s.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.setValueAtTime(Math.max(f0, 10), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(f1, 10), t + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t); s.stop(t + dur + 0.02);
  },
  ambient() {
    if (!this.ctx || this.ambSrc) return;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf; s.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
    const g = this.ctx.createGain(); g.gain.value = 0.045;
    s.connect(f); f.connect(g); g.connect(this.master); s.start();
    this.ambSrc = s;
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 48;
    const og = this.ctx.createGain(); og.gain.value = 0.04;
    o.connect(og); og.connect(this.master); o.start();
  },
  shootPistol() { this.noise(0.09, 0.5, 'highpass', 800, 300); this.tone('square', 320, 90, 0.07, 0.25); },
  shootShotgun() { this.noise(0.25, 0.9, 'lowpass', 2000, 150); this.tone('sine', 140, 40, 0.18, 0.7); },
  shootChaingun() { this.noise(0.05, 0.35, 'highpass', 1200, 500); this.tone('square', 420, 140, 0.045, 0.15); },
  shootPlasma() { this.tone('sawtooth', 900, 160, 0.22, 0.3); this.tone('sine', 500, 80, 0.2, 0.3); },
  fireball() { this.noise(0.3, 0.35, 'bandpass', 600, 200, 0, 2); this.tone('sawtooth', 220, 70, 0.25, 0.15); },
  baronBall() { this.noise(0.4, 0.4, 'bandpass', 400, 120, 0, 3); this.tone('sawtooth', 150, 45, 0.35, 0.2); },
  hurt() { this.tone('square', 200, 70, 0.15, 0.4); this.noise(0.15, 0.4, 'lowpass', 800, 200); },
  death() { this.noise(0.6, 0.6, 'lowpass', 500, 60); this.tone('sawtooth', 130, 30, 0.6, 0.45); },
  enemyPain() { this.tone('square', 300, 150, 0.1, 0.25); },
  demonBite() { this.noise(0.14, 0.5, 'lowpass', 700, 180); this.tone('square', 150, 60, 0.12, 0.4); },
  impDie() { this.noise(0.3, 0.4, 'lowpass', 900, 150); this.tone('sawtooth', 260, 60, 0.3, 0.3); },
  demonDie() { this.noise(0.4, 0.5, 'lowpass', 700, 100); this.tone('sawtooth', 180, 40, 0.4, 0.4); },
  baronDie() { this.noise(0.5, 0.6, 'lowpass', 600, 80); this.tone('sawtooth', 120, 30, 0.5, 0.5); },
  impAlert() { this.tone('sawtooth', 500, 300, 0.15, 0.2); },
  demonAlert() { this.tone('sawtooth', 250, 120, 0.25, 0.3); this.noise(0.25, 0.3, 'bandpass', 400, 150, 0, 4); },
  baronAlert() { this.tone('sawtooth', 140, 60, 0.4, 0.35); },
  pickup() { this.tone('square', 660, 660, 0.08, 0.2); this.tone('square', 990, 990, 0.12, 0.2, 0.08); },
  noAmmo() { this.tone('square', 140, 120, 0.07, 0.2); },
  exitOpen() { this.tone('square', 330, 330, 0.12, 0.25); this.tone('square', 495, 495, 0.12, 0.25, 0.12); this.tone('square', 660, 660, 0.2, 0.3, 0.24); },
  win() { [440, 554, 659, 880].forEach((f, i) => this.tone('square', f, f, 0.3, 0.25, i * 0.15)); },
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
};

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function texCanvas(size, fn) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  fn(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  return t;
}

const texBrick = texCanvas(64, (g, s) => {
  const r = mulberry32(7);
  g.fillStyle = '#221512'; g.fillRect(0, 0, s, s);
  for (let row = 0; row < 4; row++) {
    const off = (row % 2) * 16;
    for (let x = -1; x < 2; x++) {
      const rx = x * 32 + off, ry = row * 16;
      const sh = 0.72 + r() * 0.45;
      g.fillStyle = `rgb(${Math.round(128 * sh)},${Math.round(56 * sh)},${Math.round(44 * sh)})`;
      g.fillRect(rx + 1, ry + 1, 30, 14);
      g.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.25})`;
      g.fillRect(rx + 1, ry + 1, 30, 2);
      g.fillStyle = 'rgba(255,220,180,0.05)';
      g.fillRect(rx + 1, ry + 3, 30, 1);
      if (r() < 0.4) {
        g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.3})`;
        g.fillRect(rx + 2 + Math.floor(r() * 22), ry + 3, 3, 8);
      }
    }
  }
  g.fillStyle = '#160d0b';
  g.fillRect(0, 0, s, 2); g.fillRect(0, s - 2, s, 2);
});

const texTech = texCanvas(64, (g, s) => {
  const r = mulberry32(11);
  g.fillStyle = '#26292f'; g.fillRect(0, 0, s, s);
  g.fillStyle = '#1d2025'; g.fillRect(4, 4, 26, 26); g.fillRect(34, 34, 26, 26);
  g.fillStyle = '#2f333b'; g.fillRect(6, 6, 22, 22); g.fillRect(36, 36, 22, 22);
  for (const p of [[4, 4], [28, 4], [4, 28], [28, 28], [34, 4], [58, 4], [34, 28], [58, 28]]) {
    g.fillStyle = '#3f444e'; g.fillRect(p[0], p[1], 2, 2);
  }
  g.fillStyle = '#191c21'; g.fillRect(0, 30, 64, 4);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = r() < 0.5 ? '#33383f' : '#2c3138';
    g.fillRect(i * 8 + 2, 31, 4, 2);
  }
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, s, 1); g.fillRect(0, s - 1, s, 1);
});

const texFloor = texCanvas(64, (g, s) => {
  const r = mulberry32(21);
  g.fillStyle = '#241d16'; g.fillRect(0, 0, s, s);
  g.fillStyle = '#33291e'; g.fillRect(2, 2, 28, 28); g.fillRect(34, 34, 28, 28);
  for (let i = 0; i < 40; i++) {
    const sh = 0.8 + r() * 0.5;
    g.fillStyle = `rgba(${Math.round(52 * sh)},${Math.round(40 * sh)},${Math.round(28 * sh)},0.5)`;
    g.fillRect(Math.floor(r() * s), Math.floor(r() * s), 1 + Math.floor(r() * 3), 1 + Math.floor(r() * 3));
  }
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(0, 0, s, 2); g.fillRect(0, s - 2, s, 2); g.fillRect(0, 0, 2, s); g.fillRect(s - 2, 0, 2, s);
  g.strokeStyle = 'rgba(0,0,0,0.4)';
  g.strokeRect(31.5, 1, 1, 62); g.strokeRect(1, 31.5, 62, 1);
});

const texCeil = texCanvas(64, (g, s) => {
  g.fillStyle = '#14161b'; g.fillRect(0, 0, s, s);
  g.fillStyle = '#1a1d23';
  g.fillRect(4, 4, 24, 24); g.fillRect(36, 4, 24, 24); g.fillRect(4, 36, 24, 24); g.fillRect(36, 36, 24, 24);
  g.fillStyle = '#20242c';
  for (const p of [[8, 8], [40, 8], [8, 40], [40, 40], [52, 20], [12, 52], [20, 20], [52, 52]]) {
    g.fillRect(p[0], p[1], 3, 3);
  }
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 0, s, 2);
});

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x07070c);
document.getElementById('game').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x07070c, 0.042);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 80);
camera.rotation.order = 'YXZ';

scene.add(new THREE.HemisphereLight(0xb9c2d6, 0x241c14, 1.1));
scene.add(new THREE.AmbientLight(0xffffff, 0.45));
const flashLight = new THREE.PointLight(0xffd9a0, 0, 16, 2);
scene.add(flashLight);
const exitLight = new THREE.PointLight(0x46ff8a, 0, 10, 2);

const wallGeo = new THREE.BoxGeometry(1, WALL_H, 1);
const wallMatBrick = new THREE.MeshLambertMaterial({ map: texBrick });
const wallMatTech = new THREE.MeshLambertMaterial({ map: texTech });
for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
  if (grid[z][x] !== '#') continue;
  const m = new THREE.Mesh(wallGeo, (x * 7 + z * 13) % 3 === 0 ? wallMatTech : wallMatBrick);
  m.position.set(x + 0.5, WALL_H / 2, z + 0.5);
  scene.add(m);
}

texFloor.wrapS = texFloor.wrapT = THREE.RepeatWrapping;
texFloor.repeat.set(W, H);
texCeil.wrapS = texCeil.wrapT = THREE.RepeatWrapping;
texCeil.repeat.set(W, H);
const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ map: texFloor }));
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.position.set(W / 2, 0, H / 2);
scene.add(floorMesh);
const ceilMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ map: texCeil }));
ceilMesh.rotation.x = Math.PI / 2;
ceilMesh.position.set(W / 2, WALL_H, H / 2);
scene.add(ceilMesh);

function glowTexture(colorInner, colorOuter) {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15);
  gr.addColorStop(0, colorInner);
  gr.addColorStop(1, colorOuter);
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.minFilter = THREE.LinearFilter;
  return t;
}
const texGlowWhite = glowTexture('rgba(255,255,255,0.95)', 'rgba(255,255,255,0)');
const texFireball = glowTexture('#ffe0a0', 'rgba(255,120,0,0)');
const texBaronBall = glowTexture('#c8ffd0', 'rgba(0,180,60,0)');
const texPlasmaGlow = glowTexture('#e0f8ff', 'rgba(60,160,255,0)');
const texExitGlow = glowTexture('rgba(90,255,150,0.9)', 'rgba(40,200,90,0)');

function makeGlowSprite(size, color, tex = texGlowWhite) {
  const mat = new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  return s;
}

const particles = [];
function spawnParticle(x, y, z, vx, vy, vz, life, size, color, gravity = 0, additive = false) {
  if (particles.length > 170) return;
  const mat = new THREE.SpriteMaterial({
    map: texGlowWhite, color, transparent: true, opacity: 1, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
  });
  const s = new THREE.Sprite(mat);
  s.position.set(x, y, z);
  s.scale.set(size, size, 1);
  scene.add(s);
  particles.push({ s, mat, vx, vy, vz, life, t: 0, size, gravity });
}
function burst(x, y, z, color, n, opts = {}) {
  for (let i = 0; i < n; i++) {
    spawnParticle(
      x + (Math.random() - 0.5) * 0.25, y + (Math.random() - 0.5) * 0.15, z + (Math.random() - 0.5) * 0.25,
      (Math.random() - 0.5) * 3, Math.random() * 2.5 + (opts.up ?? 1.5), (Math.random() - 0.5) * 3,
      opts.life ?? 0.5, opts.size ?? 0.12, color, opts.gravity ?? 7, opts.additive ?? false
    );
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.t += dt;
    if (p.t >= p.life) { scene.remove(p.s); p.mat.dispose(); particles.splice(i, 1); continue; }
    p.vy -= p.gravity * dt;
    p.s.position.x += p.vx * dt;
    p.s.position.y = Math.max(0.02, p.s.position.y + p.vy * dt);
    p.s.position.z += p.vz * dt;
    p.mat.opacity = 1 - p.t / p.life;
  }
}

function rayWallDist(x0, z0, dx, dz, maxD) {
  let cx = Math.floor(x0), cz = Math.floor(z0);
  const stepX = dx > 0 ? 1 : -1;
  const stepZ = dz > 0 ? 1 : -1;
  const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : Infinity;
  let tMaxX = dx !== 0 ? (dx > 0 ? (cx + 1 - x0) / dx : (cx - x0) / dx) : Infinity;
  let tMaxZ = dz !== 0 ? (dz > 0 ? (cz + 1 - z0) / dz : (cz - z0) / dz) : Infinity;
  let t = 0;
  for (let i = 0; i < 256; i++) {
    if (cx < 0 || cz < 0 || cx >= W || cz >= H) return maxD;
    if (grid[cz][cx] === '#') return t;
    if (tMaxX < tMaxZ) { t = tMaxX; tMaxX += tDeltaX; cx += stepX; }
    else { t = tMaxZ; tMaxZ += tDeltaZ; cz += stepZ; }
    if (t > maxD) return maxD;
  }
  return maxD;
}

function lineOfSight(x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0;
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-6) return true;
  const steps = Math.ceil(dist / 0.15);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = x0 + dx * t, z = z0 + dz * t;
    if (isWall(Math.floor(x), Math.floor(z))) return false;
  }
  return true;
}

function astar(x0, y0, x1, y1) {
  const key = (x, y) => x + '_' + y;
  const gs = new Map([[key(x0, y0), 0]]);
  const fs = new Map([[key(x0, y0), Math.abs(x0 - x1) + Math.abs(y0 - y1)]]);
  const came = new Map();
  const open = [{ x: x0, y: y0 }];
  let iter = 0;
  while (open.length && iter++ < 2000) {
    let bi = 0, bf = Infinity;
    for (let i = 0; i < open.length; i++) {
      const f = fs.get(key(open[i].x, open[i].y)) ?? Infinity;
      if (f < bf) { bf = f; bi = i; }
    }
    const cur = open.splice(bi, 1)[0];
    if (cur.x === x1 && cur.y === y1) {
      const path = [];
      let k = key(cur.x, cur.y);
      let node = cur;
      path.push(node);
      while (came.has(k)) { node = came.get(k); path.push(node); k = key(node.x, node.y); }
      path.reverse();
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      if (grid[ny][nx] === '#') continue;
      const ng = (gs.get(key(cur.x, cur.y)) ?? 0) + 1;
      const nk = key(nx, ny);
      if (ng < (gs.get(nk) ?? Infinity)) {
        came.set(nk, cur);
        gs.set(nk, ng);
        fs.set(nk, ng + Math.abs(nx - x1) + Math.abs(ny - y1));
        if (!open.some(o => o.x === nx && o.y === ny)) open.push({ x: nx, y: ny });
      }
    }
  }
  return null;
}

function resolveCircle(px, pz, r) {
  const x0 = Math.floor(px - r), x1 = Math.floor(px + r);
  const z0 = Math.floor(pz - r), z1 = Math.floor(pz + r);
  for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) {
    if (!isWall(gx, gz)) continue;
    const cx = Math.max(gx, Math.min(px, gx + 1));
    const cz = Math.max(gz, Math.min(pz, gz + 1));
    const dx = px - cx, dz = pz - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-9) {
      const d = Math.sqrt(d2), push = r - d;
      px += dx / d * push; pz += dz / d * push;
    } else {
      const left = px - gx, right = gx + 1 - px, top = pz - gz, bottom = gz + 1 - pz;
      const m = Math.min(left, right, top, bottom);
      if (m === left) px = gx - r;
      else if (m === right) px = gx + 1 + r;
      else if (m === top) pz = gz - r;
      else pz = gz + 1 + r;
    }
  }
  return [px, pz];
}

const IMP_A = [
  ".......ff.......",
  "......ffff......",
  "..k...kffk...k..",
  "..kk..kffk..kk..",
  ".kkkk.kffk.kkkk.",
  "..kkkkkffkkkkk..",
  "...kkkkkkkkkk...",
  ".r..kkkkkkkk..r.",
  "....kbbbbbbk....",
  "...kbbbbbbbbk...",
  "..kbbbbbbbbbbk..",
  "..kbbbbbbbbbbk..",
  "..kb.bbbbbb.bk..",
  "..kb..bbbb..bk..",
  "..kk...bb...kk..",
  "................"
];
const IMP_B = [
  ".......ff.......",
  "......ffff......",
  "..k...kffk...k..",
  "..kk..kffk..kk..",
  "..kkk.kffk.kkk..",
  "..kkkkkffkkkkk..",
  "...kkkkkkkkkk...",
  ".r..kkkkkkkk..r.",
  "....kbbbbbbk....",
  "...kbbbbbbbbk...",
  "..kbbbbbbbbbbk..",
  "..kbbbbbbbbbbk..",
  "..kb.bbbbbb.bk..",
  "..kb..bbbb..bk..",
  "...k...bb...k...",
  "................"
];
const IMP_DEATH = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  ".....bb.bb......",
  "...bbbbbbbb.....",
  "..bbbbbbbbbb....",
  ".bbbbbbbbbbbb...",
  "..bbkbbbbbkbb...",
  "...bbbbbbbb.....",
  "................",
  "................"
];
const DEMON_A = [
  "................",
  "................",
  "......pppp......",
  ".....pppppp.....",
  "....pppppppp....",
  "..r.pppppppp.r..",
  "...pppppppppp...",
  "...pppppppppp...",
  "...pppppppppp...",
  "...pppwwwwppp...",
  "...pppwwwwppp...",
  "...pppppppppp...",
  "..pppppppppppp..",
  "..pp.pppppp.pp..",
  "..ppp..pp..ppp..",
  "..ppp...p..ppp.."
];
const DEMON_B = [
  "................",
  "................",
  "......pppp......",
  ".....pppppp.....",
  "....pppppppp....",
  "..r.pppppppp.r..",
  "...pppppppppp...",
  "...pwwwwwwwwp...",
  "...pwwwwwwwwp...",
  "...pwwwwwwwwp...",
  "...pwwwwwwwwp...",
  "...pppppppppp...",
  "..pppppppppppp..",
  "..pp.pppppp.pp..",
  "..ppp..pp..ppp..",
  "..ppp...p..ppp.."
];
const DEMON_DEATH = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  ".....pp.pp......",
  "...pppppppp.....",
  "..pppppppppp....",
  ".pppppppppppp...",
  "..ppkpppppkpp...",
  "...pppppppp.....",
  "................",
  "................"
];
const BARON_A = [
  "................",
  "....kk....kk....",
  "...kggk..kggk...",
  "...kgggkkgggk...",
  "....kggggggk....",
  ".....gggggg.....",
  "..r..gggggg..r..",
  ".....gggggg.....",
  ".....gggggg.....",
  "....gggggggg....",
  "....gggggggg....",
  "..gggggggggggg..",
  "..ggg.gggg.ggg..",
  "..gg..gggg..gg..",
  "..ggg..gg..ggg..",
  "................"
];
const BARON_B = [
  "................",
  "....kk....kk....",
  "...kggk..kggk...",
  "...kgggkkgggk...",
  "....kggggggk....",
  ".....gggggg.....",
  "..r..gggggg..r..",
  ".....gggggg.....",
  ".....gggggg.....",
  ".gg..gggggg..gg.",
  "..gg..gggg..gg..",
  "..gggggggggggg..",
  "..ggg.gggg.ggg..",
  "..gg..gggg..gg..",
  "..ggg..gg..ggg..",
  "................"
];
const BARON_DEATH = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  ".....gg.gg......",
  "...gggggggg.....",
  "..gggggggggg....",
  ".gggggggggggg...",
  "..ggkgggggkgg...",
  "...gggggggg.....",
  "................",
  "................"
];

const PAL_IMP = { k: '#16100c', b: '#8a5a32', B: '#b07a44', r: '#ff4030', f: '#ff9a30', w: '#ffe8c8' };
const PAL_DEMON = { k: '#1a1018', p: '#d0507a', P: '#e87a9a', w: '#f0e8d8', r: '#ffe030' };
const PAL_BARON = { k: '#0f1410', g: '#4a7a3a', G: '#6a9a50', r: '#ff4030' };

function artToTex(rowsArr, pal) {
  const c = document.createElement('canvas');
  const S = 4;
  c.width = rowsArr[0].length * S;
  c.height = rowsArr.length * S;
  const g = c.getContext('2d');
  rowsArr.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || !pal[ch]) continue;
      g.fillStyle = pal[ch];
      g.fillRect(x * S, y * S, S, S);
    }
  });
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  return t;
}

const ENEMY_TEX = {
  imp: { a: artToTex(IMP_A, PAL_IMP), b: artToTex(IMP_B, PAL_IMP), death: artToTex(IMP_DEATH, PAL_IMP) },
  demon: { a: artToTex(DEMON_A, PAL_DEMON), b: artToTex(DEMON_B, PAL_DEMON), death: artToTex(DEMON_DEATH, PAL_DEMON) },
  baron: { a: artToTex(BARON_A, PAL_BARON), b: artToTex(BARON_B, PAL_BARON), death: artToTex(BARON_DEATH, PAL_BARON) }
};

const ENEMY_TYPES = {
  imp: { name: 'Imp', hp: 60, speed: 2.7, radius: 0.32, scale: 1.2, attackRange: 13, attackCd: 1.5, damage: 12, projectile: 'fireball', alert: 'impAlert', die: 'impDie' },
  demon: { name: 'Demônio', hp: 90, speed: 4.4, radius: 0.36, scale: 1.3, meleeRange: 1.8, attackCd: 1.0, damage: 16, alert: 'demonAlert', die: 'demonDie' },
  baron: { name: 'Barão', hp: 240, speed: 2.0, radius: 0.42, scale: 1.65, attackRange: 15, attackCd: 1.8, damage: 24, projectile: 'baronBall', alert: 'baronAlert', die: 'baronDie' }
};

const enemies = [];
function createEnemy(def) {
  const t = ENEMY_TYPES[def.type];
  const frames = ENEMY_TEX[def.type];
  const mat = new THREE.SpriteMaterial({ map: frames.a, transparent: true, alphaTest: 0.5 });
  const spr = new THREE.Sprite(mat);
  spr.center.set(0.5, 0);
  spr.scale.set(t.scale, t.scale, 1);
  spr.position.set(def.x, 0, def.z);
  scene.add(spr);
  enemies.push({
    type: t, frames, mat, spr,
    x: def.x, z: def.z, hp: t.hp, radius: t.radius,
    alerted: false, dead: false, corpseT: 0,
    painT: 0, attackT: Math.random() * 0.8, alertCheckT: Math.random(),
    animT: Math.random() * 10, pathT: 0, path: null, wanderT: Math.random() * 2, wanderTarget: null,
    phase: Math.random() * 6.28, lungeT: 0, moving: false
  });
}

function animateEnemySprite(e, t) {
  if (e.moving) e.mat.map = (Math.floor(e.animT * 2.4) % 2 === 0) ? e.frames.a : e.frames.b;
  else e.mat.map = e.frames.a;
  e.spr.position.y = Math.abs(Math.sin(t * 5 + e.phase)) * 0.05;
  e.mat.color.set(e.painT > 0 ? '#ff6a5a' : '#ffffff');
}

function updateEnemy(e, dt, t) {
  if (e.dead) {
    e.corpseT -= dt;
    const k = Math.max(0.6, Math.min(1, e.corpseT / 1.4));
    e.spr.scale.set(e.type.scale * k, e.type.scale * k, 1);
    e.mat.opacity = Math.min(1, e.corpseT / 0.8);
    return;
  }
  e.painT = Math.max(0, e.painT - dt);
  e.attackT = Math.max(0, e.attackT - dt);
  e.lungeT = Math.max(0, e.lungeT - dt);
  e.alertCheckT -= dt;
  e.animT += dt;
  const dxp = player.x - e.x, dzp = player.z - e.z;
  const dist = Math.hypot(dxp, dzp);

  if (!e.alerted) {
    if (e.alertCheckT <= 0) {
      e.alertCheckT = 0.25;
      if (dist < 13 && lineOfSight(e.x, e.z, player.x, player.z)) {
        e.alerted = true;
        if (audio[e.type.alert]) audio[e.type.alert]();
      }
    }
    e.wanderT -= dt;
    if (e.wanderT <= 0) {
      e.wanderT = 2 + Math.random() * 2.5;
      e.wanderTarget = null;
      if (Math.random() < 0.5) {
        for (let i = 0; i < 8; i++) {
          const nx = Math.floor(e.x) + Math.round(Math.random() * 10 - 5);
          const nz = Math.floor(e.z) + Math.round(Math.random() * 10 - 5);
          if (nx >= 0 && nz >= 0 && nx < W && nz < H && !isWall(nx, nz)) {
            e.wanderTarget = { x: nx + 0.5, z: nz + 0.5 };
            break;
          }
        }
      }
    }
    if (e.wanderTarget) {
      const dx = e.wanderTarget.x - e.x, dz = e.wanderTarget.z - e.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.3) e.wanderTarget = null;
      else {
        const step = Math.min(e.type.speed * 0.5 * dt, d);
        e.x += dx / d * step;
        e.z += dz / d * step;
        const r = resolveCircle(e.x, e.z, e.radius);
        e.x = r[0]; e.z = r[1];
        e.moving = true;
        animateEnemySprite(e, t);
        return;
      }
    }
    e.moving = false;
    animateEnemySprite(e, t);
    return;
  }

  const los = lineOfSight(e.x, e.z, player.x, player.z);
  if (los && dist < e.type.attackRange && e.attackT <= 0) {
    if (e.type.meleeRange !== undefined) {
      if (dist < e.type.meleeRange + 0.25) {
        e.attackT = e.type.attackCd;
        e.lungeT = 0.22;
        hurtPlayer(e.type.damage);
        audio.demonBite();
      }
    } else if (e.type.projectile) {
      e.attackT = e.type.attackCd;
      spawnEnemyProjectile(e);
    }
  }

  let tx = player.x, tz = player.z;
  let strafing = false;
  if (e.type.projectile && los && dist < 8) {
    strafing = true;
    const d = dist || 1;
    const nx = dxp / d, nz = dzp / d;
    const s = Math.sin(t * 0.9 + e.phase) * 3;
    if (dist < 4.5) { tx = e.x - nx * 5; tz = e.z - nz * 5; }
    else { tx = player.x + (-nz) * s; tz = player.z + (nx) * s; }
  }

  if (!strafing) {
    e.pathT -= dt;
    if (e.pathT <= 0) {
      e.pathT = 0.55;
      e.path = astar(Math.floor(e.x), Math.floor(e.z), Math.floor(player.x), Math.floor(player.z));
    }
    if (e.path && e.path.length) {
      while (e.path.length > 1 && lineOfSight(e.x, e.z, e.path[1].x + 0.5, e.path[1].y + 0.5)) e.path.shift();
      tx = e.path[0].x + 0.5;
      tz = e.path[0].y + 0.5;
    }
  }

  const mdx = tx - e.x, mdz = tz - e.z;
  const md = Math.hypot(mdx, mdz);
  if (md > 0.08) {
    let sp = e.type.speed;
    if (e.lungeT > 0) sp *= 2.4;
    if (e.type.projectile && dist < 5) sp *= 0.8;
    const step = Math.min(sp * dt, md);
    e.x += mdx / md * step;
    e.z += mdz / md * step;
    const r = resolveCircle(e.x, e.z, e.radius);
    e.x = r[0]; e.z = r[1];
    e.moving = true;
  } else e.moving = false;

  animateEnemySprite(e, t);
}

function separateEnemies() {
  for (let i = 0; i < enemies.length; i++) {
    const a = enemies[i];
    if (a.dead) continue;
    for (let j = i + 1; j < enemies.length; j++) {
      const b = enemies[j];
      if (b.dead) continue;
      const dx = b.x - a.x, dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      const min = a.radius + b.radius + 0.12;
      if (d > 0.001 && d < min) {
        const push = (min - d) / 2;
        a.x -= dx / d * push; a.z -= dz / d * push;
        b.x += dx / d * push; b.z += dz / d * push;
      }
    }
  }
}

function updateEnemies(dt, t) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    updateEnemy(e, dt, t);
    if (e.dead && e.corpseT <= 0) {
      scene.remove(e.spr);
      e.mat.dispose();
      enemies.splice(i, 1);
    }
  }
  separateEnemies();
}

function hurtEnemy(e, dmg) {
  if (e.dead) return;
  e.hp -= dmg;
  e.painT = 0.12;
  e.alerted = true;
  audio.enemyPain();
  burst(e.x, 0.9, e.z, '#c02018', 5, { up: 1.8, life: 0.4, size: 0.1 });
  if (e.hp <= 0) {
    e.dead = true;
    e.corpseT = 3.2;
    e.mat.map = e.frames.death;
    e.mat.alphaTest = 0;
    kills++;
    audio[e.type.die]();
    burst(e.x, 0.8, e.z, '#8a2020', 12, { up: 3, life: 0.6, size: 0.12 });
    checkExit();
  }
}

const projectiles = [];
const plasmaProjs = [];
function spawnEnemyProjectile(e) {
  const isBaron = e.type.projectile === 'baronBall';
  const spr = makeGlowSprite(isBaron ? 0.62 : 0.46, isBaron ? '#7dff9a' : '#ffa040', isBaron ? texBaronBall : texFireball);
  const nx = player.x - e.x, nz = player.z - e.z;
  const d = Math.hypot(nx, nz) || 1;
  const speed = isBaron ? 8 : 9;
  const sx = e.x + nx / d * 0.5, sz = e.z + nz / d * 0.5;
  spr.position.set(sx, 1.05, sz);
  scene.add(spr);
  projectiles.push({ spr, x: sx, z: sz, vx: nx / d * speed, vz: nz / d * speed, life: 3, dmg: e.type.damage, kind: e.type.projectile });
  audio[isBaron ? 'baronBall' : 'fireball']();
}

function spawnPlasma() {
  const spr = makeGlowSprite(0.3, '#7de8ff', texPlasmaGlow);
  const dx = -Math.sin(yaw) * Math.cos(pitch);
  const dy = Math.sin(pitch);
  const dz = -Math.cos(yaw) * Math.cos(pitch);
  const s = 22;
  spr.position.set(player.x, EYE, player.z);
  scene.add(spr);
  plasmaProjs.push({ spr, x: player.x, y: EYE, z: player.z, vx: dx * s, vy: dy * s, vz: dz * s, life: 1.3, trailT: 0 });
}

function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.spr.position.x = p.x;
    p.spr.position.z = p.z;
    p.spr.position.y = 1.05 + Math.sin(p.life * 9) * 0.06;
    let dead = false;
    if (isWall(Math.floor(p.x), Math.floor(p.z)) || p.life <= 0) {
      burst(p.x, 1.0, p.z, p.kind === 'baronBall' ? '#46ff8a' : '#ffa040', 8, { up: 2, life: 0.4, size: 0.1, additive: true });
      dead = true;
    } else {
      const dx = player.x - p.x, dz = player.z - p.z;
      if (dx * dx + dz * dz < 0.36) {
        hurtPlayer(p.dmg);
        burst(p.x, 1.0, p.z, p.kind === 'baronBall' ? '#46ff8a' : '#ffa040', 8, { up: 2, life: 0.4, size: 0.12, additive: true });
        dead = true;
      }
    }
    if (dead) {
      scene.remove(p.spr);
      p.spr.material.dispose();
      projectiles.splice(i, 1);
    }
  }
  for (let i = plasmaProjs.length - 1; i >= 0; i--) {
    const p = plasmaProjs[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.spr.position.set(p.x, p.y, p.z);
    p.trailT -= dt;
    if (p.trailT <= 0) {
      p.trailT = 0.03;
      spawnParticle(p.x, p.y, p.z, 0, 0, 0, 0.25, 0.16, '#7de8ff', 0, true);
    }
    let dead = p.life <= 0 || p.y <= 0.02;
    if (!dead && isWall(Math.floor(p.x), Math.floor(p.z))) {
      burst(p.x, p.y, p.z, '#9aeaff', 7, { up: 2, life: 0.35, size: 0.1, gravity: 3, additive: true });
      dead = true;
    }
    if (!dead) {
      for (const e of enemies) {
        if (e.dead) continue;
        const ddx = e.x - p.x, ddz = e.z - p.z;
        if (ddx * ddx + ddz * ddz < 0.3) {
          hurtEnemy(e, 30);
          burst(p.x, p.y, p.z, '#9aeaff', 7, { up: 2, life: 0.35, size: 0.1, gravity: 3, additive: true });
          dead = true;
          break;
        }
      }
    }
    if (dead) {
      scene.remove(p.spr);
      p.spr.material.dispose();
      plasmaProjs.splice(i, 1);
    }
  }
}

function fireHitscan(ox, oz, dx, dz, range, dmg) {
  const wallT = rayWallDist(ox, oz, dx, dz, range);
  let best = null, bestT = Infinity;
  for (const e of enemies) {
    if (e.dead) continue;
    const ex = e.x - ox, ez = e.z - oz;
    const t = ex * dx + ez * dz;
    if (t < 0 || t > wallT || t >= bestT) continue;
    const px = ox + dx * t, pz = oz + dz * t;
    const dd = (e.x - px) * (e.x - px) + (e.z - pz) * (e.z - pz);
    if (dd < e.radius * e.radius) { best = e; bestT = t; }
  }
  if (best) { hurtEnemy(best, dmg); return true; }
  if (wallT < range) {
    burst(ox + dx * wallT, 1.0, oz + dz * wallT, '#8a8678', 3, { up: 1.2, life: 0.3, size: 0.08, gravity: 4 });
  }
  return false;
}

function fireWeapon() {
  const w = WEAPONS[SLOTS[current]];
  if (switching || fireCd > 0 || gameOver) return;
  if (w.ammo && ammo[w.ammo] <= 0) {
    if (noAmmoMsgT <= 0) {
      noAmmoMsgT = 1.2;
      audio.noAmmo();
      showMsg('SEM MUNICAO!', '#ff7a6a');
    }
    return;
  }
  fireCd = w.cd;
  if (w.ammo) ammo[w.ammo]--;
  kickOffset += w.kick;
  flashT = 1;
  flashLevel = w.light;
  flashLight.color.set(w.flashColor);
  shotsFired++;
  audio[w.sound]();
  if (w.projectile) { spawnPlasma(); return; }
  const cp = Math.cos(pitch);
  for (let i = 0; i < w.pellets; i++) {
    const a = yaw + (Math.random() - 0.5) * 2 * w.spread;
    if (fireHitscan(player.x, player.z, -Math.sin(a) * cp, -Math.cos(a) * cp, 24, w.dmg)) shotsHit++;
  }
}

function updateWeapon(dt) {
  fireCd = Math.max(0, fireCd - dt);
  if (switching) {
    switchT = Math.min(1, switchT + dt * 5);
    if (switchT >= 1) switching = false;
  }
  kickOffset -= kickOffset * Math.min(1, 14 * dt);
  flashT = Math.max(0, flashT - dt * 7);
  flashLevel = Math.max(0, flashLevel - dt * 30);
  flashLight.intensity = flashLevel;
  flashLight.position.set(
    player.x + -Math.sin(yaw) * 0.4,
    EYE - 0.15,
    player.z + -Math.cos(yaw) * 0.4
  );
}

function selectWeapon(i) {
  if (i === current) return;
  if (!owned.has(SLOTS[i])) {
    showMsg('Voce ainda nao tem essa arma', '#ff9a9a', 1.2);
    return;
  }
  current = i;
  switching = true;
  switchT = 0;
  fireCd = Math.max(fireCd, 0.12);
}

function cycleWeapon(dir) {
  const n = SLOTS.length;
  for (let i = 1; i <= n; i++) {
    const idx = (((current + dir * i) % n) + n) % n;
    if (owned.has(SLOTS[idx])) { selectWeapon(idx); return; }
  }
}

function pickupTex(kind) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  g.strokeStyle = '#0a0c0e';
  g.lineWidth = 6;
  g.strokeRect(3, 3, 58, 58);
  if (kind === 'ammo') {
    box(6, 6, 52, 52, '#c9a63c');
    box(6, 6, 52, 12, '#8a6d20');
    box(10, 9, 22, 6, '#ffe9a0');
    box(10, 24, 44, 6, '#6e5314');
    box(10, 40, 44, 6, '#6e5314');
  } else if (kind === 'health') {
    box(6, 6, 52, 52, '#e8e8e0');
    box(20, 12, 24, 40, '#d8382a');
    box(12, 20, 40, 24, '#d8382a');
  } else if (kind === 'shotgun') {
    box(10, 8, 20, 40, '#3a3e46');
    box(6, 40, 28, 14, '#7a5230');
    box(30, 14, 24, 26, '#23252a');
  } else if (kind === 'chaingun') {
    box(8, 10, 48, 36, '#22252b');
    box(10, 6, 10, 20, '#2c2f36');
    box(26, 6, 10, 20, '#2c2f36');
    box(42, 6, 10, 20, '#2c2f36');
    box(14, 28, 36, 10, '#4a3a12');
  } else if (kind === 'plasma') {
    box(8, 12, 48, 30, '#141c2c');
    box(12, 8, 8, 22, '#223046');
    box(44, 8, 8, 22, '#223046');
    const gr = g.createRadialGradient(32, 27, 2, 32, 27, 14);
    gr.addColorStop(0, '#d8f8ff');
    gr.addColorStop(1, 'rgba(80,200,255,0)');
    g.fillStyle = gr;
    g.fillRect(18, 13, 28, 28);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  return t;
}

const pickups = [];
function buildPickup(kind, x, z) {
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: pickupTex(kind), transparent: true, alphaTest: 0.4 }));
  spr.center.set(0.5, 0);
  spr.scale.set(0.55, 0.55, 1);
  spr.position.set(x, 0.3, z);
  scene.add(spr);
  pickups.push({ kind, x, z, spr, phase: Math.random() * 6.28 });
}

function applyPickup(kind) {
  if (kind === 'ammo') {
    ammo.bullets += 30; ammo.shells += 8; ammo.cells += 15;
    showMsg('+30 balas, +8 cartuchos, +15 celulas', '#ffe9a0');
  } else if (kind === 'health') {
    player.hp = Math.min(100, player.hp + 25);
    showMsg('+25 de vida', '#ff7a7a');
  } else if (kind === 'shotgun') {
    const first = !owned.has('shotgun');
    owned.add('shotgun');
    ammo.shells += 12;
    showMsg(first ? 'ESCOPETA ADQUIRIDA!' : '+12 cartuchos', '#ffe9a0');
  } else if (kind === 'chaingun') {
    const first = !owned.has('chaingun');
    owned.add('chaingun');
    ammo.bullets += 50;
    showMsg(first ? 'METRALHADORA ADQUIRIDA!' : '+50 balas', '#ffe9a0');
  } else if (kind === 'plasma') {
    const first = !owned.has('plasma');
    owned.add('plasma');
    ammo.cells += 30;
    showMsg(first ? 'CANHAO DE PLASMA ADQUIRIDO!' : '+30 celulas', '#9aeaff');
  }
  audio.pickup();
}

function updatePickups(dt, t) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.spr.position.y = 0.3 + Math.sin(t * 3 + p.phase) * 0.08;
    const dx = player.x - p.x, dz = player.z - p.z;
    if (dx * dx + dz * dz < 0.75) {
      applyPickup(p.kind);
      scene.remove(p.spr);
      p.spr.material.dispose();
      pickups.splice(i, 1);
    }
  }
}

const exit = { active: false };
if (exitCell) {
  exit.pad = makeGlowSprite(0.9, '#3a7a4a', texExitGlow);
  exit.pad.position.set(exitCell.x, 0.1, exitCell.z);
  scene.add(exit.pad);
  exit.col = makeGlowSprite(1.1, '#2a5a3a', texExitGlow);
  exit.col.center.set(0.5, 0);
  exit.col.scale.set(1.4, 3.2, 1);
  exit.col.position.set(exitCell.x, 0.05, exitCell.z);
  scene.add(exit.col);
  exitLight.position.set(exitCell.x, 1.6, exitCell.z);
  exitLight.intensity = 0;
  scene.add(exitLight);
}

function checkExit() {
  if (kills >= totalEnemies && !exit.active) {
    exit.active = true;
    audio.exitOpen();
    showMsg('SAIDA ABERTA! VA PARA O PONTO VERDE NO MAPA!', '#6dff8a', 4);
  }
}

function updateExit(dt, t) {
  if (!exitCell) return;
  const d = Math.hypot(player.x - exitCell.x, player.z - exitCell.z);
  const pulse = 0.75 + Math.sin(t * 4) * 0.12;
  exit.col.scale.set(1.4 * pulse, 3.2, 1);
  if (exit.active) {
    exit.col.material.color.set('#59ff8f');
    exit.pad.material.color.set('#59ff8f');
    exitLight.intensity = 1.4 + Math.sin(t * 5) * 0.4;
    if (d < 1.05) winGame();
  } else {
    exit.col.material.color.set('#3a4a42');
    exit.pad.material.color.set('#2a3a32');
    exitLight.intensity = 0;
    if (d < 1.1 && exitHintT <= 0) {
      exitHintT = 3;
      showMsg('A saida esta trancada. Elimine todos os inimigos!', '#ff9a6a');
    }
  }
  exitHintT = Math.max(0, exitHintT - dt);
}

function hurtPlayer(d) {
  if (gameOver || !started) return;
  player.hp = Math.max(0, player.hp - d);
  hurtFlash = 1;
  shake = Math.min(shake + 0.3, 0.6);
  audio.hurt();
  if (player.hp <= 0) death();
}

function death() {
  gameOver = true;
  audio.death();
  document.exitPointerLock();
  document.getElementById('screenDead').classList.remove('hidden');
}

function winGame() {
  gameOver = true;
  audio.win();
  document.exitPointerLock();
  const t = Math.round((performance.now() - startTime) / 1000);
  const acc = shotsFired ? Math.round(shotsHit / shotsFired * 100) : 100;
  document.getElementById('winStats').innerHTML = `TEMPO: ${t}s &middot; INIMIGOS: ${kills}/${totalEnemies} &middot; PRECISAO: ${acc}%`;
  document.getElementById('screenWin').classList.remove('hidden');
}

function updatePlayer(dt) {
  let fx = 0, fz = 0;
  if (keys.has('KeyW')) { fx -= Math.sin(yaw); fz -= Math.cos(yaw); }
  if (keys.has('KeyS')) { fx += Math.sin(yaw); fz += Math.cos(yaw); }
  if (keys.has('KeyA')) { fx -= Math.cos(yaw); fz += Math.sin(yaw); }
  if (keys.has('KeyD')) { fx += Math.cos(yaw); fz -= Math.sin(yaw); }
  const len = Math.hypot(fx, fz);
  const running = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const speed = running ? 6.6 : 4.2;
  if (len > 0) {
    fx /= len; fz /= len;
    const sp = speed * dt;
    player.x += fx * sp;
    player.z += fz * sp;
    const r = resolveCircle(player.x, player.z, 0.3);
    player.x = r[0]; player.z = r[1];
    bobPhase += dt * (running ? 11 : 8.5);
  }
  moving = len > 0;
  eyeY = EYE + (moving ? Math.sin(bobPhase) * (running ? 0.05 : 0.035) : 0);
}

const keys = new Set();
function requestLock() {
  try {
    const p = renderer.domElement.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}

const el = {};
['hpNum', 'hpFill', 'ammoBig', 'weaponName', 'ammoLine', 'kills', 'hint', 'vignette', 'message', 'minimap'].forEach(id => { el[id] = document.getElementById(id); });
const slotEls = document.querySelectorAll('.slot');
const screenStart = document.getElementById('screenStart');
const screenPause = document.getElementById('screenPause');
const msgQueue = [];
let msgT = 0;

function showMsg(text, color = '#ffd27a', dur = 2.4) {
  msgQueue.push({ text, color, dur });
}

function updateMsgQueue(dt) {
  if (msgQueue.length && msgT <= 0) {
    const m = msgQueue.shift();
    el.message.textContent = m.text;
    el.message.style.color = m.color;
    msgT = m.dur;
  }
  if (msgT > 0) msgT -= dt;
  el.message.style.opacity = msgT > 0 ? Math.min(1, msgT * 3) : 0;
}

const mmg = el.minimap.getContext('2d');
function drawMinimap() {
  const s = 224 / W;
  mmg.fillStyle = '#0a0c12';
  mmg.fillRect(0, 0, 224, 224);
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    mmg.fillStyle = grid[z][x] === '#' ? '#59606c' : '#10141c';
    mmg.fillRect(x * s, z * s, s, s);
  }
  if (exitCell) {
    mmg.fillStyle = exit.active ? '#46ff8a' : '#3a5a42';
    if (exit.active && Math.sin(performance.now() / 200) > 0) mmg.fillStyle = '#9dffbe';
    mmg.fillRect(exitCell.x * s - 3, exitCell.z * s - 3, 6, 6);
  }
  mmg.fillStyle = '#ffe9a0';
  for (const p of pickups) mmg.fillRect(p.x * s - 1.5, p.z * s - 1.5, 3, 3);
  mmg.fillStyle = '#ff5040';
  for (const e of enemies) if (!e.dead) mmg.fillRect(e.x * s - 2, e.z * s - 2, 4, 4);
  mmg.save();
  mmg.translate(player.x * s, player.z * s);
  mmg.rotate(-yaw);
  mmg.beginPath();
  mmg.moveTo(0, -7);
  mmg.lineTo(-5, 6);
  mmg.lineTo(0, 3);
  mmg.lineTo(5, 6);
  mmg.closePath();
  mmg.fillStyle = '#ffffff';
  mmg.fill();
  mmg.rotate(0.6);
  mmg.fillStyle = 'rgba(255,255,255,0.10)';
  mmg.beginPath();
  mmg.moveTo(0, 0);
  mmg.lineTo(-28, 42);
  mmg.lineTo(28, 42);
  mmg.closePath();
  mmg.fill();
  mmg.rotate(-1.2);
  mmg.beginPath();
  mmg.moveTo(0, 0);
  mmg.lineTo(-28, 42);
  mmg.lineTo(28, 42);
  mmg.closePath();
  mmg.fill();
  mmg.restore();
}

const wctx = document.getElementById('weaponView').getContext('2d');
wctx.imageSmoothingEnabled = false;
const BLOCK = 12, cxW = 240, gy = 300;

function drawGunDef(g, w, t) {
  for (const p of w.parts) {
    g.fillStyle = p.c;
    g.fillRect(cxW + p.x * BLOCK, gy + p.y * BLOCK, p.w * BLOCK, p.h * BLOCK);
  }
  for (const poly of w.polys || []) {
    g.fillStyle = poly.c;
    g.beginPath();
    poly.pts.forEach((pt, i) => {
      if (i === 0) g.moveTo(cxW + pt[0] * BLOCK, gy + pt[1] * BLOCK);
      else g.lineTo(cxW + pt[0] * BLOCK, gy + pt[1] * BLOCK);
    });
    g.closePath();
    g.fill();
  }
  if (w.core) {
    const cxp = cxW + w.core.x * BLOCK, cyp = gy + w.core.y * BLOCK;
    const r = w.core.r * BLOCK * (1 + Math.sin(t * 6) * 0.12);
    const gr = g.createRadialGradient(cxp, cyp, 0, cxp, cyp, r * 2.6);
    gr.addColorStop(0, 'rgba(150,235,255,0.95)');
    gr.addColorStop(0.4, 'rgba(60,180,255,0.45)');
    gr.addColorStop(1, 'rgba(40,120,255,0)');
    g.fillStyle = gr;
    g.fillRect(cxp - r * 2.6, cyp - r * 2.6, r * 5.2, r * 5.2);
    g.fillStyle = '#e8fbff';
    g.fillRect(cxp - r * 0.45, cyp - r * 0.45, r * 0.9, r * 0.9);
  }
}

function drawFlash(g, fx, fy, s, color) {
  g.save();
  g.translate(cxW + fx * BLOCK, gy + fy * BLOCK);
  g.globalCompositeOperation = 'lighter';
  const R = s * BLOCK * 0.55, r = R * 0.35;
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const rad = i % 2 === 0 ? R : r;
    const a = i * Math.PI / 8;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 2.4);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(-R * 2.4, -R * 2.4, R * 4.8, R * 4.8);
  g.restore();
}

function drawWeaponView(t) {
  wctx.clearRect(0, 0, 480, 300);
  if (!started) return;
  const w = WEAPONS[SLOTS[current]];
  const raise = 1 - Math.pow(1 - switchT, 3);
  wctx.save();
  wctx.translate(Math.sin(t * 1.8) * (moving ? 3 : 1), (1 - raise) * 330 + kickOffset);
  drawGunDef(wctx, w, t);
  if (flashT > 0) drawFlash(wctx, w.flash[0], w.flash[1], 1 + flashT * 1.6, w.flashColor);
  wctx.restore();
}

function updateHUD(dt, t) {
  const w = WEAPONS[SLOTS[current]];
  el.hpNum.textContent = Math.ceil(player.hp);
  el.hpFill.style.width = player.hp + '%';
  el.hpFill.style.background = player.hp < 25
    ? 'linear-gradient(#ff5a4a,#801008)'
    : 'linear-gradient(#e85a4a,#a02820)';
  el.ammoBig.textContent = w.ammo ? ammo[w.ammo] : '∞';
  el.weaponName.textContent = w.name;
  el.ammoLine.textContent = `BALAS ${ammo.bullets} · CARTUCHOS ${ammo.shells} · CELULAS ${ammo.cells}`;
  for (const sEl of slotEls) {
    const i = +sEl.dataset.i;
    sEl.classList.toggle('owned', owned.has(SLOTS[i]));
    sEl.classList.toggle('selected', i === current);
  }
  el.kills.textContent = `INIMIGOS: ${kills}/${totalEnemies}`;
  el.hint.textContent = kills >= totalEnemies ? 'SAIDA ABERTA!' : 'Elimine os demonios e encontre a saida.';
  hurtFlash = Math.max(0, hurtFlash - dt * 2.4);
  el.vignette.style.opacity = Math.min(0.95, hurtFlash * 1.3);
  noAmmoMsgT = Math.max(0, noAmmoMsgT - dt);
  updateMsgQueue(dt);
  drawMinimap();
  drawWeaponView(t);
}

addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code.startsWith('Digit')) {
    const n = +e.code.slice(5);
    if (n >= 1 && n <= 4) selectWeapon(n - 1);
  }
  if (e.code === 'KeyM') {
    const m = audio.toggleMute();
    showMsg(m ? 'SOM DESLIGADO' : 'SOM LIGADO', '#c8d0c8', 1.2);
  }
  if (e.code === 'KeyR' && gameOver) location.reload();
  if (e.code === 'Space' || e.code === 'Tab') e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));

document.addEventListener('mousemove', (e) => {
  if (!locked) return;
  yaw -= e.movementX * 0.0022;
  pitch = Math.max(-1.25, Math.min(1.25, pitch - e.movementY * 0.0022));
});
document.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || !locked || gameOver) return;
  mouseDown = true;
  if (!WEAPONS[SLOTS[current]].auto) fireWeapon();
});
document.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseDown = false;
});
addEventListener('wheel', (e) => {
  if (!locked) return;
  cycleWeapon(e.deltaY > 0 ? 1 : -1);
});

document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;
  if (locked) {
    screenStart.classList.add('hidden');
    screenPause.classList.add('hidden');
  } else if (started && !gameOver) {
    screenPause.classList.remove('hidden');
  }
});

document.getElementById('btnStart').addEventListener('click', () => {
  audio.init();
  started = true;
  showMsg('Elimine todos os demonios e encontre a saida!', '#9dff9d', 3.5);
  requestLock();
});
screenPause.addEventListener('click', () => {
  if (!gameOver) requestLock();
});
document.getElementById('btnRestart1').addEventListener('click', () => location.reload());
document.getElementById('btnRestart2').addEventListener('click', () => location.reload());

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

for (const s of spawns.enemies) createEnemy(s);
for (const s of spawns.pickups) buildPickup(s.kind, s.x, s.z);
totalEnemies = enemies.length;

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  if (started && locked && !gameOver) {
    updatePlayer(dt);
    updateWeapon(dt);
    if (mouseDown && WEAPONS[SLOTS[current]].auto) fireWeapon();
    updateEnemies(dt, t);
    updateProjectiles(dt);
    updateParticles(dt);
    updatePickups(dt, t);
    updateExit(dt, t);
    updateHUD(dt, t);
  } else {
    updateHUD(0.0001, t);
  }
  shake = Math.max(0, shake - dt * 2.2);
  const sx = (Math.random() - 0.5) * shake * 0.3;
  const sy = (Math.random() - 0.5) * shake * 0.3;
  camera.position.set(player.x + sx, eyeY + sy, player.z);
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
  renderer.render(scene, camera);
}
animate();
