import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROAD_HALF, LANE_X } from './data.js';

/* ==========================================================================
   MUNDOS / ESTRADAS 3D
   Três cenários completos com pista reta de duas faixas, faixas pintadas,
   guardrails, postes, placas, cenário em blocos que rolam com a velocidade.
   ========================================================================== */

const CHUNK_LEN = 64;
const CHUNK_COUNT = 10;
const WRAP = CHUNK_LEN * CHUNK_COUNT;
const ROAD_LEN = 520;
const ROAD_CENTER_Z = -190;
export const GROUND_Y = 0;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function noiseTexture(base, variation, seed = 7, size = 256) {
  const rand = rng(seed);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const g = (rand() - 0.5) * variation;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + g));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + g));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + g));
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function skyTexture(stops) {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([p, col]) => g.addColorStop(p, col));
  ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function std(color, roughness = 0.8, metalness = 0.05, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

const dummy = new THREE.Object3D();
function mergeParts(parts, opts = {}) {
  const geos = [];
  const mats = [];
  for (const part of parts) {
    const g = part.g.index ? part.g.toNonIndexed() : part.g.clone();
    dummy.position.set(part.x || 0, part.y || 0, part.z || 0);
    dummy.rotation.set(part.rx || 0, part.ry || 0, part.rz || 0);
    const s = part.s || 1;
    dummy.scale.set(part.sx || s, part.sy || s, part.sz || s);
    dummy.updateMatrix();
    g.applyMatrix4(dummy.matrix);
    geos.push(g);
    mats.push(part.m);
  }
  const merged = mergeGeometries(geos, true);
  geos.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(merged, mats);
  mesh.castShadow = !!opts.castShadow;
  mesh.receiveShadow = !!opts.receiveShadow;
  return mesh;
}

function textBoardTexture(top, main, accent, bg = '#11181c', glow = null) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = accent; ctx.lineWidth = 10; ctx.strokeRect(7, 7, 498, 242);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, 512, 14);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 18; }
  ctx.font = '900 44px "Arial Narrow", Impact, Arial, sans-serif';
  ctx.fillText(top, 256, 68);
  ctx.fillStyle = '#ffffff';
  if (glow) ctx.shadowColor = accent;
  ctx.font = '900 66px "Arial Narrow", Impact, Arial, sans-serif';
  ctx.fillText(main, 256, 150, 470);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.font = '700 22px Arial, sans-serif';
  ctx.fillText('GRIDLINE  •  FUGA NA ESTRADA', 256, 220);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addBillboard(chunk, side, tex) {
  const board = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 5.2), new THREE.MeshBasicMaterial({ map: tex }));
  board.position.set(side * 11.4, 5.4, 0);
  board.rotation.y = -side * 0.24;
  chunk.add(board);
  const postMat = std(0x3a4045, 0.7, 0.3);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(10.8, 5.6, 0.3), postMat);
  frame.position.set(side * 11.4, 5.4, -0.25);
  frame.rotation.y = -side * 0.24;
  chunk.add(frame);
  for (const dx of [-3.7, 3.7]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.2, 0.34), postMat);
    post.position.set(side * 11.4 + dx, 1.5, -0.35);
    chunk.add(post);
  }
}

/* ---------------------------- peças de cenário ---------------------------- */
function makePalm(h = 6.2, lean = 0.12) {
  const trunkMat = std(0x8a6a48, 0.95);
  const leafMat = std(0x2f8050, 0.85);
  const leafMat2 = std(0x3f9a5c, 0.85);
  const parts = [{ g: new THREE.CylinderGeometry(0.17, 0.3, h, 6), m: trunkMat, y: h / 2, rz: lean }];
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.ConeGeometry(0.62, 3.3, 4);
    leaf.translate(0, 1.65, 0);
    parts.push({
      g: leaf, m: i % 2 ? leafMat : leafMat2, x: Math.sin(lean) * h, y: h - 0.1, z: 0,
      rx: 0, ry: (i / 7) * Math.PI * 2, rz: -1.95, sy: 0.55, sx: 1.0, sz: 1.0,
    });
  }
  return mergeParts(parts, { castShadow: true });
}

function makeCactus(h = 3.2) {
  const mat = std(0x3f7a4a, 0.9);
  const parts = [{ g: new THREE.CylinderGeometry(0.2, 0.27, h, 7), m: mat, y: h / 2 }];
  const arm = (side, y, len) => {
    parts.push({ g: new THREE.CylinderGeometry(0.14, 0.16, 0.9, 6), m: mat, x: side * 0.45, y: y - 0.28, rz: Math.PI / 2 });
    parts.push({ g: new THREE.CylinderGeometry(0.13, 0.15, len, 6), m: mat, x: side * 0.85, y: y - 0.28 + len / 2 });
  };
  arm(1, h * 0.55, h * 0.44);
  arm(-1, h * 0.42, h * 0.36);
  return mergeParts(parts, { castShadow: true });
}

function makeMesa(r, h, seed) {
  const rand = rng(seed);
  const matA = std(0x9a4529, 0.96), matB = std(0xc06a3c, 0.95), matCap = std(0xd98a55, 0.95);
  const rot = rand() * Math.PI;
  return mergeParts([
    { g: new THREE.CylinderGeometry(r * 0.82, r * 1.05, h * 0.55, 7), m: matA, y: h * 0.275, ry: rot },
    { g: new THREE.CylinderGeometry(r * 0.7, r * 0.84, h * 0.33, 7), m: matB, y: h * 0.715, ry: rot + 0.3 },
    { g: new THREE.CylinderGeometry(r * 0.66, r * 0.7, h * 0.12, 7), m: matCap, y: h * 0.94, ry: rot + 0.5 },
  ]);
}

function makeRock(r, mat) {
  const geo = new THREE.DodecahedronGeometry(r, 0);
  const p = geo.attributes.position;
  const rand = rng(Math.round(r * 1000) + 3);
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i, p.getX(i) * (0.8 + rand() * 0.4), p.getY(i) * (0.55 + rand() * 0.3), p.getZ(i) * (0.8 + rand() * 0.4));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function makeWindowTexture(seed, palette) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, 64, 128);
  const rand = rng(seed);
  const cols = 8, rows = 18, cw = 64 / cols, ch = 128 / rows;
  for (let r = 0; r < rows; r++) {
    const rowOn = rand() < 0.82;
    for (let col = 0; col < cols; col++) {
      if (rowOn && rand() < 0.44) {
        ctx.globalAlpha = 0.45 + rand() * 0.55;
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        ctx.fillRect(col * cw + cw * 0.2, r * ch + ch * 0.22, cw * 0.6, ch * 0.52);
      }
    }
  }
  ctx.globalAlpha = 1;
  return c;
}

/* --------------------------------- pista --------------------------------- */
function buildRoad(theme, colors) {
  const g = new THREE.Group();
  const asphaltTex = noiseTexture(colors.asphalt, 26, colors.asphaltSeed || 5, 256);
  asphaltTex.repeat.set(3, ROAD_LEN / 6.5);
  asphaltTex.anisotropy = 4;
  const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTex, color: colors.asphaltTint || 0xffffff, roughness: 0.9, metalness: 0.04 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2 + 0.5, ROAD_LEN), asphaltMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, ROAD_CENTER_Z);
  road.receiveShadow = true;
  g.add(road);

  // acostamento / faixa de borda
  const edgeMat = new THREE.MeshBasicMaterial({ color: colors.edgeLine || 0xf2efe2 });
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, ROAD_LEN), edgeMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(side * (ROAD_HALF - 0.42), 0.032, ROAD_CENTER_Z);
    g.add(edge);
  }

  // faixa central tracejada (rola em ciclo de 9 m)
  const dashMat = new THREE.MeshBasicMaterial({ color: colors.dash || 0xf4f0dd });
  const dashCount = 58;
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, 0.02, 3.3), dashMat, dashCount);
  for (let i = 0; i < dashCount; i++) {
    dummy.position.set(0, 0.036, 44 - i * 9);
    dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    dashes.setMatrixAt(i, dummy.matrix);
  }
  dashes.instanceMatrix.needsUpdate = true;
  dashes.frustumCulled = false;
  const dashGroup = new THREE.Group();
  dashGroup.add(dashes);
  g.add(dashGroup);

  // guardrails laterais
  const railMat = colors.railMat;
  for (const side of [-1, 1]) {
    const m = Array.isArray(railMat) ? railMat[side < 0 ? 0 : 1] : railMat;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, colors.railGlow ? 0.16 : 0.3, ROAD_LEN), m);
    rail.position.set(side * (ROAD_HALF + 0.48), colors.railGlow ? 0.72 : 0.58, ROAD_CENTER_Z);
    g.add(rail);
    if (colors.railGlow) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, ROAD_LEN), std(0x1a1f3a, 0.5, 0.4));
      base.position.set(side * (ROAD_HALF + 0.48), 0.3, ROAD_CENTER_Z);
      g.add(base);
    }
  }

  // postes dos guardrails (ciclo de 8 m)
  const postMat = colors.postMat || std(0x565d61, 0.6, 0.4);
  const postCount = 66 * 2;
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.86, 0.13), postMat, postCount);
  let pi = 0;
  for (let i = 0; i < 66; i++) {
    for (const side of [-1, 1]) {
      dummy.position.set(side * (ROAD_HALF + 0.56), 0.43, 40 - i * 8);
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      posts.setMatrixAt(pi++, dummy.matrix);
    }
  }
  posts.instanceMatrix.needsUpdate = true;
  posts.frustumCulled = false;
  const postGroup = new THREE.Group();
  postGroup.add(posts);
  g.add(postGroup);

  // postes de luz (ciclo de 40 m)
  let lightGroup = null;
  if (colors.lights !== false) {
    lightGroup = new THREE.Group();
    const poleMat = colors.poleMat || std(0x454d52, 0.5, 0.55);
    const lampMat = colors.lampMat || new THREE.MeshStandardMaterial({ color: 0xfff2cf, emissive: 0xffd893, emissiveIntensity: 1.4 });
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.13, 7.2, 7);
    const armGeo = new THREE.BoxGeometry(1.9, 0.1, 0.1);
    const lampGeo = new THREE.BoxGeometry(0.85, 0.11, 0.32);
    const count = 14;
    for (let i = 0; i < count; i++) {
      const z = 20 - i * 40;
      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(poleGeo, poleMat); pole.position.set(side * (ROAD_HALF + 1.0), 3.6, z); lightGroup.add(pole);
        const arm = new THREE.Mesh(armGeo, poleMat); arm.position.set(side * (ROAD_HALF + 0.15), 7.15, z); lightGroup.add(arm);
        const lamp = new THREE.Mesh(lampGeo, lampMat); lamp.position.set(side * (ROAD_HALF - 0.65), 7.05, z); lightGroup.add(lamp);
      }
    }
    g.add(lightGroup);
  }

  return { group: g, asphaltTex, dashGroup, postGroup, lightGroup };
}

/* ------------------------------ tema LITORAL ------------------------------ */
function buildCoast(def) {
  const root = new THREE.Group();
  const sky = new THREE.MeshBasicMaterial({ color: 0xbfe0ee });
  const road = buildRoad('coast', {
    asphalt: '#34383c', asphaltTint: 0xffffff, edgeLine: 0xf5f1e2, dash: 0xf7f2dd, asphaltSeed: 11,
    railMat: std(0xb8c0c2, 0.35, 0.72), postMat: std(0x4b545a, 0.55, 0.45),
  });
  root.add(road.group);

  // chão: areia + faixa verde à direita + oceano à esquerda
  const sandTex = noiseTexture('#c8b48a', 18, 31, 128); sandTex.repeat.set(70, 110);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 1100), new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.97 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.04, -330); ground.receiveShadow = true; root.add(ground);

  const grassTex = noiseTexture('#6f9a58', 20, 37, 128); grassTex.repeat.set(14, 90);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(150, 1100), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 }));
  grass.rotation.x = -Math.PI / 2; grass.position.set(84, -0.025, -330); grass.receiveShadow = true; root.add(grass);

  const oceanMat = new THREE.MeshStandardMaterial({ color: 0x2a86ad, roughness: 0.18, metalness: 0.35, envMapIntensity: 1.2 });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(360, 1100), oceanMat);
  ocean.rotation.x = -Math.PI / 2; ocean.position.set(-222, 0.0, -330); root.add(ocean);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1100), new THREE.MeshBasicMaterial({ color: 0xf1fbff, transparent: true, opacity: 0.65 }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(-41.5, 0.012, -330); root.add(foam);

  // sol e nuvens estáticas no horizonte
  const sun = new THREE.Mesh(new THREE.CircleGeometry(26, 28), new THREE.MeshBasicMaterial({ color: 0xfff3cf, fog: false }));
  sun.position.set(-120, 105, -680); root.add(sun);
  const sunGlow = new THREE.Mesh(new THREE.CircleGeometry(70, 28), new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.22, fog: false, depthWrite: false }));
  sunGlow.position.set(-120, 105, -681); root.add(sunGlow);

  // montanhas distantes à direita
  const mountainMat = std(0x7d9b95, 1);
  for (let i = 0; i < 12; i++) {
    const r = rng(300 + i);
    const m = new THREE.Mesh(new THREE.ConeGeometry(55 + r() * 45, 48 + r() * 62, 5), mountainMat);
    m.position.set(140 + r() * 170, 18 + r() * 10, -520 + i * 46 + r() * 30);
    m.rotation.y = r() * 3; root.add(m);
  }

  const chunks = [];
  const billTexts = [['GRIDLINE', 'FUJA DA POLÍCIA'], ['LITORAL NORTE', 'RETA DO MAR'], ['TURBO', 'NITRO E PERFORMANCE'], ['MARÉ ALTA', 'RESTAURANTE & PRAIA']];
  for (let k = 0; k < CHUNK_COUNT; k++) {
    const chunk = new THREE.Group();
    const rand = rng(1000 + k * 37);
    // palmeiras dos dois lados
    const palmCount = 2 + Math.floor(rand() * 2);
    for (let i = 0; i < palmCount; i++) {
      const side = rand() < 0.55 ? 1 : -1;
      const palm = makePalm(5.4 + rand() * 2.2, (rand() - 0.5) * 0.2);
      palm.position.set(side * (10.5 + rand() * 16), 0, -26 + i * 20 + rand() * 10);
      palm.rotation.y = rand() * 6;
      chunk.add(palm);
    }
    // arbustos e pedras
    const bushMat = std(0x4e8a4d, 0.92);
    const rockMat = std(0x8d897c, 0.95);
    for (let i = 0; i < 2; i++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + rand() * 0.7, 0), bushMat);
      b.position.set(9 + rand() * 10, 0.45, -24 + rand() * 48); b.scale.y = 0.75; chunk.add(b);
      const rock = makeRock(0.7 + rand() * 0.9, rockMat);
      rock.position.set(-(13 + rand() * 18), 0.25, -22 + rand() * 44); chunk.add(rock);
    }
    // placa a cada dois blocos
    if (k % 2 === 0) {
      const side = (k / 2) % 2 === 0 ? 1 : -1;
      const txt = billTexts[(k / 2) % billTexts.length];
      addBillboard(chunk, side, textBoardTexture(txt[0], txt[1], '#ff7a3d', '#131a1d'));
    }
    chunk.position.z = 40 - k * CHUNK_LEN;
    root.add(chunk); chunks.push(chunk);
  }

  return {
    root, chunks, road,
    background: skyTexture([[0, '#3f9de0'], [0.38, '#8ccbea'], [0.55, '#e8f1e8'], [0.56, '#ffd9a8'], [0.7, '#ffd09a'], [1, '#79b9a8']]),
    fog: new THREE.FogExp2(0xc9dfe6, 0.0021),
    lights: {
      hemi: [0xe4f5ff, 0x8e805f, 1.55], sun: [0xfff0d2, 2.5, 18, 36, 24, 0, 0, 4], fill: [0xffd6a8, 0.35, -15, 12, 20],
      exposure: 1.02,
    },
  };
}

/* ------------------------------ tema DESERTO ------------------------------ */
function buildDesert(def) {
  const root = new THREE.Group();
  const road = buildRoad('desert', {
    asphalt: '#3b342f', asphaltTint: 0xfff2e6, edgeLine: 0xf6e3bb, dash: 0xf8e6b8, asphaltSeed: 21,
    railMat: std(0x6e4a34, 0.85, 0.15), postMat: std(0x4a3324, 0.9, 0.1), lights: false,
  });
  root.add(road.group);

  const sandTex = noiseTexture('#b55f37', 30, 43, 128); sandTex.repeat.set(50, 80);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1300), new THREE.MeshStandardMaterial({ map: sandTex, color: 0xd9956a, roughness: 0.98 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.05, -360); ground.receiveShadow = true; root.add(ground);
  // manchas de areia mais clara
  const patchMat = new THREE.MeshStandardMaterial({ color: 0xe2a878, roughness: 1, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 6; i++) {
    const patch = new THREE.Mesh(new THREE.CircleGeometry(26 + i * 5, 12), patchMat);
    patch.rotation.x = -Math.PI / 2; patch.position.set((i % 2 ? 1 : -1) * (40 + i * 14), -0.03, -80 - i * 70); patch.scale.y = 0.5; root.add(patch);
  }

  // sol gigante no horizonte
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(42, 32), new THREE.MeshBasicMaterial({ color: 0xffe4a8, fog: false }));
  sunDisc.position.set(-55, 54, -640); root.add(sunDisc);
  const sunGlow = new THREE.Mesh(new THREE.CircleGeometry(130, 32), new THREE.MeshBasicMaterial({ color: 0xffb05a, transparent: true, opacity: 0.3, fog: false, depthWrite: false }));
  sunGlow.position.set(-55, 54, -642); root.add(sunGlow);
  const sunGlow2 = new THREE.Mesh(new THREE.CircleGeometry(260, 32), new THREE.MeshBasicMaterial({ color: 0xff8c42, transparent: true, opacity: 0.16, fog: false, depthWrite: false }));
  sunGlow2.position.set(-55, 54, -644); root.add(sunGlow2);

  // cordilheira distante
  const farMat = new THREE.MeshBasicMaterial({ color: 0x8a3f45, fog: false });
  for (let i = 0; i < 16; i++) {
    const r = rng(700 + i);
    const m = new THREE.Mesh(new THREE.ConeGeometry(55 + r() * 40, 34 + r() * 52, 5), farMat);
    m.position.set(-380 + i * 52 + r() * 20, 10 + r() * 8, -640 - r() * 60);
    m.rotation.y = r() * 3; root.add(m);
  }

  const chunks = [];
  const billTexts = [['GRIDLINE', 'A ESTRADA É SUA'], ['DESERTO RUBRO', 'CANYON MOTEL'], ['POSTO 66', 'ÚLTIMO POSTO POR 200 KM'], ['NITRO', 'TURBO & PERFORMANCE']];
  for (let k = 0; k < CHUNK_COUNT; k++) {
    const chunk = new THREE.Group();
    const rand = rng(2000 + k * 53);
    // mesas próximas
    for (const side of [-1, 1]) {
      const r = 7 + rand() * 6, h = 13 + rand() * 12;
      const mesa = makeMesa(r, h, 3000 + k * 7 + (side > 0 ? 3 : 0));
      mesa.position.set(side * (30 + rand() * 22), 0, -20 + rand() * 40);
      mesa.rotation.y = rand() * 6;
      chunk.add(mesa);
    }
    // mesa gigante ao fundo
    const big = makeMesa(16 + rand() * 10, 28 + rand() * 22, 4000 + k);
    big.position.set((rand() < 0.5 ? -1 : 1) * (95 + rand() * 45), 0, -36 + rand() * 50);
    chunk.add(big);
    // cactos
    const cactusCount = 3 + Math.floor(rand() * 2);
    for (let i = 0; i < cactusCount; i++) {
      const side = rand() < 0.5 ? 1 : -1;
      const cactus = makeCactus(2.2 + rand() * 1.8);
      cactus.position.set(side * (9 + rand() * 14), 0, -28 + i * 16 + rand() * 8);
      cactus.rotation.y = rand() * 6;
      chunk.add(cactus);
    }
    // pedras
    const rockMat = std(0x8a432b, 0.96);
    for (let i = 0; i < 3; i++) {
      const rock = makeRock(0.6 + rand() * 1.1, rockMat);
      rock.position.set((rand() < 0.5 ? 1 : -1) * (8.5 + rand() * 16), 0.2, -28 + rand() * 56);
      rock.rotation.y = rand() * 6; chunk.add(rock);
    }
    // cerca de madeira
    if (k % 2 === 1) {
      const fence = new THREE.Group();
      const wood = std(0x6b4a33, 0.9);
      for (let i = 0; i < 5; i++) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 0.18), wood);
        p.position.set(9.2, 0.75, -30 + i * 11); fence.add(p);
      }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 46), wood);
      bar.position.set(9.2, 1.05, -8); fence.add(bar);
      chunk.add(fence);
    }
    if (k % 2 === 0) {
      const side = (k / 2) % 2 === 0 ? 1 : -1;
      const txt = billTexts[(k / 2) % billTexts.length];
      addBillboard(chunk, side, textBoardTexture(txt[0], txt[1], '#ffb347', '#2a140f'));
    }
    chunk.position.z = 40 - k * CHUNK_LEN;
    root.add(chunk); chunks.push(chunk);
  }

  return {
    root, chunks, road,
    background: skyTexture([[0, '#2c1e5c'], [0.28, '#7c3a6d'], [0.45, '#e2674d'], [0.55, '#ffab5e'], [0.62, '#ffd28a'], [0.7, '#d98a56'], [1, '#8a4a2e']]),
    fog: new THREE.FogExp2(0xe08a5c, 0.0024),
    lights: {
      hemi: [0xffc48f, 0x5a2c20, 1.25], sun: [0xffb36b, 2.6, -26, 30, 22, 0, 0, 4], fill: [0x8fa4ff, 0.45, 16, 14, 26],
      exposure: 1.05,
    },
  };
}

/* ------------------------------- tema NEON -------------------------------- */
function buildNeon(def) {
  const root = new THREE.Group();
  const cyan = 0x24e6ff, magenta = 0xff2bd6;
  const road = buildRoad('neon', {
    asphalt: '#191c28', asphaltTint: 0xdfe4ff, edgeLine: 0x8fa8ff, dash: 0xb8f6ff, asphaltSeed: 33,
    railMat: [
      std(0x06222c, 0.4, 0.3, { emissive: cyan, emissiveIntensity: 1.9 }),
      std(0x2a0626, 0.4, 0.3, { emissive: magenta, emissiveIntensity: 1.9 }),
    ],
    railGlow: true, postMat: std(0x1c2244, 0.5, 0.5),
    poleMat: std(0x1d2346, 0.45, 0.6),
    lampMat: new THREE.MeshStandardMaterial({ color: 0x0a2a3a, emissive: 0x6ff2ff, emissiveIntensity: 2.6 }),
  });
  root.add(road.group);

  // chão com grade neon
  const gridCanvas = document.createElement('canvas'); gridCanvas.width = gridCanvas.height = 128;
  const gctx = gridCanvas.getContext('2d');
  gctx.fillStyle = '#060814'; gctx.fillRect(0, 0, 128, 128);
  gctx.strokeStyle = '#16204a'; gctx.lineWidth = 2;
  gctx.strokeRect(1, 1, 126, 126);
  gctx.strokeStyle = '#2a3f8f'; gctx.lineWidth = 1;
  gctx.beginPath(); gctx.moveTo(64, 0); gctx.lineTo(64, 128); gctx.moveTo(0, 64); gctx.lineTo(128, 64); gctx.stroke();
  const gridTex = new THREE.CanvasTexture(gridCanvas);
  gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping; gridTex.colorSpace = THREE.SRGBColorSpace;
  gridTex.repeat.set(46, 70); gridTex.anisotropy = 4;
  const groundMat = new THREE.MeshStandardMaterial({
    map: gridTex, color: 0x8a96d8, roughness: 0.45, metalness: 0.45, emissive: 0x3b56ff, emissiveIntensity: 0.35, emissiveMap: gridTex,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(920, 1400), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.04, -380); ground.receiveShadow = true; root.add(ground);

  // estrelas e lua
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  const sr = rng(991);
  for (let i = 0; i < 420; i++) {
    starPos.push((sr() - 0.5) * 1300, 40 + sr() * 420, -700 - sr() * 420);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 }));
  stars.frustumCulled = false; root.add(stars);

  const moon = new THREE.Mesh(new THREE.CircleGeometry(24, 32), new THREE.MeshBasicMaterial({ color: 0xe3ebff, fog: false }));
  moon.position.set(120, 130, -680); root.add(moon);
  const moonGlow = new THREE.Mesh(new THREE.CircleGeometry(64, 32), new THREE.MeshBasicMaterial({ color: 0x7f9bff, transparent: true, opacity: 0.2, fog: false, depthWrite: false }));
  moonGlow.position.set(120, 130, -682); root.add(moonGlow);
  // brilho urbano no horizonte
  const horizon = new THREE.Mesh(new THREE.PlaneGeometry(1600, 150), new THREE.MeshBasicMaterial({ color: 0x8a2bd0, transparent: true, opacity: 0.28, fog: false, depthWrite: false }));
  horizon.position.set(0, 30, -660); root.add(horizon);

  const windowPalettes = [
    ['#ffe9a8', '#ffd27a', '#fff6dc', '#8fd8ff'], ['#8fe8ff', '#5fb8ff', '#ff9ae6', '#ffffff'],
    ['#ff9ae6', '#ffd6f6', '#ffe9a8', '#7f9bff'], ['#ffe0a0', '#9ff0ff', '#ffffff', '#ffb0e8'],
  ];
  const windowCanvases = windowPalettes.map((p, i) => makeWindowTexture(500 + i * 17, p));
  const roofMat = std(0x0d1226, 0.6, 0.4);
  const signTexts = ['HOTEL', 'NITRO', 'NEON', '24H', 'FUGA', 'TURBO', 'CYBER', 'CLUB'];
  const signColors = ['#2fe8ff', '#ff3bd4', '#ffe46b', '#7dff8a', '#ff7a3d'];

  const chunks = [];
  for (let k = 0; k < CHUNK_COUNT; k++) {
    const chunk = new THREE.Group();
    const rand = rng(5000 + k * 61);
    for (const side of [-1, 1]) {
      const count = 2 + (rand() < 0.5 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const w = 9 + rand() * 8, d = 8 + rand() * 9, h = 22 + rand() * 54 + (rand() < 0.2 ? 26 : 0);
        const tex = new THREE.CanvasTexture(windowCanvases[Math.floor(rand() * windowCanvases.length)]);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.repeat.set(Math.max(1, Math.round(d / 11)), Math.max(1, Math.round(h / 17)));
        const mat = new THREE.MeshStandardMaterial({
          map: tex, color: 0x2a3358, roughness: 0.55, metalness: 0.4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.85,
        });
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        const x = side * (15 + rand() * 22 + i * 3);
        const z = -28 + (i * 26) + rand() * 8;
        b.position.set(x, h / 2, z);
        chunk.add(b);
        // topo e antena
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 1.2, d * 0.5), roofMat);
        cap.position.set(x, h + 0.6, z); chunk.add(cap);
        if (rand() < 0.55) {
          const beaconMat = new THREE.MeshBasicMaterial({ color: rand() < 0.5 ? 0xff3b5c : 0x6ff2ff });
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.38, 6, 5), beaconMat);
          beacon.position.set(x, h + 3.2, z); chunk.add(beacon);
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 5), roofMat);
          mast.position.set(x, h + 2.0, z); chunk.add(mast);
        }
        // letreiro vertical de neon virado para a pista
        if (rand() < 0.6) {
          const col = signColors[Math.floor(rand() * signColors.length)];
          const txt = signTexts[Math.floor(rand() * signTexts.length)];
          const sc = document.createElement('canvas'); sc.width = 64; sc.height = 256;
          const sx = sc.getContext('2d');
          sx.fillStyle = '#07061a'; sx.fillRect(0, 0, 64, 256);
          sx.strokeStyle = col; sx.lineWidth = 4; sx.strokeRect(3, 3, 58, 250);
          sx.fillStyle = col; sx.shadowColor = col; sx.shadowBlur = 14;
          sx.font = '900 40px Arial Black, Arial'; sx.textAlign = 'center'; sx.textBaseline = 'middle';
          [...txt].forEach((ch, idx) => sx.fillText(ch, 32, 34 + idx * 31));
          const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
          const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 9.6), new THREE.MeshBasicMaterial({ map: stex, fog: false }));
          // colado na quina do prédio voltada para a pista/frente (visível por quem vem atrás)
          sign.position.set(x - side * (w / 2 - 1.3), 8 + rand() * Math.min(14, h * 0.35), z + d / 2 + 0.16);
          sign.rotation.y = 0;
          chunk.add(sign);
        }
      }
    }
    // pequenos letreiros horizontais luminosos
    if (k % 2 === 1) {
      const side = (k % 4 === 1) ? 1 : -1;
      const col = signColors[k % signColors.length];
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 9), new THREE.MeshBasicMaterial({ color: col, fog: false }));
      bar.position.set(side * 9.6, 3.6, 6); chunk.add(bar);
      const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 9), new THREE.MeshBasicMaterial({ color: k % 2 ? '#2fe8ff' : '#ff3bd4', fog: false }));
      bar2.position.set(-side * 9.6, 4.4, -14); chunk.add(bar2);
    }
    chunk.position.z = 40 - k * CHUNK_LEN;
    root.add(chunk); chunks.push(chunk);
  }

  return {
    root, chunks, road,
    background: skyTexture([[0, '#02030f'], [0.36, '#070a26'], [0.55, '#1c1150'], [0.62, '#3d1a6e'], [0.72, '#1a0f38'], [1, '#07081a']]),
    fog: new THREE.FogExp2(0x0d0d2c, 0.0022),
    lights: {
      hemi: [0x7c8cff, 0x241238, 0.95], sun: [0xa9baff, 1.35, 16, 36, 20, 0, 0, 4], fill: [0xff4fd8, 0.5, -14, 10, 18],
      exposure: 1.12,
    },
  };
}

/* ------------------------------ sistema geral ------------------------------ */
export function createWorldSystem(scene) {
  const cache = new Map();
  const builders = { coast: buildCoast, desert: buildDesert, neon: buildNeon };
  let active = null;
  let activeDef = null;

  function ensure(def) {
    let w = cache.get(def.id);
    if (!w) {
      w = builders[def.theme](def);
      w.root.visible = false;
      scene.add(w.root);
      cache.set(def.id, w);
    }
    return w;
  }

  function apply(def) {
    const w = ensure(def);
    for (const [id, other] of cache) other.root.visible = id === def.id;
    active = w; activeDef = def;
    scene.background = w.background;
    scene.fog = w.fog;
    return w;
  }

  function scroll(speed, dt, L) {
    if (!active) return;
    const dz = speed * dt;
    const { road, chunks } = active;
    road.asphaltTex.offset.y = (road.asphaltTex.offset.y + dz / 6.5) % 1;
    road.dashGroup.position.z = (road.dashGroup.position.z + dz) % 9;
    road.postGroup.position.z = (road.postGroup.position.z + dz) % 8;
    if (road.lightGroup) road.lightGroup.position.z = (road.lightGroup.position.z + dz) % 40;
    for (const chunk of chunks) {
      chunk.position.z += dz;
      if (chunk.position.z > 40 + CHUNK_LEN) chunk.position.z -= WRAP;
    }
    if (L && L.scrollOffset) {
      L.scrollOffset.userData.y = ((L.scrollOffset.userData.y || 0) + dz);
    }
  }

  return { ensure, apply, scroll, get active() { return active; }, get activeDef() { return activeDef; } };
}
