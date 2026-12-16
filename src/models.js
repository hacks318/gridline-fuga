import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/* ==========================================================================
   MODELOS 3D PROCEDURAIS
   Carros esportivos, caminhões, carros de polícia e picapes são montados
   com geometria 3D real (lataria extrudada com chanfros, vidros, rodas,
   faróis emissivos, aerofólios e neon). Tudo funciona offline e no celular.
   ========================================================================== */

const PROFILES = {
  sedan: {
    L: 4.62, W: 1.86, r: 0.34, axF: 1.42, axR: -1.36,
    body: [[-2.31, 0.30], [-2.31, 0.70], [-2.18, 0.86], [-1.15, 0.90], [0.95, 0.87], [1.9, 0.82], [2.27, 0.68], [2.31, 0.46], [2.22, 0.30]],
    cabin: [[-1.38, 0.87], [-0.9, 1.36], [-0.18, 1.43], [0.45, 1.4], [1.02, 0.87]],
    roof: { x: -0.2, y: 1.44, len: 1.05 }, spoilerX: -2.2, spoilerY: 0.92, lightY: 0.72, frontY: 0.64,
  },
  coupe: {
    L: 4.5, W: 1.88, r: 0.35, axF: 1.4, axR: -1.36,
    body: [[-2.25, 0.28], [-2.25, 0.68], [-2.08, 0.83], [-1.0, 0.86], [1.0, 0.82], [1.88, 0.74], [2.22, 0.58], [2.25, 0.4], [2.16, 0.28]],
    cabin: [[-1.42, 0.84], [-0.8, 1.24], [-0.1, 1.32], [0.42, 1.27], [1.05, 0.83]],
    roof: { x: -0.32, y: 1.33, len: 0.95 }, spoilerX: -2.14, spoilerY: 0.9, lightY: 0.72, frontY: 0.6,
  },
  muscle: {
    L: 4.88, W: 1.98, r: 0.37, axF: 1.5, axR: -1.45,
    body: [[-2.44, 0.32], [-2.44, 0.8], [-2.3, 0.94], [-0.75, 0.96], [1.2, 0.95], [2.15, 0.88], [2.4, 0.76], [2.44, 0.48], [2.32, 0.32]],
    cabin: [[-1.2, 0.94], [-0.55, 1.33], [0.2, 1.37], [0.8, 0.95]],
    roof: { x: -0.2, y: 1.385, len: 0.82 }, spoilerX: -2.3, spoilerY: 0.98, lightY: 0.8, frontY: 0.72,
  },
  hatch: {
    L: 4.32, W: 1.84, r: 0.34, axF: 1.34, axR: -1.34,
    body: [[-2.16, 0.30], [-2.16, 0.76], [-1.98, 0.9], [-0.8, 0.92], [1.0, 0.86], [1.85, 0.8], [2.1, 0.64], [2.16, 0.42], [2.05, 0.30]],
    cabin: [[-1.9, 0.9], [-1.62, 1.4], [-0.45, 1.46], [0.32, 1.4], [0.98, 0.9]],
    roof: { x: -1.0, y: 1.47, len: 1.15 }, spoilerX: -2.02, spoilerY: 0.96, lightY: 0.76, frontY: 0.62,
  },
  super: {
    L: 4.56, W: 2.0, r: 0.35, axF: 1.42, axR: -1.36,
    body: [[-2.28, 0.25], [-2.28, 0.66], [-1.98, 0.8], [-0.95, 0.83], [0.7, 0.71], [1.62, 0.6], [2.16, 0.46], [2.28, 0.36], [2.2, 0.25]],
    cabin: [[-1.25, 0.8], [-0.45, 1.12], [0.15, 1.15], [0.9, 0.72]],
    roof: { x: -0.18, y: 1.16, len: 0.66 }, spoilerX: -2.14, spoilerY: 0.86, lightY: 0.66, frontY: 0.46,
  },
  hyper: {
    L: 4.72, W: 2.04, r: 0.36, axF: 1.45, axR: -1.4,
    body: [[-2.36, 0.24], [-2.36, 0.7], [-2.08, 0.84], [-1.0, 0.85], [0.55, 0.66], [1.55, 0.52], [2.28, 0.4], [2.36, 0.32], [2.26, 0.22]],
    cabin: [[-1.3, 0.82], [-0.55, 1.1], [0.0, 1.13], [0.75, 0.66]],
    roof: { x: -0.3, y: 1.14, len: 0.58 }, spoilerX: -2.18, spoilerY: 0.88, lightY: 0.68, frontY: 0.42,
  },
};

const tireMat = new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.94, metalness: 0.0 });
const trimMat = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.72, metalness: 0.25 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x0c141b, roughness: 0.08, metalness: 0.65 });
const headMat = new THREE.MeshStandardMaterial({ color: 0xfff5d8, emissive: 0xffe2a8, emissiveIntensity: 1.6, roughness: 0.3 });
const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff1a0c, emissiveIntensity: 1.35, roughness: 0.35 });
export const policeMats = {
  red: new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff1520, emissiveIntensity: 2.4, roughness: 0.3 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x2040ff, emissive: 0x1a3cff, emissiveIntensity: 2.4, roughness: 0.3 }),
};

let glowTex = null;
export function getGlowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.42, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

function extrudeProfile(points, depth, bevel) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, steps: 1, curveSegments: 4,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function box(w, h, d, mat, x, y, z, parent, shadow = false) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  parent.add(m);
  return m;
}

function makeWheel(r, width, rimColor, detail) {
  const wheel = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, width, 16), tireMat);
  tire.rotation.x = Math.PI / 2;
  wheel.add(tire);
  if (detail !== 'low') {
    const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.25, metalness: 0.9 });
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.63, r * 0.63, width + 0.014, 12), rimMat);
    rim.rotation.x = Math.PI / 2;
    wheel.add(rim);
    if (detail === 'high') {
      for (let i = 0; i < 2; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(r * 1.22, 0.085, width + 0.022), trimMat);
        spoke.rotation.z = i * Math.PI / 2;
        wheel.add(spoke);
      }
    }
  }
  return wheel;
}

/* spec: { type, paint, spoiler, scale:[l,h,w], extras:{scoop} }, custom: { paint, rim, spoiler, neon } */
export function createCarModel(spec, custom = {}, opts = {}) {
  const detail = opts.detail || 'high';
  const shadow = !!opts.shadow;
  const profile = PROFILES[spec.type] || PROFILES.sedan;
  const sc = spec.scale || [1, 1, 1];
  const Ls = sc[0], Hs = sc[1], Ws = sc[2];
  const W = profile.W * Ws, L = profile.L * Ls;
  const paintColor = custom.paint || spec.paint || '#e2231a';
  const rimColor = custom.rim || '#cfd5db';
  const spoiler = custom.spoiler && custom.spoiler !== 'stock' ? custom.spoiler : (spec.spoiler || 'lip');
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintColor, roughness: 0.26, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.25,
  });
  const model = new THREE.Group();
  const S = (pts) => pts.map(([x, y]) => [x * Ls, y * Hs]);

  const bodyDepth = Math.max(0.2, W - 0.14);
  const body = new THREE.Mesh(extrudeProfile(S(profile.body), bodyDepth - 0.11, 0.055), paintMat);
  if (shadow) { body.castShadow = true; body.receiveShadow = true; }
  model.add(body);

  const cabinDepth = Math.max(0.2, W * 0.72);
  const cabin = new THREE.Mesh(extrudeProfile(S(profile.cabin), cabinDepth - 0.8 * 0.08, 0.04), glassMat);
  if (shadow) cabin.castShadow = true;
  model.add(cabin);

  // teto na cor da lataria
  box(profile.roof.len * Ls, 0.055, cabinDepth * 0.9, paintMat, profile.roof.x * Ls, profile.roof.y * Hs + 0.005, 0, model, shadow);

  const front = L / 2, rear = -L / 2;
  const frontY = profile.frontY * Hs;
  // grade, para-choque e saias
  box(0.07, 0.16 * Hs, W * 0.44, trimMat, front - 0.04, frontY, 0, model);
  box(0.28, 0.055, W * 0.88, trimMat, front - 0.16, 0.265 * Hs, 0, model);
  box(0.24, 0.07, W * 0.84, trimMat, rear + 0.12, 0.29 * Hs, 0, model);
  if (detail !== 'low') {
    for (const side of [-1, 1]) {
      box(L * 0.5, 0.07, 0.055, trimMat, 0, 0.3 * Hs, side * (W / 2 - 0.005), model);
      box(0.13, 0.065, 0.17, trimMat, 0.42 * Ls, (profile.cabin[3][1] - 0.42) * Hs, side * (W / 2 + 0.06), model);
    }
  }
  // faróis e lanternas
  for (const side of [-1, 1]) {
    box(0.065, 0.085 * Hs, 0.36 * Ws, headMat, front + 0.015, frontY + 0.07 * Hs, side * W * 0.3, model);
    box(0.065, 0.08 * Hs, 0.42 * Ws, tailMat, rear - 0.015, profile.lightY * Hs, side * W * 0.27, model);
  }
  // entrada de ar no capô
  if (spec.extras && spec.extras.scoop) {
    box(0.58 * Ls, 0.075, 0.46 * Ws, trimMat, 1.22 * Ls, 0.9 * Hs, 0, model);
  }
  // aerofólio
  const sx = profile.spoilerX * Ls, sy = profile.spoilerY * Hs;
  if (spoiler === 'lip') {
    box(0.2, 0.06, W * 0.72, paintMat, sx, sy + 0.06, 0, model, shadow);
  } else if (spoiler === 'gt') {
    const wingH = spec.type === 'hyper' ? 0.2 : 0.26;
    for (const side of [-1, 1]) {
      box(0.07, wingH, 0.055, trimMat, sx + 0.06, sy + wingH / 2 + 0.02, side * W * 0.3, model);
      box(0.32, 0.14, 0.045, trimMat, sx + 0.02, sy + wingH + 0.14, side * W * 0.46, model);
    }
    box(0.36, 0.06, W * 0.94, paintMat, sx, sy + wingH + 0.14, 0, model, shadow);
  }

  // rodas
  const wheels = [];
  const wheelR = profile.r * Hs;
  const wPos = [
    [profile.axF * Ls, W / 2 - 0.035], [profile.axF * Ls, -(W / 2 - 0.035)],
    [profile.axR * Ls, W / 2 - 0.035], [profile.axR * Ls, -(W / 2 - 0.035)],
  ];
  for (const [wx, wz] of wPos) {
    const wheel = makeWheel(wheelR, 0.28, rimColor, detail);
    wheel.position.set(wx, wheelR, wz);
    if (shadow) wheel.children.forEach((c) => { c.castShadow = true; });
    model.add(wheel);
    wheels.push(wheel);
  }

  const root = new THREE.Group();
  root.add(model);
  // O modelo é construído olhando para +X; giramos para olhar para -Z (frente da estrada).
  root.rotation.y = Math.PI / 2;

  // neon underglow (fica no root, já alinhado ao carro)
  const neonColor = custom.neon && custom.neon !== 'none' ? custom.neon : null;
  if (neonColor) {
    const glowMat = new THREE.MeshBasicMaterial({
      map: getGlowTexture(), color: neonColor, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.22, W * 1.75), glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.035;
    glow.renderOrder = 2;
    root.add(glow);
  }
  root.userData = { wheels, halfW: W / 2, halfL: L / 2, model, body };
  return { root, model, wheels, paintMat, halfW: W / 2, halfL: L / 2 };
}

/* Carro de polícia: lataria branca, faixa preta, quebra-mato e giroflex */
export function createPoliceModel(variant = 0) {
  const spec = { type: variant % 2 ? 'muscle' : 'sedan', paint: '#eef1f2', spoiler: 'none', extras: {} };
  const built = createCarModel(spec, { rim: '#1b1e23' }, { detail: 'high', shadow: true });
  const { model } = built;
  const topY = spec.type === 'muscle' ? 1.43 : 1.48;
  const rearX = spec.type === 'muscle' ? -0.75 : -0.55;
  // faixa preta lateral e capô
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x141922, roughness: 0.5, metalness: 0.3 });
  box(1.5, 0.02, 1.5, stripeMat, 1.45, 0.955, 0, model);
  // quebra-mato
  box(0.1, 0.42, 0.9, trimMat, 2.42, 0.62, 0, model);
  // giroflex
  box(0.26, 0.07, 1.02, trimMat, rearX, topY + 0.01, 0, model);
  box(0.24, 0.12, 0.44, policeMats.red, rearX, topY + 0.1, -0.26, model);
  box(0.24, 0.12, 0.44, policeMats.blue, rearX, topY + 0.1, 0.26, model);
  // inscrição POLÍCIA simples via canvas
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#101725'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 40px Arial Black, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('POLÍCIA', 128, 34);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const labelMat = new THREE.MeshBasicMaterial({ map: tex });
  for (const side of [-1, 1]) {
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.3), labelMat);
    label.position.set(-0.12, 0.66, side * 0.945);
    label.rotation.y = side > 0 ? 0 : Math.PI;
    model.add(label);
  }
  built.wheels.forEach((w) => { w.children.forEach((ch) => { ch.castShadow = true; }); });
  return built;
}

/* Caminhões: 'box' (baú) e 'semi' (carreta) */
export function createTruckModel(kind = 'box', opts = {}) {
  const detail = opts.detail || 'low';
  const shadow = !!opts.shadow;
  const cabColor = opts.cabColor || '#d8452f';
  const cargoColor = opts.cargoColor || '#e9e6dc';
  const isSemi = kind === 'semi';
  const cabMat = new THREE.MeshStandardMaterial({ color: cabColor, roughness: 0.4, metalness: 0.35 });
  const cargoMat = new THREE.MeshStandardMaterial({ color: cargoColor, roughness: 0.65, metalness: 0.1 });
  const darkCargo = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.7, metalness: 0.2 });
  const root = new THREE.Group();
  const model = new THREE.Group();
  root.add(model);
  const wheels = [];

  const addWheel = (x, z, r) => {
    const w = makeWheel(r, 0.36, '#8e949b', detail === 'low' ? 'low' : 'med');
    w.position.set(x, r, z);
    if (shadow) w.children.forEach((c) => { c.castShadow = true; });
    model.add(w);
    wheels.push(w);
  };

  if (!isSemi) {
    // caminhão baú (comprimento ~8.8m)
    box(7.6, 0.28, 1.05, trimMat, -0.1, 0.62, 0, model, shadow);
    // cabine
    box(2.25, 2.15, 2.32, cabMat, 3.15, 1.62, 0, model, shadow);
    box(0.07, 0.82, 2.02, glassMat, 4.29, 2.06, 0, model);
    for (const side of [-1, 1]) box(1.25, 0.68, 0.06, glassMat, 3.35, 2.1, side * 1.17, model);
    box(0.1, 0.34, 1.9, trimMat, 4.32, 0.92, 0, model);
    box(0.16, 0.3, 2.36, trimMat, 4.32, 0.5, 0, model);
    for (const side of [-1, 1]) {
      box(0.07, 0.16, 0.34, headMat, 4.3, 1.05, side * 0.86, model);
      box(0.08, 0.2, 0.3, tailMat, -3.76, 1.05, side * 0.98, model);
    }
    // baú
    box(5.65, 2.78, 2.5, cargoMat, -0.88, 2.02, 0, model, shadow);
    box(0.06, 2.3, 2.14, darkCargo, -3.73, 1.98, 0, model);
    box(0.05, 2.78, 0.34, cabMat, -0.88, 2.02, 0, model).visible = false;
    box(0.1, 0.26, 2.5, trimMat, -3.74, 0.52, 0, model);
    addWheel(3.05, 1.08, 0.5); addWheel(3.05, -1.08, 0.5);
    addWheel(-2.2, 1.08, 0.5); addWheel(-2.2, -1.08, 0.5);
    root.userData = { wheels, halfW: 1.28, halfL: 4.42, isTruck: true };
  } else {
    // carreta (~15m)
    box(13.6, 0.34, 1.15, trimMat, -0.4, 0.72, 0, model);
    // cavalo mecânico
    box(2.5, 2.45, 2.4, cabMat, 6.05, 1.86, 0, model, shadow);
    box(0.07, 0.9, 2.06, glassMat, 7.31, 2.42, 0, model);
    for (const side of [-1, 1]) box(1.35, 0.72, 0.06, glassMat, 6.25, 2.45, side * 1.21, model);
    box(0.1, 0.42, 1.95, trimMat, 7.34, 1.05, 0, model);
    box(0.16, 0.34, 2.44, trimMat, 7.34, 0.56, 0, model);
    for (const side of [-1, 1]) {
      box(0.07, 0.17, 0.34, headMat, 7.32, 1.2, side * 0.9, model);
      box(0.08, 0.22, 0.32, tailMat, -7.55, 1.15, side * 0.98, model);
    }
    // carreta
    box(10.9, 3.0, 2.52, cargoMat, -1.95, 2.28, 0, model, shadow);
    box(0.06, 2.5, 2.16, darkCargo, -7.42, 2.2, 0, model);
    box(10.94, 0.36, 2.54, cabMat, -1.95, 1.08, 0, model);
    box(0.1, 0.28, 2.52, trimMat, -7.42, 0.62, 0, model);
    // rodas
    addWheel(6.25, 1.12, 0.54); addWheel(6.25, -1.12, 0.54);
    addWheel(4.45, 1.12, 0.54); addWheel(4.45, -1.12, 0.54);
    addWheel(-4.9, 1.12, 0.54); addWheel(-4.9, -1.12, 0.54);
    addWheel(-6.1, 1.12, 0.54); addWheel(-6.1, -1.12, 0.54);
    root.userData = { wheels, halfW: 1.3, halfL: 7.65, isTruck: true };
  }
  root.rotation.y = Math.PI / 2;
  root.userData.wheels = wheels;
  return { root, model, wheels, halfW: root.userData.halfW, halfL: root.userData.halfL };
}

/* Variantes de trânsito (baixa contagem de polígonos) */
export const TRAFFIC_CAR_SPECS = [
  { type: 'sedan', paint: '#c7ccd2', spoiler: 'none' }, { type: 'hatch', paint: '#3b78c4', spoiler: 'none' },
  { type: 'sedan', paint: '#8b2e2e', spoiler: 'none' }, { type: 'coupe', paint: '#2d3138', spoiler: 'lip' },
  { type: 'super', paint: '#e0b628', spoiler: 'none' }, { type: 'hatch', paint: '#e8e6e0', spoiler: 'none' },
  { type: 'muscle', paint: '#35503d', spoiler: 'none' }, { type: 'sedan', paint: '#d78c2c', spoiler: 'none' },
];
export const TRAFFIC_TRUCK_SPECS = [
  { kind: 'box', cabColor: '#d8452f', cargoColor: '#e9e6dc' }, { kind: 'box', cabColor: '#2e5fa8', cargoColor: '#d7d9dc' },
  { kind: 'semi', cabColor: '#b8322c', cargoColor: '#eceae2' }, { kind: 'semi', cabColor: '#25527f', cargoColor: '#d8d6cc' },
  { kind: 'box', cabColor: '#d79a26', cargoColor: '#f0ede4' }, { kind: 'semi', cabColor: '#3b3f45', cargoColor: '#e2dfd6' },
];

/* ==========================================================================
   MODELOS 3D DE SITES DE MODELAGEM (GLB)
   - Kenney Car Kit (kenney.nl, CC0): trânsito, polícia e caminhões.
   - Poly Pizza (poly.pizza, CC0/CC-BY): carros reais (GT-R, RX-7, Camaro,
     Charger, Challenger, Ferrari) usados como carros do jogador.
   Os modelos são normalizados (centro, chão, escala) e a lataria é pintada
   com a cor escolhida na garagem. Se um arquivo falhar, o jogo usa os
   modelos procedurais acima como reserva.
   ========================================================================== */
const gltfLoader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(`${import.meta.env.BASE_URL}draco/`);
dracoLoader.setDecoderConfig({ type: 'wasm' });
gltfLoader.setDRACOLoader(dracoLoader);
gltfLoader.setMeshoptDecoder(MeshoptDecoder);
const glbTemplates = new Map();
const GLB_YAW = {
  // frente +Z é o padrão dos modelos; ajuste fino por modelo se precisar
};
export function glbReady(key) { return glbTemplates.has(key); }
export async function preloadGLBModels(keys, onProgress) {
  const unique = [...new Set(keys.filter(Boolean))];
  let done = 0;
  await Promise.allSettled(unique.map(async (key) => {
    try {
      const url = `${import.meta.env.BASE_URL}models/${key}.glb`;
      const gltf = await gltfLoader.loadAsync(url);
      glbTemplates.set(key, gltf.scene);
    } catch { /* reserva procedural */ }
    done += 1;
    if (onProgress) onProgress(done, unique.length, key);
  }));
}

const kenneyBodyCache = new Map();
function kenneyBodyColor(image) {
  const uuid = image && image.src ? image.src : 'kenney';
  if (kenneyBodyCache.has(uuid)) return kenneyBodyCache.get(uuid);
  let found = null;
  try {
    const c = document.createElement('canvas');
    c.width = image.width; c.height = image.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    const hist = new Map();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 10) continue;
      const k = `${data[i]},${data[i + 1]},${data[i + 2]}`;
      hist.set(k, (hist.get(k) || 0) + 1);
    }
    let best = 0;
    for (const [k, count] of hist) {
      const [r, g, b] = k.split(',').map(Number);
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const sat = mx ? (mx - mn) / mx : 0;
      if (sat > 0.32 && mx > 60 && count > best) { best = count; found = [r, g, b]; }
    }
  } catch { found = null; }
  kenneyBodyCache.set(uuid, found);
  return found;
}
const kenneyTexCache = new Map();
function kenneyBodyColorFromUVs(scene, map) {
  const image = map && map.image;
  if (!image) return null;
  try {
    const c = document.createElement('canvas');
    c.width = image.width; c.height = image.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    const hist = new Map();
    let sampled = 0;
    scene.traverse((o) => {
      if (!o.isMesh || !/body/i.test(o.name || '')) return;
      const uv = o.geometry && o.geometry.attributes && o.geometry.attributes.uv;
      if (!uv) return;
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i), v = uv.getY(i);
        const px = Math.min(c.width - 1, Math.max(0, Math.floor(u * c.width)));
        const py = Math.min(c.height - 1, Math.max(0, Math.floor((map.flipY ? 1 - v : v) * c.height)));
        const idx = (py * c.width + px) * 4;
        if (data[idx + 3] < 10) continue;
        const k = `${data[idx]},${data[idx + 1]},${data[idx + 2]}`;
        hist.set(k, (hist.get(k) || 0) + 1);
        sampled += 1;
      }
    });
    if (!sampled) return null;
    let best = 0, found = null;
    for (const [k, count] of hist) {
      const [r, g, b] = k.split(',').map(Number);
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const sat = mx ? (mx - mn) / mx : 0;
      if (sat > 0.3 && mx > 60 && count > best) { best = count; found = [r, g, b]; }
    }
    return found;
  } catch { return null; }
}
function recolorKenneyTexture(map, tintHex, bodyOverride) {
  if (!map || !map.image || !tintHex) return map;
  const body = bodyOverride || kenneyBodyColor(map.image);
  const cacheKey = `${map.uuid}|${tintHex}|${body ? body.join(',') : 'none'}`;
  if (kenneyTexCache.has(cacheKey)) return kenneyTexCache.get(cacheKey);
  if (!body) { kenneyTexCache.set(cacheKey, map); return map; }
  const tint = new THREE.Color(tintHex);
  const tr = Math.round(tint.r * 255), tg = Math.round(tint.g * 255), tb = Math.round(tint.b * 255);
  const bodyLum = Math.max(1, body[0] * 0.3 + body[1] * 0.59 + body[2] * 0.11);
  const c = document.createElement('canvas');
  c.width = map.image.width; c.height = map.image.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(map.image, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 10) continue;
    const dr = d[i] - body[0], dg = d[i + 1] - body[1], db = d[i + 2] - body[2];
    if (dr * dr + dg * dg + db * db <= 30 * 30) {
      const lum = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
      const f = Math.max(0.72, Math.min(1.12, lum / bodyLum));
      d[i] = Math.min(255, tr * f); d[i + 1] = Math.min(255, tg * f); d[i + 2] = Math.min(255, tb * f);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = map.wrapS;
  tex.flipY = map.flipY;
  tex.anisotropy = 4;
  kenneyTexCache.set(cacheKey, tex);
  return tex;
}
function collectGLBWheels(rootObj) {
  const wheels = [];
  const visit = (o) => {
    for (const child of o.children) {
      if (/wheel|tire|tyre/i.test(child.name || '')) {
        child.userData.spinAxis = 'x';
        wheels.push(child);
      } else {
        visit(child);
      }
    }
  };
  visit(rootObj);
  return wheels;
}

export function createGLBCarModel(key, spec = {}, custom = {}, opts = {}) {
  const template = glbTemplates.get(key);
  if (!template) return null;
  const sc = spec.scale || [1, 1, 1];
  const profile = PROFILES[spec.type] || PROFILES.sedan;
  const clone = template.clone(true);
  clone.traverse((o) => {
    if (o.isMesh) {
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
      if (opts.shadow) { o.castShadow = true; o.receiveShadow = false; }
    }
  });
  /* pintura da lataria */
  const tintColor = custom.paint || spec.paint || '#e2231a';
  let paintMat = null;
  if (opts.tint !== false) {
    if (key.startsWith('kenney/')) {
      let firstMap = null;
      clone.traverse((o) => {
        if (firstMap || !o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const withMap = mats.find((m) => m && m.map);
        if (withMap) firstMap = withMap.map;
      });
      const bodyColor = firstMap ? kenneyBodyColorFromUVs(clone, firstMap) : null;
      clone.traverse((o) => {
        if (!o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) if (m && m.map) m.map = recolorKenneyTexture(m.map, tintColor, bodyColor);
      });
    } else {
      clone.traverse((o) => {
        if (!o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          /* modelos texturizados (Sketchfab realistas): mantem a pintura original */
          if (m && !m.map && /body|chasis|chassis|paint/i.test(m.name || '')) { m.color.set(tintColor); paintMat = m; }
        }
      });
    }
  }

  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const lengthIsZ = size.z >= size.x;
  const rawLength = lengthIsZ ? size.z : size.x;
  const rawWidth = lengthIsZ ? size.x : size.z;
  let scale;
  if (opts.targetWidth) scale = opts.targetWidth / rawWidth;
  else if (opts.targetLength) scale = opts.targetLength / rawLength;
  else if (key.startsWith('kenney/')) scale = (profile.W * sc[2]) / rawWidth;
  else scale = (profile.L * sc[0]) / rawLength;
  const length = rawLength * scale;
  const width = rawWidth * scale;
  const height = size.y * scale;

  const inner = new THREE.Group();
  clone.position.set(-center.x, -box.min.y, -center.z);
  inner.add(clone);
  const holder = new THREE.Group();
  holder.add(inner);
  holder.scale.setScalar(scale);
  const yaw = GLB_YAW[key] != null ? GLB_YAW[key] : (lengthIsZ ? Math.PI / 2 : 0);
  holder.rotation.y = yaw;

  const model = new THREE.Group();
  model.add(holder);
  model.userData.height = height;

  const wheels = collectGLBWheels(clone);
  const root = new THREE.Group();
  root.add(model);
  root.rotation.y = Math.PI / 2;

  const neonColor = custom.neon && custom.neon !== 'none' ? custom.neon : null;
  if (neonColor) {
    const glowMat = new THREE.MeshBasicMaterial({
      map: getGlowTexture(), color: neonColor, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(length * 1.22, width * 1.75), glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.035;
    glow.renderOrder = 2;
    root.add(glow);
  }
  return { root, model, wheels, paintMat, halfW: width / 2, halfL: length / 2 };
}

export function createGLBPoliceModel() {
  const built = createGLBCarModel('kenney/police', { type: 'sedan', paint: '#eef1f2' }, {}, { tint: false, shadow: true, targetWidth: 1.92 });
  if (!built) return null;
  const h = built.model.userData.height || 1.6;
  box(0.44, 0.1, 1.34, trimMat, -0.25, h + 0.02, 0, built.model);
  box(0.4, 0.13, 0.58, policeMats.red, -0.25, h + 0.12, -0.33, built.model);
  box(0.4, 0.13, 0.58, policeMats.blue, -0.25, h + 0.12, 0.33, built.model);
  return built;
}
