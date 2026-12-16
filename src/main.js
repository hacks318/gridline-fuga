import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  SAVE_KEY, SPEED_DIV, ROAD_HALF, LANE_X, MAX_UPGRADE, POLICE_BY_PHASE,
  PHASE_DISTANCES, PHASE_REWARDS, TRAFFIC_BY_PHASE,
  WORLDS, CARS, UPGRADE_TYPES, PAINTS, RIMS, NEONS, SPOILERS, DEFAULT_SAVE,
} from './data.js';
import {
  createCarModel, createPoliceModel, createTruckModel,
  createGLBCarModel, createGLBPoliceModel, preloadGLBModels, glbReady,
  TRAFFIC_CAR_SPECS, TRAFFIC_TRUCK_SPECS, policeMats, getGlowTexture,
} from './models.js';
import { createWorldSystem } from './world.js';

/* ==========================================================================
   HELPERS
   ========================================================================== */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const nf = new Intl.NumberFormat('pt-BR');
const money = (n) => `R$ ${nf.format(Math.max(0, Math.round(n)))}`;
const pad2 = (n) => String(n).padStart(2, '0');
const carById = (id) => CARS.find((c) => c.id === id) || CARS[0];
const worldById = (id) => WORLDS.find((w) => w.id === id) || WORLDS[0];

/* ==========================================================================
   SAVE
   ========================================================================== */
function loadSave() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch { raw = null; }
  const data = raw && typeof raw === 'object' ? raw : {};
  const s = { ...JSON.parse(JSON.stringify(DEFAULT_SAVE)), ...data };
  s.money = Math.max(0, Number(s.money) || 0);
  s.ownedCars = Array.isArray(s.ownedCars) ? s.ownedCars.filter((id) => CARS.some((c) => c.id === id)) : [];
  if (!s.ownedCars.includes('lancer-evo-x')) s.ownedCars.unshift('lancer-evo-x');
  if (!s.ownedCars.includes(s.selectedCarId)) s.selectedCarId = s.ownedCars[0];
  if (!WORLDS.some((w) => w.id === s.selectedWorldId)) s.selectedWorldId = 'litoral';
  s.unlockedPhase = clamp(Number(s.unlockedPhase) || 1, 1, 10);
  s.completedPhases = Array.isArray(s.completedPhases)
    ? [...new Set(s.completedPhases.map(Number).filter((n) => n >= 1 && n <= 10))] : [];
  s.upgrades = s.upgrades && typeof s.upgrades === 'object' ? s.upgrades : {};
  s.custom = s.custom && typeof s.custom === 'object' ? s.custom : {};
  s.parts = s.parts && typeof s.parts === 'object' ? s.parts : {};
  for (const id of s.ownedCars) if (s.parts[id] === undefined) s.parts[id] = id;
  s.sound = s.sound !== false;
  return s;
}
let save = loadSave();
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* storage cheio */ }
  syncMoney();
}
function syncMoney() {
  const txt = nf.format(Math.round(save.money));
  $('#money-value').textContent = txt;
  $('#shop-money').textContent = txt;
  $('#garage-money').textContent = txt;
}
const owned = (id) => save.ownedCars.includes(id);
function addOwned(id) {
  const car = carById(id);
  if (!car || owned(id)) return false;
  save.ownedCars.push(id);
  if (save.parts[id] === undefined) save.parts[id] = id;
  return true;
}
function customFor(id) { return save.custom[id] || {}; }
function upgradeLevel(carId, type) {
  const m = save.upgrades[carId];
  return clamp(Number(m && m[type]) || 0, 0, MAX_UPGRADE);
}
function upgradeCost(car, type, level) {
  const def = UPGRADE_TYPES.find((u) => u.id === type);
  if (!def || level >= MAX_UPGRADE) return 0;
  const scale = 1 + Math.floor(car.index / 5) * 0.3;
  return Math.round((def.costs[level] * scale) / 50) * 50;
}
/* peça instalada no carro (retorna o carro doador da peça) */
function partOn(carId) {
  for (const donor of Object.keys(save.parts)) {
    if (save.parts[donor] === carId && CARS.some((c) => c.id === donor)) return carById(donor);
  }
  return null;
}
function carMods(carId) {
  const out = { speed: 0, accel: 0, handling: 0, armor: 0 };
  const donor = partOn(carId);
  if (donor) {
    const mods = donor.part.mods || {};
    for (const k of Object.keys(out)) if (mods[k]) out[k] += mods[k];
  }
  return out;
}
function statsFor(carId) {
  const car = carById(carId);
  const mods = carMods(carId);
  const topSpeed = car.topSpeed * (1 + upgradeLevel(carId, 'motor') * 0.025 + mods.speed);
  const acceleration = car.acceleration * (1 + upgradeLevel(carId, 'turbo') * 0.04 + mods.accel);
  const handling = car.handling * (1 + upgradeLevel(carId, 'pneus') * 0.04 + mods.handling);
  const armor = clamp(car.armor * (1 + mods.armor), 0, 10);
  return {
    topSpeed, acceleration, handling, armor,
    maxSpeed: topSpeed / SPEED_DIV,
    nitroCap: 100 + upgradeLevel(carId, 'nitro') * 16,
    nitroRegen: 4 * (1 + upgradeLevel(carId, 'nitro') * 0.04),
  };
}

/* ==========================================================================
   RENDERER / CENA / MUNDO
   ========================================================================== */
const app = $('#game');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 1300);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const world = createWorldSystem(scene);
let lightRig = null;
function applyLights(w) {
  if (lightRig) {
    for (const l of [lightRig.hemi, lightRig.sun, lightRig.fill]) {
      scene.remove(l);
      if (l.target) scene.remove(l.target);
      if (l.dispose) l.dispose();
    }
  }
  const c = w.lights;
  const hemi = new THREE.HemisphereLight(c.hemi[0], c.hemi[1], c.hemi[2]);
  const sun = new THREE.DirectionalLight(c.sun[0], c.sun[1]);
  sun.position.set(c.sun[2], c.sun[3], c.sun[4]);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 110;
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  sun.shadow.bias = -0.0007;
  sun.shadow.normalBias = 0.02;
  sun.target.position.set(0, 0, -8);
  const fill = new THREE.DirectionalLight(c.fill[0], c.fill[1]);
  fill.position.set(c.fill[2], c.fill[3], c.fill[4]);
  scene.add(hemi, sun, sun.target, fill);
  renderer.toneMappingExposure = c.exposure;
  lightRig = { hemi, sun, fill };
}
function applyWorld() {
  const def = worldById(save.selectedWorldId);
  const built = world.apply(def);
  applyLights(built);
  return built;
}
function focusShadow(x, z) {
  if (!lightRig) return;
  const sun = lightRig.sun;
  sun.position.set(x + 17, 31, z + 19);
  sun.target.position.set(x, 0, z);
}
applyWorld();

/* brilho dos faróis / lanternas */
const glowTex = getGlowTexture();
const headGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xfff0c4, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const tailGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xff3018, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
function addGlow(parent, x, y, z, mat, size = 0.7) {
  const s = new THREE.Sprite(mat);
  s.position.set(x, y, z);
  s.scale.setScalar(size);
  parent.add(s);
  return s;
}
function addCarGlows(built, front = true, rear = true) {
  const x = built.halfL - 0.04;
  if (front) {
    addGlow(built.model, x, 0.58, built.halfW * 0.62, headGlowMat, 0.85);
    addGlow(built.model, x, 0.58, -built.halfW * 0.62, headGlowMat, 0.85);
  }
  if (rear) {
    addGlow(built.model, -x, 0.58, built.halfW * 0.6, tailGlowMat, 0.65);
    addGlow(built.model, -x, 0.58, -built.halfW * 0.6, tailGlowMat, 0.65);
  }
}

/* ==========================================================================
   ÁUDIO (síntese, sem arquivos externos)
   ========================================================================== */
const audio = {
  ctx: null, master: null, engineGain: null, engineFilter: null, engineOscs: [], sirenGain: null,
  noise: null, muted: !save.sound, started: false,
  init() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    filter.connect(gain);
    gain.connect(this.master);
    const o1 = this.ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 58;
    const o2 = this.ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 87;
    const sub = this.ctx.createGain(); sub.gain.value = 0.32;
    o1.connect(filter); o2.connect(sub); sub.connect(filter);
    o1.start(); o2.start();
    this.engineGain = gain; this.engineFilter = filter; this.engineOscs = [o1, o2];

    const sirenOsc = this.ctx.createOscillator(); sirenOsc.type = 'triangle'; sirenOsc.frequency.value = 760;
    const sirenGain = this.ctx.createGain(); sirenGain.gain.value = 0;
    const lfo = this.ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 2.3;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 240;
    lfo.connect(lfoGain); lfoGain.connect(sirenOsc.frequency);
    sirenOsc.connect(sirenGain); sirenGain.connect(this.master);
    sirenOsc.start(); lfo.start();
    this.sirenGain = sirenGain;

    const len = Math.floor(this.ctx.sampleRate * 0.6);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    this.noise = buffer;
    this.started = true;
  },
  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05);
  },
  engine(ratio, on, nitro) {
    if (!this.ctx || !this.engineGain) return;
    const t = this.ctx.currentTime;
    const level = on ? 0.035 + ratio * 0.035 + (nitro ? 0.02 : 0) : 0;
    this.engineGain.gain.setTargetAtTime(level, t, 0.12);
    this.engineFilter.frequency.setTargetAtTime(360 + ratio * 950 + (nitro ? 400 : 0), t, 0.1);
    this.engineOscs[0].frequency.setTargetAtTime(48 + ratio * 118, t, 0.08);
    this.engineOscs[1].frequency.setTargetAtTime(72 + ratio * 176, t, 0.08);
  },
  siren(on) {
    if (!this.ctx || !this.sirenGain) return;
    this.sirenGain.gain.setTargetAtTime(on ? 0.014 : 0, this.ctx.currentTime, 0.2);
  },
  blip(freq = 700, dur = 0.08, type = 'square', vol = 0.055) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  crash() {
    if (!this.ctx || !this.noise) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(); src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
  },
  unlock() {
    this.blip(660, 0.09, 'triangle', 0.06);
    setTimeout(() => this.blip(990, 0.12, 'triangle', 0.06), 100);
    setTimeout(() => this.blip(1320, 0.16, 'triangle', 0.05), 210);
  },
};

/* ==========================================================================
   CARRO DO MENU
   ========================================================================== */
function carSpec(car) {
  return { type: car.type, paint: car.paint, spoiler: car.spoiler, extras: car.extras };
}
function buildPlayerCar(car, opts = {}) {
  /* modelo realista do Sketchfab (quando já baixado) tem prioridade */
  if (car.glbSf && glbReady(car.glbSf)) {
    const glb = createGLBCarModel(car.glbSf, carSpec(car), customFor(car.id), { shadow: !!opts.shadow });
    if (glb) return glb;
  }
  /* modelo 3D baixado de site de modelagem, com reserva procedural */
  if (car.glb && glbReady(car.glb)) {
    const glb = createGLBCarModel(car.glb, carSpec(car), customFor(car.id), { shadow: !!opts.shadow });
    if (glb) return glb;
  }
  return createCarModel(carSpec(car), customFor(car.id), opts);
}
function spinWheels(wheels, amount) {
  for (const wheel of wheels || []) {
    const axis = wheel.userData.spinAxis || 'z';
    wheel.rotation[axis] -= amount;
  }
}
let menuCar = null;
function setMenuCar() {
  if (menuCar) { scene.remove(menuCar.root); menuCar = null; }
  const car = carById(save.selectedCarId);
  queueMicrotask(() => ensureSketchfab(car));
  const built = buildPlayerCar(car, { detail: 'high', shadow: true });
  built.root.position.set(0.6, 0, -16);
  addCarGlows(built, false, true);
  scene.add(built.root);
  menuCar = built;
}
setMenuCar();

function updateMenuCamera(t) {
  if (!menuCar) return;
  const aspect = window.innerWidth / window.innerHeight;
  const a = -2.16 + Math.sin(t * 0.17) * 0.32;
  const r = aspect < 0.8 ? 16.5 : 9.2;
  const px = menuCar.root.position.x;
  const pz = menuCar.root.position.z;
  camera.position.set(px + Math.sin(a) * r, (aspect < 0.8 ? 3.6 : 2.9) + Math.sin(t * 0.11) * 0.14, pz + Math.cos(a) * r);
  const shift = aspect < 0.8 ? 0.2 : 2.7;
  camera.lookAt(px - shift, 0.9, pz - 1.2);
  camera.fov = aspect < 0.8 ? 55 : 48;
  camera.updateProjectionMatrix();
  focusShadow(px, pz);
}
/* ==========================================================================
   ESTÚDIO 3D (miniaturas + showroom ao vivo)
   ========================================================================== */
const studioRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
studioRenderer.setPixelRatio(1);
studioRenderer.outputColorSpace = THREE.SRGBColorSpace;
studioRenderer.toneMapping = THREE.ACESFilmicToneMapping;
studioRenderer.toneMappingExposure = 0.98;
studioRenderer.setClearColor(0x000000, 0);
const studioScene = new THREE.Scene();
const studioCamera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 80);
studioCamera.position.set(0, 2.5, 6.65);
studioCamera.lookAt(0, 0.72, 0);
const studioPmrem = new THREE.PMREMGenerator(studioRenderer);
studioScene.environment = studioPmrem.fromScene(new RoomEnvironment(), 0.04).texture;
studioScene.add(new THREE.HemisphereLight(0xffffff, 0x1a2026, 0.8));
const studioKey = new THREE.DirectionalLight(0xffffff, 1.7);
studioKey.position.set(5, 8, 6);
studioScene.add(studioKey);
const studioFill = new THREE.DirectionalLight(0xffa273, 1.1);
studioFill.position.set(-6, 4, 3);
studioScene.add(studioFill);
const studioRim = new THREE.DirectionalLight(0x7fdcff, 1.0);
studioRim.position.set(2, 5, -7);
studioScene.add(studioRim);

function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,.62)');
  g.addColorStop(0.55, 'rgba(0,0,0,.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const studioShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(7.2, 4.6),
  new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false }),
);
studioShadow.rotation.x = -Math.PI / 2;
studioShadow.position.y = 0.012;
studioScene.add(studioShadow);
const studioPivot = new THREE.Group();
studioScene.add(studioPivot);

const thumbs = {};
const studioState = { visible: false, slot: null, carId: null, car: null, drag: null, lastDrag: 0 };
function showStudioCar(car, detail = 'high') {
  if (studioState.car) studioPivot.remove(studioState.car.root);
  const built = buildPlayerCar(car, { detail, shadow: false });
  studioPivot.add(built.root);
  studioState.car = built;
}
function sizeStudioToSlot(slot) {
  if (!slot) return;
  const w = slot.clientWidth;
  const h = slot.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  studioRenderer.setPixelRatio(1);
  studioRenderer.setSize(Math.max(2, Math.round(w * dpr)), Math.max(2, Math.round(h * dpr)), false);
  studioCamera.aspect = w / h;
  studioCamera.updateProjectionMatrix();
}
function mountStudio(slot, carId) {
  if (!slot) return;
  slot.appendChild(studioRenderer.domElement);
  studioState.visible = true;
  studioState.slot = slot;
  if (studioState.carId !== carId || !studioState.car) {
    studioState.carId = carId;
    studioPivot.rotation.y = 2.45;
    showStudioCar(carById(carId), 'high');
  }
  requestAnimationFrame(() => sizeStudioToSlot(slot));
}
function updateStudio(dt) {
  if (!studioState.visible) return;
  if (!studioState.drag && performance.now() - studioState.lastDrag > 2600) {
    studioPivot.rotation.y += dt * 0.34;
  }
  studioRenderer.render(studioScene, studioCamera);
}
for (const sel of ['#shop-studio', '#garage-studio']) {
  const el = $(sel);
  el.addEventListener('pointerdown', (e) => {
    if (!studioState.visible || !studioState.car) return;
    studioState.drag = { id: e.pointerId, x: e.clientX, rot: studioPivot.rotation.y };
    studioState.lastDrag = performance.now();
    try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  });
}
window.addEventListener('pointermove', (e) => {
  const d = studioState.drag;
  if (!d || e.pointerId !== d.id) return;
  studioPivot.rotation.y = d.rot + (e.clientX - d.x) * 0.011;
  studioState.lastDrag = performance.now();
});
function endStudioDrag(e) {
  if (!studioState.drag) return;
  studioState.drag = null;
  studioState.lastDrag = performance.now();
}
window.addEventListener('pointerup', endStudioDrag);
window.addEventListener('pointercancel', endStudioDrag);

async function buildThumbnails(progress) {
  studioRenderer.setPixelRatio(1);
  studioRenderer.setSize(360, 220, false);
  studioCamera.aspect = 360 / 220;
  studioCamera.position.set(0, 2.5, 6.65);
  studioCamera.lookAt(0, 0.72, 0);
  studioCamera.updateProjectionMatrix();
  for (let i = 0; i < CARS.length; i++) {
    showStudioCar(CARS[i], 'med');
    studioPivot.rotation.y = 2.45;
    studioRenderer.render(studioScene, studioCamera);
    thumbs[CARS[i].id] = studioRenderer.domElement.toDataURL('image/png');
    if (progress) progress((i + 1) / CARS.length, CARS[i]);
    if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
  }
  studioState.carId = null;
}

/* Modelos realistas do Sketchfab: carregam sob demanda (são maiores),
   para o jogo abrir rápido no celular. Ao chegarem, a miniatura e o
   carro exibido são atualizados na hora. */
const sfLoading = new Set();
function regenerateThumb(car) {
  const slot = studioState.slot;
  const prevW = studioRenderer.domElement.width;
  const prevH = studioRenderer.domElement.height;
  studioRenderer.setPixelRatio(1);
  studioRenderer.setSize(360, 220, false);
  studioCamera.aspect = 360 / 220;
  studioCamera.position.set(0, 2.5, 6.65);
  studioCamera.lookAt(0, 0.72, 0);
  studioCamera.updateProjectionMatrix();
  showStudioCar(car, 'med');
  studioPivot.rotation.y = 2.45;
  studioRenderer.render(studioScene, studioCamera);
  thumbs[car.id] = studioRenderer.domElement.toDataURL('image/png');
  if (slot && studioState.visible) {
    sizeStudioToSlot(slot);
    if (prevW) studioRenderer.setSize(prevW, prevH, false);
  }
}
function ensureSketchfab(car) {
  const key = car && car.glbSf;
  if (!key || glbReady(key) || sfLoading.has(key)) return;
  sfLoading.add(key);
  preloadGLBModels([key]).then(() => {
    sfLoading.delete(key);
    if (!glbReady(key)) return;
    regenerateThumb(car);
    if (save.selectedCarId === car.id && !race.active) setMenuCar();
    if (currentView === 'shop') renderShop();
    if (studioState.visible && studioState.carId === car.id && studioState.slot) {
      studioState.carId = null;
      mountStudio(studioState.slot, car.id);
    }
  }).catch(() => sfLoading.delete(key));
}

/* ==========================================================================
   UI GERAL
   ========================================================================== */
let toastTimer = 0;
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}
function soundButton() {
  const b = $('#sound-toggle');
  b.classList.toggle('on', save.sound);
  b.textContent = save.sound ? '♫' : '♪';
  b.setAttribute('aria-label', save.sound ? 'Desligar som' : 'Ligar som');
}
function renderHome() {
  const car = carById(save.selectedCarId);
  const w = worldById(save.selectedWorldId);
  $('#hero-car-name').textContent = car.short;
  $('#hero-car-tag').textContent = car.tag;
  $('#hero-world-name').textContent = w.name;
  const next = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((n) => !save.completedPhases.includes(n)) || 10;
  $('#hero-phase-label').textContent = `FASE ${next} DE 10`;
  const pct = Math.round((save.completedPhases.length / 10) * 100);
  $('#hero-phase-pct').textContent = `${pct}%`;
  $('#hero-phase-bar').style.width = `${pct}%`;
  syncMoney();
  soundButton();
}
function renderPhases() {
  const w = worldById(save.selectedWorldId);
  $('#phase-list').innerHTML = PHASE_DISTANCES.map((dist, i) => {
    const n = i + 1;
    const cops = POLICE_BY_PHASE[i];
    const reward = Math.round(PHASE_REWARDS[i] * w.mult);
    const car = CARS[n] || CARS[CARS.length - 1];
    const done = save.completedPhases.includes(n);
    const unlocked = n <= save.unlockedPhase;
    const current = !done && n === save.unlockedPhase;
    const cls = done ? 'completed' : current ? 'current' : unlocked ? '' : 'locked';
    const status = done ? 'CONCLUÍDA' : current ? 'JOGAR' : unlocked ? 'REPETIR' : 'BLOQUEADA';
    const play = done ? '↻' : unlocked ? '▶' : '🔒';
    return `
      <button class="phase-card ${cls}" type="button" data-phase="${n}" ${unlocked ? '' : 'disabled'}>
        <span class="phase-num">${pad2(n)}</span>
        <span class="phase-copy">
          <strong>FUGA ${pad2(n)}</strong>
          <span class="phase-meta">
            <span class="phase-cops"><i></i>${cops} ${cops > 1 ? 'POLICIAIS' : 'POLICIAL'}</span>
            <span><b>${nf.format(dist)} m</b></span>
            <span><b>${money(reward)}</b></span>
          </span>
          <span class="phase-unlock">LIBERA: ${car.short}</span>
        </span>
        <span class="phase-right">
          <span class="phase-reward">${money(reward)}</span>
          <span class="phase-status">${status}</span>
          <span class="phase-play">${play}</span>
        </span>
      </button>`;
  }).join('');
}
function renderWorlds() {
  $('#world-list').innerHTML = WORLDS.map((w) => {
    const selected = w.id === save.selectedWorldId;
    const traffic = w.traffic > 1.2 ? 'PESADO' : w.traffic > 1.05 ? 'MÉDIO' : 'LEVE';
    return `
      <button class="world-card ${selected ? 'selected' : ''}" type="button" data-world="${w.id}" data-theme="${w.theme}">
        <span class="world-art">
          <span class="world-badge">${w.difficulty}</span>
          <span class="world-check">✓</span>
        </span>
        <span class="world-copy">
          <span class="world-sub">${w.subtitle}</span>
          <strong>${w.name}</strong>
          <span class="world-desc">${w.description}</span>
          <span class="world-stats">
            <span>DINHEIRO<b>×${w.mult.toFixed(2).replace('.', ',')}</b></span>
            <span>TRÂNSITO<b>${traffic}</b></span>
            <span>FASE 1<b>${money(PHASE_REWARDS[0] * w.mult)}</b></span>
          </span>
        </span>
      </button>`;
  }).join('');
}
function selectWorld(id) {
  if (save.selectedWorldId === id) return;
  save.selectedWorldId = id;
  persist();
  applyWorld();
  setMenuCar();
  renderHome();
  renderWorlds();
  renderPhases();
  const w = worldById(id);
  audio.blip(560, 0.06, 'triangle', 0.03);
  toast(`${w.name} selecionado — recompensa ×${w.mult.toFixed(2).replace('.', ',')}`);
}
let currentView = 'home';
function showView(view) {
  if (race.active) return;
  currentView = view;
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));
  $$('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  $$('.view-panel').forEach((v) => { v.scrollTop = 0; });
  studioState.visible = false;
  if (view === 'home') renderHome();
  if (view === 'phases') renderPhases();
  if (view === 'worlds') renderWorlds();
  if (view === 'shop') {
    if (!shopPreviewId) shopPreviewId = save.selectedCarId;
    ensureSketchfab(carById(shopPreviewId));
    renderShop();
    mountStudio($('#shop-studio'), shopPreviewId);
  }
  if (view === 'garage') {
    garageCarId = save.selectedCarId;
    ensureSketchfab(carById(garageCarId));
    renderGarage();
    mountStudio($('#garage-studio'), garageCarId);
  }
}
/* ==========================================================================
   LOJA
   ========================================================================== */
let shopPreviewId = save.selectedCarId;
function statRows(car) {
  const rows = [
    ['VELOCIDADE', `${Math.round(car.topSpeed)} km/h`, car.topSpeed / 440],
    ['ACELERAÇÃO', car.acceleration.toFixed(1), car.acceleration / 10],
    ['CURVA', car.handling.toFixed(1), car.handling / 10],
    ['BLINDAGEM', car.armor.toFixed(1), car.armor / 10],
  ];
  return rows.map(([label, value, ratio]) => `
    <div class="stat-bar-row">
      <span>${label}</span>
      <span class="stat-track"><span style="width:${clamp(ratio, 0.04, 1) * 100}%"></span></span>
      <b>${value}</b>
    </div>`).join('');
}
function renderShop() {
  const car = carById(shopPreviewId);
  const isOwned = owned(car.id);
  const equipped = save.selectedCarId === car.id;
  const phaseLocked = !isOwned && car.unlock === 'phase';
  const affordable = save.money >= car.price;
  $('#shop-index').textContent = `${pad2(car.index + 1)} / 30`;
  $('#shop-name').textContent = car.short;
  $('#shop-tagline').textContent = `${car.brand} · ${car.tag}`;
  $('#shop-stats').innerHTML = statRows(car);
  const tag = $('#shop-tag');
  tag.className = `studio-tag${isOwned ? ' owned' : phaseLocked ? ' locked' : ''}`;
  tag.textContent = equipped ? 'SEU CARRO EQUIPADO' : isOwned ? 'SEU CARRO' : phaseLocked ? 'PRÊMIO DE FASE' : 'À VENDA';
  const price = $('#shop-price');
  if (car.unlock === 'starter') {
    price.className = 'price owned';
    price.innerHTML = `<small>CARRO INICIAL</small>GRÁTIS`;
  } else if (isOwned) {
    price.className = 'price owned';
    price.innerHTML = `<small>SITUAÇÃO</small>${equipped ? 'EQUIPADO' : 'NA GARAGEM'}`;
  } else if (phaseLocked) {
    price.className = 'price locked';
    price.innerHTML = `<small>LIBERA NA</small>FASE ${pad2(car.unlockPhase)}`;
  } else {
    price.className = 'price';
    price.innerHTML = `<small>PREÇO</small>${money(car.price)}`;
  }
  const action = $('#shop-action');
  action.classList.remove('is-owned', 'is-locked');
  action.disabled = false;
  if (isOwned) {
    action.classList.add('is-owned');
    if (equipped) {
      action.innerHTML = `<span>IR PARA A GARAGEM</span><span class="arrow">→</span>`;
    } else {
      action.innerHTML = `<span>EQUIPAR ESTE CARRO</span><span class="arrow">✓</span>`;
    }
  } else if (phaseLocked) {
    action.classList.add('is-locked');
    action.disabled = true;
    action.innerHTML = `<span>COMPLETE A FASE ${pad2(car.unlockPhase)}</span><span class="arrow">🔒</span>`;
  } else if (affordable) {
    action.innerHTML = `<span>COMPRAR POR ${money(car.price)}</span><span class="arrow">→</span>`;
  } else {
    action.classList.add('is-locked');
    action.disabled = true;
    action.innerHTML = `<span>FALTAM ${money(car.price - save.money)}</span><span class="arrow">🔒</span>`;
  }
  $('#shop-hint').textContent = isOwned
    ? 'Troque a cor, as rodas, o aerofólio e o neon na garagem. As peças de outros carros podem ser instaladas aqui.'
    : phaseLocked
      ? `Vença a fase ${car.unlockPhase} no modo fuga para receber este carro de graça.`
      : affordable
        ? 'Compre e o carro é equipado na hora. Personalize na garagem.'
        : 'Corra em qualquer fase para juntar dinheiro. Mundos mais difíceis pagam mais.';
  const ownedCount = save.ownedCars.length;
  $('#shop-count').textContent = `${ownedCount} DE 30 DESBLOQUEADOS`;
  $('#shop-list').innerHTML = CARS.map((c) => {
    const has = owned(c.id);
    const lock = c.unlock === 'phase' && !has;
    const sel = c.id === car.id;
    const eq = c.id === save.selectedCarId;
    const priceLabel = has ? (eq ? 'EM USO' : 'SEU') : lock ? `FASE ${pad2(c.unlockPhase)}` : money(c.price);
    return `
      <button class="shop-card ${sel ? 'selected' : ''} ${has ? 'owned' : ''} ${lock ? 'locked' : ''} ${eq ? 'equipped' : ''}" type="button" data-shop="${c.id}">
        <span class="shop-thumb">
          ${thumbs[c.id] ? `<img src="${thumbs[c.id]}" alt="${c.short}" loading="lazy" />` : '<span class="thumb-fallback">🏎</span>'}
          ${has ? '' : `<span class="shop-lock">${lock ? pad2(c.unlockPhase) : '🔒'}</span>`}
        </span>
        <span class="shop-card-copy">
          <small>${c.brand} · ${pad2(c.index + 1)}</small>
          <strong>${c.short}</strong>
          <span class="shop-card-price ${has ? (eq ? 'owned' : 'owned') : (affordable ? (save.money >= c.price ? '' : 'insufficient') : 'insufficient')}">${priceLabel}</span>
        </span>
      </button>`;
  }).join('');
  syncMoney();
}
function selectShopCar(id) {
  shopPreviewId = id;
  ensureSketchfab(carById(id));
  renderShop();
  if (currentView === 'shop') mountStudio($('#shop-studio'), id);
  audio.blip(440, 0.035, 'triangle', 0.02);
}
function equipCar(id) {
  save.selectedCarId = id;
  persist();
  setMenuCar();
  renderHome();
  renderShop();
  audio.blip(680, 0.07, 'triangle', 0.04);
  toast(`${carById(id).name} equipado!`);
}
function shopAction() {
  const car = carById(shopPreviewId);
  if (owned(car.id)) {
    if (save.selectedCarId === car.id) showView('garage');
    else equipCar(car.id);
    return;
  }
  if (car.unlock === 'phase') {
    toast(`Conclua a fase ${car.unlockPhase} para liberar o ${car.short}.`);
    return;
  }
  if (save.money < car.price) {
    toast(`Faltam ${money(car.price - save.money)}. Corra para juntar dinheiro.`);
    return;
  }
  save.money -= car.price;
  addOwned(car.id);
  save.selectedCarId = car.id;
  persist();
  setMenuCar();
  renderHome();
  renderShop();
  renderPhases();
  mountStudio($('#shop-studio'), car.id);
  audio.unlock();
  toast(`${car.name} comprado e equipado!`);
}

/* ==========================================================================
   GARAGEM
   ========================================================================== */
let garageCarId = save.selectedCarId;
let garageTab = 'upgrades';
function modText(mods) {
  const bits = [];
  if (mods.speed) bits.push(`+${Math.round(mods.speed * 100)}% vel. máxima`);
  if (mods.accel) bits.push(`+${Math.round(mods.accel * 100)}% aceleração`);
  if (mods.handling) bits.push(`+${Math.round(mods.handling * 100)}% curva`);
  if (mods.armor) bits.push(`+${Math.round(mods.armor * 100)}% blindagem`);
  return bits.join(' · ') || 'Item de coleção';
}
function renderGarage() {
  if (!owned(garageCarId)) garageCarId = save.selectedCarId;
  const car = carById(garageCarId);
  $('#garage-car-name').textContent = car.short;
  $('#garage-car-class').textContent = `${car.brand} · ${car.tag}`;
  const btn = $('#garage-equip');
  if (save.selectedCarId === car.id) {
    btn.classList.add('is-owned');
    btn.innerHTML = `<span>EQUIPADO</span><span class="arrow">✓</span>`;
  } else {
    btn.classList.remove('is-owned');
    btn.innerHTML = `<span>EQUIPAR</span><span class="arrow">↗</span>`;
  }
  /* garagem segue a ordem oficial da lista: 1º o Lancer, depois a sequência */
  const ownedOrdered = [...save.ownedCars].sort((a, b) => carById(a).index - carById(b).index);
  $('#garage-car-picker').innerHTML = ownedOrdered.map((id) => {
    const c = carById(id);
    return `
      <button class="garage-chip ${id === car.id ? 'selected' : ''}" type="button" data-car="${id}" title="${c.name}">
        ${thumbs[id] ? `<img src="${thumbs[id]}" alt="${c.short}" loading="lazy" />` : '<span style="font-size:18px">🏎</span>'}
        <span>${c.short}</span>
      </button>`;
  }).join('');
  syncMoney();
  renderGarageTab();
}
function setGarageTab(tab) {
  garageTab = tab;
  $$('#garage-tabs .tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  renderGarageTab();
}
function renderGarageTab() {
  $('#garage-tab-upgrades').classList.toggle('hidden', garageTab !== 'upgrades');
  $('#garage-tab-style').classList.toggle('hidden', garageTab !== 'style');
  $('#garage-tab-parts').classList.toggle('hidden', garageTab !== 'parts');
  if (garageTab === 'upgrades') renderUpgrades();
  else if (garageTab === 'style') renderStyle();
  else renderParts();
}
function renderUpgrades() {
  const car = carById(garageCarId);
  const s = statsFor(car.id);
  let html = `
    <div class="parts-current">
      <small>PREPARAÇÃO ATUAL</small>
      <strong>${Math.round(s.topSpeed)} km/h · ${s.acceleration.toFixed(1)} ACEL</strong>
      <span>Curva ${s.handling.toFixed(1)} · Blindagem ${s.armor.toFixed(1)} · Nitro ${Math.round(s.nitroCap)}</span>
    </div>`;
  html += UPGRADE_TYPES.map((t) => {
    const lvl = upgradeLevel(car.id, t.id);
    const maxed = lvl >= MAX_UPGRADE;
    const cost = maxed ? 0 : upgradeCost(car, t.id, lvl);
    const can = !maxed && save.money >= cost;
    return `
      <div class="upgrade-item">
        <div class="upgrade-top"><strong>${t.name}</strong><small>NÍVEL ${lvl} / ${MAX_UPGRADE}</small></div>
        <div class="pips">${Array.from({ length: MAX_UPGRADE }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('')}</div>
        <div class="upgrade-bottom">
          <p class="upgrade-desc">${t.desc}</p>
          <button class="upgrade-buy ${maxed ? 'maxed' : ''}" type="button" data-upgrade="${t.id}" ${maxed || !can ? 'disabled' : ''} title="${maxed ? 'Nível máximo' : money(cost)}">
            ${maxed ? 'MÁXIMO' : money(cost)}
          </button>
        </div>
      </div>`;
  }).join('');
  $('#garage-tab-upgrades').innerHTML = html;
}
function buyUpgrade(type) {
  const car = carById(garageCarId);
  const lvl = upgradeLevel(car.id, type);
  if (lvl >= MAX_UPGRADE) return;
  const cost = upgradeCost(car, type, lvl);
  if (save.money < cost) { toast(`Faltam ${money(cost - save.money)} para este upgrade.`); return; }
  save.money -= cost;
  save.upgrades[car.id] = save.upgrades[car.id] || {};
  save.upgrades[car.id][type] = lvl + 1;
  persist();
  audio.blip(760, 0.08, 'square', 0.04);
  renderGarage();
  renderHome();
  toast(`${UPGRADE_TYPES.find((u) => u.id === type).name} nível ${lvl + 1} instalado!`);
}
function renderStyle() {
  const car = carById(garageCarId);
  const c = customFor(car.id);
  const paint = c.paint || car.paint;
  const paintName = PAINTS.find((p) => p.value.toLowerCase() === paint.toLowerCase());
  const rim = c.rim || '#cfd5db';
  const spoiler = c.spoiler || 'stock';
  const neon = c.neon || 'none';
  const html = `
    <div class="custom-group">
      <div class="custom-label"><span>COR DA LATARIA</span><span><b>${paintName ? paintName.name : 'Original'}</b> <button class="link-btn" type="button" data-reset="paint">PADRÃO</button></span></div>
      <div class="swatches">
        ${PAINTS.map((p) => `<button class="swatch ${paint.toLowerCase() === p.value.toLowerCase() ? 'selected' : ''}" type="button" data-paint="${p.value}" style="background:${p.value}" title="${p.name}"></button>`).join('')}
      </div>
    </div>
    <div class="custom-group">
      <div class="custom-label"><span>COR DAS RODAS</span><span><b>${(RIMS.find((r) => r.value === rim) || { name: 'Personalizada' }).name}</b> <button class="link-btn" type="button" data-reset="rim">PADRÃO</button></span></div>
      <div class="swatches">
        ${RIMS.map((r) => `<button class="swatch ${rim === r.value ? 'selected' : ''}" type="button" data-rim="${r.value}" style="background:${r.value}" title="${r.name}"></button>`).join('')}
      </div>
    </div>
    <div class="custom-group">
      <div class="custom-label"><span>AEROFÓLIO</span><b>${(SPOILERS.find((s) => s.id === spoiler) || SPOILERS[0]).name}</b></div>
      <div class="option-row">
        ${SPOILERS.map((s) => `<button class="option-btn ${spoiler === s.id ? 'selected' : ''}" type="button" data-spoiler="${s.id}">${s.name}</button>`).join('')}
      </div>
    </div>
    <div class="custom-group">
      <div class="custom-label"><span>NEON INFERIOR</span><b>${(NEONS.find((n) => n.value === neon) || NEONS[0]).name}</b></div>
      <div class="swatches">
        ${NEONS.map((n) => `<button class="swatch ${neon === n.value ? 'selected' : ''}" type="button" data-neon="${n.value}" style="background:${n.value === 'none' ? '#0b1114' : n.value}" title="${n.name}">${n.value === 'none' ? '<span style="font-size:13px;color:#9aa3a0">×</span>' : ''}</button>`).join('')}
      </div>
    </div>
    <p class="panel-hint">As alterações aparecem no showroom 3D na hora e valem para as corridas.</p>`;
  $('#garage-tab-style').innerHTML = html;
}
function setCustom(key, value) {
  const car = carById(garageCarId);
  const c = save.custom[car.id] || {};
  if (value === null) delete c[key];
  else c[key] = value;
  if (Object.keys(c).length) save.custom[car.id] = c;
  else delete save.custom[car.id];
  persist();
  studioState.carId = null;
  mountStudio($('#garage-studio'), car.id);
  renderStyle();
  renderShop();
  audio.blip(520, 0.035, 'triangle', 0.025);
}
function renderParts() {
  const car = carById(garageCarId);
  const installed = partOn(car.id);
  let html = `
    <div class="parts-current">
      <small>PEÇA INSTALADA NESTE CARRO</small>
      <strong>${installed ? installed.part.name : 'NENHUMA'}</strong>
      <span>${installed ? `Doada pelo ${installed.short} · ${modText(installed.part.mods)}` : 'Instale uma peça de outro carro da sua garagem.'}</span>
    </div>
    <div class="parts-list">`;
  html += [...save.ownedCars].sort((a, b) => carById(a).index - carById(b).index).map((id) => {
    const donor = carById(id);
    const holderId = save.parts[id] || id;
    const holder = carById(holderId);
    const here = holderId === car.id;
    return `
      <div class="part-row">
        <span class="part-gem">⚙</span>
        <span class="part-copy">
          <strong>${donor.part.name}</strong>
          <small>${donor.short} · ${modText(donor.part.mods)}</small>
        </span>
        <span class="part-holder">${here ? 'AQUI' : `EM <b>${holder.short}</b>`}</span>
        <button class="part-action ${here ? 'installed' : ''}" type="button" data-part="${donor.id}" ${here ? 'disabled' : ''}>${here ? 'INSTALADA' : 'INSTALAR'}</button>
      </div>`;
  }).join('');
  html += '</div>';
  $('#garage-tab-parts').innerHTML = html;
}
function installPart(donorId) {
  const donor = carById(donorId);
  if (!donor || !owned(donorId)) return;
  const target = garageCarId;
  const current = partOn(target);
  if (current && current.id !== donorId) save.parts[current.id] = current.id;
  save.parts[donorId] = target;
  persist();
  audio.blip(820, 0.09, 'square', 0.04);
  renderParts();
  toast(`${donor.part.name} instalada no ${carById(target).short}.`);
}
function equipGarageCar() {
  if (save.selectedCarId === garageCarId) { toast('Este carro já está equipado.'); return; }
  save.selectedCarId = garageCarId;
  persist();
  setMenuCar();
  renderHome();
  renderGarage();
  audio.blip(690, 0.08, 'triangle', 0.04);
  toast(`${carById(garageCarId).name} equipado!`);
}
/* ==========================================================================
   CORRIDA — ESTADO, TRÂNSITO E POLÍCIA
   ========================================================================== */
const PLAYER_Z = -6;
const PLAYER_MIN_X = -4.75;
const PLAYER_MAX_X = 4.75;
const raceGroup = new THREE.Group();
scene.add(raceGroup);
let player = null;
const race = {
  active: false, paused: false, state: 'idle', phase: 1,
  distanceGoal: 1000, traveled: 0, speed: 0, x: 0, vx: 0,
  nitro: 100, maxNitro: 100, health: 100, invuln: 0, shake: 0,
  bonus: 0, combo: 0, comboTimer: 0, busted: 0, countdown: 0, elapsed: 0,
  traffic: [], cops: [], stats: null, car: null, worldDef: null,
  steer: 0, braking: false, nitroInput: false, lastCount: 0, hudTimer: 0,
};
const input = { left: false, right: false, brake: false, nitro: false };
const trafficPool = { cars: [], trucks: [] };
const copPool = [];
const TRAFFIC_GLB_CARS = [
  ['kenney/sedan', 'sedan'], ['kenney/taxi', 'sedan'], ['kenney/van', 'sedan'],
  ['kenney/suv', 'hatch'], ['kenney/hatchback-sports', 'hatch'], ['kenney/sedan-sports', 'sedan'],
];
function buildTrafficPool() {
  if (trafficPool.cars.length) return;
  for (let i = 0; i < 12; i++) {
    const [key, type] = TRAFFIC_GLB_CARS[i % TRAFFIC_GLB_CARS.length];
    let built = glbReady(key) ? createGLBCarModel(key, { type, paint: '#ffffff' }, {}, { tint: false }) : null;
    if (!built) built = createCarModel(TRAFFIC_CAR_SPECS[i % TRAFFIC_CAR_SPECS.length], {}, { detail: 'low' });
    built.root.visible = false;
    built.busy = false;
    addCarGlows(built, true, true);
    raceGroup.add(built.root);
    trafficPool.cars.push(built);
  }
  const truckKeys = ['kenney/truck', 'kenney/delivery'];
  for (let i = 0; i < TRAFFIC_TRUCK_SPECS.length; i++) {
    const spec = TRAFFIC_TRUCK_SPECS[i];
    const key = truckKeys[i % truckKeys.length];
    let built = glbReady(key)
      ? createGLBCarModel(key, { type: 'sedan', paint: '#ffffff' }, {}, { tint: false, targetWidth: 2.35 })
      : null;
    if (!built) {
      built = createTruckModel(spec.kind, { detail: 'low', cabColor: spec.cabColor, cargoColor: spec.cargoColor });
      addGlow(built.model, built.halfL + 0.02, 1.05, 0.86, headGlowMat, 0.8);
      addGlow(built.model, built.halfL + 0.02, 1.05, -0.86, headGlowMat, 0.8);
      addGlow(built.model, -built.halfL - 0.02, 1.05, 0.9, tailGlowMat, 0.7);
      addGlow(built.model, -built.halfL - 0.02, 1.05, -0.9, tailGlowMat, 0.7);
    } else {
      addGlow(built.model, built.halfL + 0.02, 0.85, built.halfW * 0.72, headGlowMat, 0.75);
      addGlow(built.model, built.halfL + 0.02, 0.85, -built.halfW * 0.72, headGlowMat, 0.75);
      addGlow(built.model, -built.halfL - 0.02, 0.85, built.halfW * 0.72, tailGlowMat, 0.65);
      addGlow(built.model, -built.halfL - 0.02, 0.85, -built.halfW * 0.72, tailGlowMat, 0.65);
    }
    built.root.visible = false;
    built.busy = false;
    raceGroup.add(built.root);
    trafficPool.trucks.push(built);
  }
}
function buildCopPool() {
  if (copPool.length) return;
  const useGLB = glbReady('kenney/police');
  for (let i = 0; i < 10; i++) {
    const built = useGLB ? createGLBPoliceModel() : createPoliceModel(i);
    if (!built) continue;
    built.root.visible = false;
    built.model.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    addCarGlows(built, true, false);
    raceGroup.add(built.root);
    copPool.push(built);
  }
}
function clearRaceObjects() {
  race.active = false;
  race.paused = false;
  if (player) { raceGroup.remove(player.root); player = null; }
  for (const c of copPool) c.root.visible = false;
  for (const t of trafficPool.cars) { t.busy = false; t.root.visible = false; }
  for (const t of trafficPool.trucks) { t.busy = false; t.root.visible = false; }
  race.cops = [];
  race.traffic = [];
  $('#hud-popups').innerHTML = '';
}
function laneClear(lane, z, halfL) {
  for (const t of race.traffic) {
    if (t.lane === lane && Math.abs(t.root.position.z - z) < t.halfL + halfL + 10) return false;
    if (t.lane !== lane && Math.abs(t.root.position.z - z) < 20) return false;
  }
  return true;
}
function spawnTraffic(initial = false) {
  if (race.traffic.length >= 14) return false;
  const kind = Math.random() < 0.28 ? 'truck' : 'car';
  const pool = kind === 'truck' ? trafficPool.trucks : trafficPool.cars;
  const item = pool.find((b) => !b.busy);
  if (!item) return false;
  const ahead = kind === 'truck' ? 195 : 160;
  const z = initial
    ? PLAYER_Z - rand(78, 345)
    : PLAYER_Z - ahead - race.speed * rand(1.6, 2.9);
  let lane = 0;
  if (laneClear(1, z, item.halfL)) lane = 1;
  else if (laneClear(-1, z, item.halfL)) lane = -1;
  if (!lane) return false;
  item.busy = true;
  item.root.visible = true;
  item.lane = lane;
  item.dir = lane;
  item.kind = kind;
  const isTruck = kind === 'truck';
  const top = race.stats.maxSpeed;
  const vAbs = lane === 1
    ? top * (isTruck ? rand(0.2, 0.28) : rand(0.28, 0.42))
    : top * (isTruck ? rand(0.38, 0.5) : rand(0.48, 0.62));
  item.v = lane === 1 ? vAbs : -vAbs;
  item.root.position.set(lane * LANE_X + rand(-0.18, 0.18), 0, z);
  item.root.rotation.y = lane === 1 ? Math.PI / 2 : -Math.PI / 2;
  item.lastZ = z;
  item.passed = false;
  item.collided = false;
  race.traffic.push(item);
  return true;
}
function releaseTraffic(item) {
  item.busy = false;
  item.root.visible = false;
  const i = race.traffic.indexOf(item);
  if (i >= 0) race.traffic.splice(i, 1);
}
function startRace(phase) {
  phase = clamp(Number(phase) || 1, 1, 10);
  if (phase > save.unlockedPhase) { toast('Conclua a fase anterior para liberar esta fuga.'); return; }
  clearRaceObjects();
  if (menuCar) { scene.remove(menuCar.root); menuCar = null; }
  studioState.visible = false;
  buildTrafficPool();
  buildCopPool();
  audio.resume();
  const car = carById(save.selectedCarId);
  const w = worldById(save.selectedWorldId);
  const training = w.id === 'treino';
  const stats = statsFor(car.id);
  ensureSketchfab(car);
  Object.assign(race, {
    active: true, paused: false, state: 'countdown', phase, training,
    distanceGoal: training ? Infinity : PHASE_DISTANCES[phase - 1],
    traveled: 0, speed: 0, x: LANE_X, vx: 0, nitro: stats.nitroCap, maxNitro: stats.nitroCap,
    health: 100, invuln: 0.6, shake: 0, bonus: 0, combo: 0, comboTimer: 0, busted: 0,
    countdown: 3, elapsed: 0, stats, car, worldDef: w, lastCount: 0, hudTimer: 0,
    steer: 0, braking: false, nitroInput: false, traffic: [], cops: [],
  });
  input.left = input.right = input.brake = input.nitro = false;
  $$('.ctrl-btn').forEach((b) => b.classList.remove('pressed'));
  const built = buildPlayerCar(car, { detail: 'high', shadow: true });
  built.root.position.set(race.x, 0, PLAYER_Z);
  addCarGlows(built, false, true);
  raceGroup.add(built.root);
  player = built;
  const count = training ? 0 : POLICE_BY_PHASE[phase - 1];
  for (let i = 0; i < count; i++) {
    const cop = copPool[i];
    cop.root.visible = true;
    cop.root.position.set(clamp(race.x + (i === 0 ? 0 : i % 2 ? 1.85 : -1.85), -4.4, 4.4), 0, PLAYER_Z + 15 + i * 4.6);
    cop.root.rotation.y = Math.PI / 2;
    cop.v = stats.maxSpeed * 0.82;
    cop.wheels.forEach((wheel) => { if ((wheel.userData.spinAxis || 'z') === 'z') wheel.rotation.z = 0; });
    race.cops.push(cop);
  }
  for (let i = 0; i < 9; i++) spawnTraffic(true);
  $('#hud-phase').textContent = training ? '—' : phase;
  $('#hud-world').textContent = training ? 'TREINO LIVRE' : w.name.split(' ')[0];
  $('#hud-cops-label').textContent = training ? 'SEM POLÍCIA' : `${count} ${count > 1 ? 'POLICIAIS' : 'POLICIAL'}`;
  $('#hud-popups').innerHTML = '';
  $('#result-screen').classList.add('hidden');
  $('#pause-screen').classList.add('hidden');
  $('#menu').classList.add('racing-hidden');
  $('#race-hud').classList.remove('hidden');
  $('#damage-vignette').classList.remove('hit');
  showRaceMessage('3');
  audio.engine(0, true, false);
  audio.siren(!training);
  focusShadow(race.x, PLAYER_Z);
  camera.position.set(race.x * 0.82, 2.85, PLAYER_Z + 7.3);
  camera.fov = 58;
  camera.updateProjectionMatrix();
  camera.lookAt(race.x * 0.94, 0.95, PLAYER_Z - 9.5);
  updateHud();
}
function nearestCop() {
  let gap = Infinity;
  let dx = Infinity;
  for (const c of race.cops) {
    const g = c.root.position.z - PLAYER_Z;
    if (g < gap) { gap = g; dx = Math.abs(c.root.position.x - race.x); }
  }
  return { gap, dx };
}
function hitTraffic(item) {
  if (race.invuln > 0) return;
  item.collided = true;
  race.combo = 0;
  race.health -= Math.max(24, 34 - race.stats.armor * 0.7);
  race.speed *= 0.52;
  race.invuln = 1.35;
  race.shake = 0.55;
  race.busted = Math.min(race.busted + 0.25, 1);
  audio.crash();
  const vignette = $('#damage-vignette');
  vignette.classList.add('hit');
  setTimeout(() => vignette.classList.remove('hit'), 240);
  hudPopup('BATIDA!', 'bad');
  $('#game').classList.add('shake');
  setTimeout(() => $('#game').classList.remove('shake'), 360);
  if (race.health <= 0) {
    if (race.training) {
      race.health = 40;
      hudPopup('TREINO: carro consertado!', 'good');
    } else {
      endRace('wrecked');
    }
  }
}
function nearMiss() {
  race.combo += 1;
  race.comboTimer = 4;
  const gain = Math.round((16 + race.combo * 5) * race.worldDef.mult);
  race.bonus += gain;
  race.nitro = Math.min(race.maxNitro, race.nitro + 16);
  audio.blip(940, 0.055, 'sine', 0.035);
  hudPopup(`QUASE! +${money(gain)}${race.combo > 1 ? ` · x${race.combo}` : ''}`, 'good');
}
function updateRace(dt) {
  if (race.state === 'countdown') {
    race.countdown -= dt;
    const n = Math.ceil(race.countdown);
    if (race.countdown > 0) {
      if (n !== race.lastCount) {
        race.lastCount = n;
        showRaceMessage(String(n));
        audio.blip(420, 0.07, 'square', 0.04);
      }
    } else {
      race.state = 'run';
      showRaceMessage('VAI!', 'go');
      audio.blip(880, 0.16, 'square', 0.05);
      setTimeout(hideRaceMessage, 750);
    }
    audio.engine(0, true, false);
    updateHud();
    return;
  }
  if (race.state !== 'run' || race.paused) return;
  race.elapsed += dt;
  const stats = race.stats;
  race.steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  race.braking = input.brake;
  race.nitroInput = input.nitro;
  const nitroOn = race.nitroInput && race.nitro > 0.5;
  let target = nitroOn ? stats.maxSpeed * 1.02 : race.braking ? stats.maxSpeed * 0.22 : stats.maxSpeed * 0.82;
  /* no treino, fora da pista o carro perde velocidade (areia/grama) */
  if (race.training && Math.abs(race.x) > ROAD_HALF) target *= 0.55;
  const rate = race.braking ? 3.4 : nitroOn ? 1.25 + stats.acceleration * 0.085 : 0.75 + stats.acceleration * 0.055;
  race.speed = lerp(race.speed, target, clamp(dt * rate, 0, 1));
  if (race.braking && race.speed < 0.5) race.speed = 0;
  if (nitroOn) race.nitro = Math.max(0, race.nitro - 27 * dt);
  else race.nitro = Math.min(race.maxNitro, race.nitro + stats.nitroRegen * dt);
  const steerRate = 3.5 + stats.handling * 0.31;
  race.vx = lerp(race.vx, race.steer * steerRate, clamp(dt * 8.5, 0, 1));
  race.x += race.vx * dt;
  const minX = race.training ? -16 : PLAYER_MIN_X;
  const maxX = race.training ? 16 : PLAYER_MAX_X;
  if (race.x < minX) { race.x = minX; race.vx = 0; }
  if (race.x > maxX) { race.x = maxX; race.vx = 0; }
  race.traveled += race.speed * dt;
  race.invuln = Math.max(0, race.invuln - dt);
  if (race.comboTimer > 0) {
    race.comboTimer -= dt;
    if (race.comboTimer <= 0) race.combo = 0;
  }
  if (player) {
    player.root.position.x = race.x;
    player.root.rotation.y = Math.PI / 2 - race.vx * 0.012;
    player.model.rotation.x = clamp(-race.vx * 0.009, -0.08, 0.08);
    player.model.rotation.z = clamp((race.braking ? 0.03 : 0) + (nitroOn ? -0.02 : 0), -0.05, 0.05);
    spinWheels(player.wheels, race.speed * dt / 0.34);
  }
  /* trânsito */
  for (let i = race.traffic.length - 1; i >= 0; i--) {
    const t = race.traffic[i];
    const z = t.root.position.z + (race.speed - t.v) * dt;
    t.root.position.z = z;
    spinWheels(t.wheels, Math.abs(t.v) * dt / 0.35);
    if (player) {
      const dx = Math.abs(t.root.position.x - race.x);
      const dz = Math.abs(z - PLAYER_Z);
      if (!t.collided && dz < (t.halfL + player.halfL) * 0.9 && dx < (t.halfW + player.halfW) * 0.88) {
        hitTraffic(t);
      }
      if (!t.passed && t.lastZ < PLAYER_Z && z >= PLAYER_Z) {
        t.passed = true;
        if (!t.collided && dx < (t.halfW + player.halfW) + 2.8) nearMiss();
      }
    }
    t.lastZ = z;
    if (z > PLAYER_Z + 30) releaseTraffic(t);
  }
  if (race.state === 'over') return;
  if (race.state === 'run' && Math.random() < dt * 1.15) spawnTraffic(false);
  /* polícia caçando de verdade: cada fase ela fica mais perto da sua
     velocidade máxima (carros mais rápidos enfrentam viaturas mais rápidas) */
  const copTopKmh = race.stats.topSpeed * (0.9 + (race.phase - 1) * 0.014);
  const baseCopSpeed = copTopKmh / SPEED_DIV;
  const chaseGain = 0.9 + race.phase * 0.04;
  const trackRate = 2.0 + race.phase * 0.35;
  for (let i = 0; i < race.cops.length; i++) {
    const c = race.cops[i];
    const gap = c.root.position.z - PLAYER_Z;
    const targetGap = 10 + i * 4.2;
    let desired = race.speed + (gap - targetGap) * chaseGain;
    const catchBoost = gap > 55 ? 1.22 : 1;
    const lo = race.braking ? baseCopSpeed * 0.92 : Math.min(baseCopSpeed * 0.92, race.speed * 1.02);
    const hi = Math.max(race.speed * 1.12, baseCopSpeed * 1.06) * catchBoost;
    desired = clamp(desired, lo, hi);
    c.v = desired;
    c.root.position.z += (race.speed - c.v) * dt;
    const wantX = clamp(race.x + (i === 0 ? 0 : i % 2 ? 1.9 : -1.9), -4.4, 4.4);
    c.root.position.x = lerp(c.root.position.x, wantX, clamp(dt * trackRate, 0, 1));
    spinWheels(c.wheels, race.speed * dt / 0.34);
    if (c.root.position.z < PLAYER_Z + 1.5) c.root.position.z = PLAYER_Z + 1.5;
  }
  const tflash = performance.now() * 0.012;
  policeMats.red.emissiveIntensity = 1.5 + Math.max(0, Math.sin(tflash)) * 2.2;
  policeMats.blue.emissiveIntensity = 1.5 + Math.max(0, -Math.sin(tflash)) * 2.2;
  const near = nearestCop();
  if (near.gap < 5.2 && near.dx < 2.9) race.busted += dt;
  else race.busted = Math.max(0, race.busted - dt * 1.6);
  if (race.busted >= 1.2) { endRace('busted'); return; }
  if (race.state === 'over') return;
  /* câmera */
  const nitroNow = nitroOn && race.speed > 4;
  camera.position.x = lerp(camera.position.x, race.x * (race.training ? 0.97 : 0.82), clamp(dt * 4.5, 0, 1));
  camera.position.y = lerp(camera.position.y, 2.85 + (race.speed / stats.maxSpeed) * 0.22, clamp(dt * 3, 0, 1));
  camera.position.z = lerp(camera.position.z, PLAYER_Z + 7.3, clamp(dt * 4, 0, 1));
  if (race.shake > 0.01) {
    camera.position.x += rand(-1, 1) * race.shake * 0.32;
    camera.position.y += rand(-0.5, 1) * race.shake * 0.22;
    camera.position.z += rand(-0.5, 0.5) * race.shake * 0.2;
    race.shake = Math.max(0, race.shake - dt * 2.1);
  }
  camera.lookAt(race.x * (race.training ? 0.99 : 0.94), 0.95, PLAYER_Z - 9.5);
  camera.rotateZ(-race.vx * 0.0035);
  const targetFov = nitroNow ? 67 : 58;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov = lerp(camera.fov, targetFov, clamp(dt * 3.5, 0, 1));
    camera.updateProjectionMatrix();
  }
  focusShadow(race.x, PLAYER_Z);
  audio.engine(clamp(race.speed / stats.maxSpeed, 0, 1), true, nitroNow);
  race.hudTimer -= dt;
  if (race.hudTimer <= 0) { race.hudTimer = 0.07; updateHud(); }
  if (race.traveled >= race.distanceGoal) { endRace('win'); return; }
}
/* ==========================================================================
   HUD / MENSAGENS / ESPELHO
   ========================================================================== */
function showRaceMessage(text, cls = '') {
  const el = $('#race-message');
  el.textContent = text;
  el.className = `race-message show ${cls}`;
}
function hideRaceMessage() {
  $('#race-message').className = 'race-message';
}
function hudPopup(text, cls = '') {
  const el = document.createElement('div');
  el.className = `popup ${cls}`;
  el.textContent = text;
  $('#hud-popups').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
function updateHud() {
  if (!race.stats) return;
  const speed = Math.min(999, Math.round(race.speed * SPEED_DIV));
  $('#hud-speed').textContent = String(speed).padStart(3, '0');
  const pct = race.training ? 0 : clamp(race.traveled / race.distanceGoal, 0, 1) * 100;
  $('#hud-progress').style.width = `${pct}%`;
  $('#hud-distance').textContent = race.training
    ? 'TREINO LIVRE'
    : `${nf.format(Math.floor(race.traveled))} / ${nf.format(race.distanceGoal)} m`;
  $('#hud-nitro').style.width = `${clamp(race.nitro / race.maxNitro, 0, 1) * 100}%`;
  $('#hud-health').style.width = `${clamp(race.health, 0, 100)}%`;
  $('#hud-bonus').textContent = money(race.bonus);
  $('#hud-combo').textContent = race.combo > 1 ? `COMBO x${race.combo}` : '';
  const near = nearestCop();
  $('#hud-cop-gap').textContent = near.gap > 90 ? 'LONGE' : `${Math.max(0, Math.round(near.gap))} m`;
  $('#hud-cops-label').textContent = race.training ? 'SEM POLÍCIA' : `${race.cops.length} ${race.cops.length > 1 ? 'POLICIAIS' : 'POLICIAL'}`;
  $('#hud-busted-bar').style.width = `${clamp(race.busted / 1.2, 0, 1) * 100}%`;
  $('#hud-busted').style.opacity = race.busted > 0.01 ? '1' : '0.42';
  const nitroBtn = $('.ctrl-btn.nitro');
  if (nitroBtn) nitroBtn.style.setProperty('--n', `${clamp(race.nitro / race.maxNitro, 0, 1) * 100}%`);
}
const mirrorCam = new THREE.PerspectiveCamera(62, 2.2, 0.1, 220);
function renderMirror() {
  const frame = $('#mirror-frame');
  if (!frame || $('#race-hud').classList.contains('hidden')) return;
  const canvas = renderer.domElement;
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  if (!cw || !ch) return;
  const r = frame.getBoundingClientRect();
  const x = Math.round(clamp(r.left, 0, cw - 4));
  const y = Math.round(clamp(ch - r.bottom, 0, ch - 4));
  const w = Math.round(Math.min(r.width, cw - x));
  const h = Math.round(Math.min(r.height, ch - y));
  if (w < 4 || h < 4) return;
  mirrorCam.aspect = w / h;
  mirrorCam.position.set(race.x * 0.62, 2.15, PLAYER_Z + 0.55);
  mirrorCam.lookAt(race.x * 0.62, 0.85, PLAYER_Z + 30);
  mirrorCam.updateProjectionMatrix();
  renderer.autoClear = false;
  renderer.setScissorTest(true);
  renderer.setScissor(x, y, w, h);
  renderer.setViewport(x, y, w, h);
  renderer.clear();
  renderer.render(scene, mirrorCam);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, cw, ch);
  renderer.autoClear = true;
}

/* ==========================================================================
   RESULTADO / PAUSA
   ========================================================================== */
function endRace(reason) {
  if (race.state === 'over') return;
  const win = reason === 'win';
  race.state = 'over';
  race.active = false;
  race.paused = false;
  audio.engine(0, false, false);
  audio.siren(false);
  const w = race.worldDef || worldById(save.selectedWorldId);
  const base = win ? Math.round(PHASE_REWARDS[race.phase - 1] * w.mult) : 0;
  const bonus = Math.round(race.bonus);
  const integrity = win ? Math.round(base * 0.3 * (clamp(race.health, 0, 100) / 100)) : 0;
  const total = win ? base + bonus + integrity : Math.round(bonus * 0.4);
  let unlockedCar = null;
  if (win) {
    save.money += total;
    if (!save.completedPhases.includes(race.phase)) save.completedPhases.push(race.phase);
    if (race.phase < 10 && save.unlockedPhase < race.phase + 1) save.unlockedPhase = race.phase + 1;
    const prize = CARS[race.phase];
    if (prize && !owned(prize.id)) { addOwned(prize.id); unlockedCar = prize; }
    persist();
    if (unlockedCar) audio.unlock();
  } else {
    save.money += total;
    persist();
    audio.crash();
  }
  race.result = { win, next: win && race.phase < 10 ? race.phase + 1 : null, total, unlockedCar };
  $('#race-hud').classList.add('hidden');
  $('#result-screen').classList.remove('hidden');
  $('#result-eyebrow').innerHTML = `<span class="eyebrow-line"></span> ${win ? 'FUGA CONCLUÍDA' : 'FUGA ENCERRADA'}`;
  $('#result-title').innerHTML = win
    ? `FASE ${pad2(race.phase)}<br /><span>CONCLUÍDA.</span>`
    : `FUGA<br /><span>ENCERRADA.</span>`;
  $('#result-desc').textContent = win
    ? `Você deixou ${race.cops.length} ${race.cops.length > 1 ? 'viaturas' : 'viatura'} para trás e completou ${nf.format(race.distanceGoal)} metros de estrada.`
    : reason === 'wrecked'
      ? 'Seu carro não aguentou os impactos. Repare a máquina na garagem — ou tente de novo com mais calma no trânsito.'
      : 'A polícia encostou na sua traseira e a fuga acabou. Use o nitro para abrir distância e não freie perto das viaturas.';
  $('#result-distance').textContent = `${nf.format(Math.round(race.traveled))} m`;
  $('#result-phase').textContent = `${pad2(race.phase)} / 10`;
  $('#result-cops').textContent = String(race.cops.length);
  const rows = [];
  if (win) {
    rows.push(['Recompensa da fase', money(base)]);
    rows.push(['Bônus de ultrapassagens', money(bonus)]);
    rows.push(['Integridade do carro', money(integrity)]);
  } else {
    rows.push(['Bônus de ultrapassagens', money(bonus)]);
    rows.push(['Recompensa parcial (40%)', money(total)]);
  }
  rows.push(['Total creditado', money(total)]);
  $('#result-rewards').innerHTML = rows.map(([label, val], i) => `<div class="${i === rows.length - 1 ? 'total' : ''}"><span>${label}</span><b>${val}</b></div>`).join('');
  const unlock = $('#result-unlock');
  unlock.classList.toggle('hidden', !unlockedCar);
  if (unlockedCar) {
    unlock.innerHTML = `
      ${thumbs[unlockedCar.id] ? `<img src="${thumbs[unlockedCar.id]}" alt="${unlockedCar.short}" />` : '<span style="font-size:30px">🏎</span>'}
      <div><small>NOVO CARRO LIBERADO</small><strong>${unlockedCar.name}</strong></div>`;
  }
  const primary = $('#result-primary');
  if (win) {
    primary.classList.remove('hidden');
    primary.innerHTML = race.phase < 10
      ? `<span>PRÓXIMA FASE</span><span class="arrow">↗</span>`
      : `<span>VOLTAR AO MENU</span><span class="arrow">→</span>`;
  } else {
    primary.classList.add('hidden');
  }
  if (win) toast(`+ ${money(total)} na sua conta`);
  setTimeout(() => { if (race.state === 'over') $('#result-screen').scrollTop = 0; }, 30);
}
function resultPrimary() {
  if (race.result && race.result.next) startRace(race.result.next);
  else returnToMenu();
}
function resultRetry() {
  startRace(race.phase);
}
function returnToMenu() {
  clearRaceObjects();
  race.state = 'idle';
  race.result = null;
  $('#race-hud').classList.add('hidden');
  $('#result-screen').classList.add('hidden');
  $('#pause-screen').classList.add('hidden');
  $('#menu').classList.remove('racing-hidden');
  hideRaceMessage();
  audio.engine(0, false, false);
  audio.siren(false);
  setMenuCar();
  showView('home');
  renderHome();
  renderPhases();
}
function pauseRace() {
  if (!race.active || race.paused) return;
  race.paused = true;
  $('#pause-screen').classList.remove('hidden');
  audio.engine(0, false, false);
  audio.siren(false);
}
function resumeRace() {
  if (!race.active) return;
  race.paused = false;
  $('#pause-screen').classList.add('hidden');
  audio.resume();
  audio.siren(true);
}
function restartRace() {
  const phase = race.phase;
  race.paused = false;
  $('#pause-screen').classList.add('hidden');
  startRace(phase);
}

/* ==========================================================================
   LOOP / CÂMERA DO MENU
   ========================================================================== */
let lastFrame = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  const t = now / 1000;
  if (race.active) {
    if (race.paused) {
      renderer.render(scene, camera);
      renderMirror();
      return;
    }
    updateRace(dt);
    world.scroll(race.speed, dt);
    renderer.render(scene, camera);
    renderMirror();
    return;
  }
  if (race.state === 'over') {
    world.scroll(2.2, dt);
    renderer.render(scene, camera);
    return;
  }
  world.scroll(5, dt);
  updateMenuCamera(t);
  renderer.render(scene, camera);
  updateStudio(dt);
}
window.addEventListener('resize', () => {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  if (studioState.slot) sizeStudioToSlot(studioState.slot);
});
/* ==========================================================================
   EVENTOS
   ========================================================================== */
function clearInputs() {
  input.left = input.right = input.brake = input.nitro = false;
  $$('.ctrl-btn').forEach((b) => b.classList.remove('pressed'));
}
function bindUI() {
  $$('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.resume();
      audio.blip(460, 0.03, 'triangle', 0.02);
      showView(btn.dataset.view);
    });
  });
  $('#brand-home').addEventListener('click', () => { audio.resume(); showView('home'); });
  $('#sound-toggle').addEventListener('click', () => {
    save.sound = !save.sound;
    persist();
    audio.setMuted(!save.sound);
    soundButton();
    if (save.sound) {
      audio.resume();
      audio.blip(720, 0.06, 'triangle', 0.04);
    } else {
      audio.engine(0, false, false);
    }
  });
  $('#phase-list').addEventListener('click', (e) => {
    const card = e.target.closest('[data-phase]');
    if (!card || card.disabled) return;
    audio.resume();
    startRace(Number(card.dataset.phase));
  });
  $('#world-list').addEventListener('click', (e) => {
    const card = e.target.closest('[data-world]');
    if (!card) return;
    audio.resume();
    selectWorld(card.dataset.world);
  });
  $('#shop-list').addEventListener('click', (e) => {
    const card = e.target.closest('[data-shop]');
    if (!card) return;
    audio.resume();
    selectShopCar(card.dataset.shop);
  });
  $('#shop-action').addEventListener('click', () => { audio.resume(); shopAction(); });
  $('#garage-car-picker').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-car]');
    if (!chip) return;
    audio.resume();
    garageCarId = chip.dataset.car;
    studioState.carId = null;
    audio.blip(440, 0.03, 'triangle', 0.02);
    renderGarage();
    mountStudio($('#garage-studio'), garageCarId);
  });
  $('#garage-equip').addEventListener('click', () => { audio.resume(); equipGarageCar(); });
  $('#garage-tabs').addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab]');
    if (!tab) return;
    audio.blip(420, 0.03, 'triangle', 0.02);
    setGarageTab(tab.dataset.tab);
  });
  $('#garage-tab-upgrades').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-upgrade]');
    if (!btn || btn.disabled) return;
    buyUpgrade(btn.dataset.upgrade);
  });
  $('#garage-tab-style').addEventListener('click', (e) => {
    const el = e.target.closest('[data-paint],[data-rim],[data-spoiler],[data-neon],[data-reset]');
    if (!el) return;
    const d = el.dataset;
    if (d.reset) setCustom(d.reset, null);
    else if (d.paint) setCustom('paint', d.paint);
    else if (d.rim) setCustom('rim', d.rim);
    else if (d.spoiler) setCustom('spoiler', d.spoiler);
    else if (d.neon) setCustom('neon', d.neon);
  });
  $('#garage-tab-parts').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-part]');
    if (!btn || btn.disabled) return;
    installPart(btn.dataset.part);
  });
  $('#pause-btn').addEventListener('click', pauseRace);
  $('#pause-continue').addEventListener('click', resumeRace);
  $('#pause-restart').addEventListener('click', restartRace);
  $('#pause-quit').addEventListener('click', returnToMenu);
  $('#result-primary').addEventListener('click', resultPrimary);
  $('#result-retry').addEventListener('click', resultRetry);
  $('#result-menu').addEventListener('click', returnToMenu);

  $$('[data-ctrl]').forEach((btn) => {
    const key = btn.dataset.ctrl;
    const down = (e) => {
      e.preventDefault();
      audio.resume();
      input[key] = true;
      btn.classList.add('pressed');
    };
    const up = (e) => {
      if (e.cancelable) e.preventDefault();
      input[key] = false;
      btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
  });

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code) && race.active) e.preventDefault();
    audio.resume();
    if (e.repeat) return;
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': input.left = true; break;
      case 'ArrowRight': case 'KeyD': input.right = true; break;
      case 'ArrowDown': case 'KeyS': input.brake = true; break;
      case 'Space': input.nitro = true; break;
      case 'Escape': case 'KeyP':
        if (race.active) { if (race.paused) resumeRace(); else pauseRace(); }
        break;
      case 'Enter':
        if (race.state === 'over' && !$('#result-screen').classList.contains('hidden')) resultPrimary();
        break;
      default: break;
    }
  });
  window.addEventListener('keyup', (e) => {
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': input.left = false; break;
      case 'ArrowRight': case 'KeyD': input.right = false; break;
      case 'ArrowDown': case 'KeyS': input.brake = false; break;
      case 'Space': input.nitro = false; break;
      default: break;
    }
  });
  window.addEventListener('blur', () => {
    clearInputs();
    if (race.active && !race.paused) pauseRace();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && race.active && !race.paused) pauseRace();
  });
  window.addEventListener('pointerdown', () => audio.resume(), { once: true });
}

/* ==========================================================================
   INICIALIZAÇÃO
   ========================================================================== */
async function init() {
  bindUI();
  renderHome();
  renderPhases();
  renderWorlds();
  syncMoney();
  soundButton();
  showView('home');
  requestAnimationFrame(loop);
  const bar = $('#loading-bar');
  const label = $('#loading-label');
  /* baixa os modelos 3D dos sites de modelagem (Kenney + Poly Pizza) */
  const glbKeys = [
    ...new Set([
      ...CARS.map((c) => c.glb),
      ...TRAFFIC_GLB_CARS.map(([k]) => k),
      'kenney/truck', 'kenney/delivery', 'kenney/police',
    ]),
  ];
  await preloadGLBModels(glbKeys, (done, total) => {
    bar.style.width = `${Math.round((done / total) * 45)}%`;
    label.textContent = `BAIXANDO MODELOS 3D ${done}/${total}`;
  });
  setMenuCar();
  await buildThumbnails((p, car) => {
    bar.style.width = `${45 + Math.round(p * 55)}%`;
    label.textContent = `MODELANDO ${car.short} 3D`;
  });
  bar.style.width = '100%';
  label.textContent = 'PRONTO PARA A FUGA';
  renderHome();
  renderPhases();
  renderWorlds();
  if (currentView === 'shop' || currentView === 'garage') showView(currentView);
  setTimeout(() => $('#loading').classList.add('finished'), 420);
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
}
window.GRIDLINE = {
  get save() { return save; },
  get race() { return race; },
  startRace, showView, returnToMenu, endRace,
  addMoney(n) { save.money += n; persist(); renderHome(); },
  state() { return { money: save.money, owned: [...save.ownedCars], phase: save.unlockedPhase, car: save.selectedCarId, world: save.selectedWorldId }; },
};
init();

