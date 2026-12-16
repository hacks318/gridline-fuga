export const SAVE_KEY = 'gridline-fuga-save-v1';
export const SPEED_DIV = 5.5;
export const ROAD_HALF = 5.2;
export const LANE_X = 2.45;
export const MAX_UPGRADE = 5;
export const POLICE_BY_PHASE = [1, 2, 3, 4, 5, 6, 8, 8, 9, 10];
export const PHASE_DISTANCES = [1000, 1300, 1600, 2000, 2400, 2900, 3400, 4000, 4600, 5200];
export const PHASE_REWARDS = [2000, 2800, 3800, 5000, 6500, 8500, 11000, 14500, 19000, 26000];
export const COP_SPEED_KMH = [176, 184, 190, 196, 202, 210, 220, 232, 244, 258];
export const TRAFFIC_BY_PHASE = [0.95, 0.91, 0.87, 0.83, 0.79, 0.75, 0.71, 0.67, 0.63, 0.59];

export const WORLDS = [
  {
    id: 'litoral', name: 'LITORAL NORTE', subtitle: 'ESTRADA DO MAR', theme: 'coast',
    tagline: 'Sol, mar e uma reta infinita pela costa.',
    description: 'A estrada mais tranquila da temporada. Vista de mar, palmeiras e horizonte aberto — ideal para tunar o carro e encher o bolso.',
    mult: 1.0, traffic: 1.0, difficulty: 'FÁCIL', accent: '#35d6c8',
  },
  {
    id: 'deserto', name: 'DESERTO RUBRO', subtitle: 'CANYON AO PÔR DO SOL', theme: 'desert',
    tagline: 'Poeira, rocha vermelha e tráfego pesado.',
    description: 'Mesas gigantes, cactos e um pôr do sol de fogo. Mais caminhões na pista e 20% a mais de dinheiro em cada fuga.',
    mult: 1.2, traffic: 1.14, difficulty: 'MÉDIO', accent: '#ff9b52',
  },
  {
    id: 'neon', name: 'NEON DISTRICT', subtitle: 'CIDADE À NOITE', theme: 'neon',
    tagline: 'Arranha-céus, neon e adrenalina depois da meia-noite.',
    description: 'A reta mais perigosa: trânsito denso, luzes de neon e a maior recompensa do jogo — 45% a mais em cada fase concluída.',
    mult: 1.45, traffic: 1.26, difficulty: 'DIFÍCIL', accent: '#ff4fd8',
  },
  {
    id: 'treino', name: 'MUNDO ABERTO', subtitle: 'MODO TREINO LIVRE', theme: 'coast',
    tagline: 'Área livre para treinar sem polícia e sem meta.',
    description: 'Modo treino na estrada do litoral: sem polícia, sem distância para cumprir e com acostamento largo para praticar trocas de faixa, curvas e o nitro. Perfeito para aprender antes das fases.',
    mult: 1.0, traffic: 0.9, difficulty: 'LIVRE', accent: '#7dff8a',
  },
];

export const UPGRADE_TYPES = [
  { id: 'motor', name: 'MOTOR', desc: '+2,5% de velocidade máxima por nível', costs: [800, 1500, 2600, 4200, 6500] },
  { id: 'turbo', name: 'TURBO', desc: '+4% de aceleração por nível', costs: [700, 1300, 2300, 3800, 5800] },
  { id: 'pneus', name: 'PNEUS', desc: '+4% de agilidade nas trocas de faixa', costs: [600, 1100, 2000, 3300, 5000] },
  { id: 'nitro', name: 'NITRO', desc: '+16 de capacidade e +4% de recarga por nível', costs: [750, 1400, 2400, 3900, 6000] },
];

export const PAINTS = [
  { name: 'Vermelho Corrida', value: '#e2231a' }, { name: 'Laranja Sunset', value: '#ff7a1e' },
  { name: 'Amarelo Racing', value: '#f2c21a' }, { name: 'Verde Lima', value: '#7ed63f' },
  { name: 'Verde Esmeralda', value: '#168f6a' }, { name: 'Azul Bayside', value: '#2f6fd6' },
  { name: 'Azul Meia-noite', value: '#1b2a5e' }, { name: 'Roxo Neon', value: '#7b2ff7' },
  { name: 'Rosa Choque', value: '#ff3da6' }, { name: 'Branco Perolado', value: '#eef0ef' },
  { name: 'Prata Cromo', value: '#b7bdc5' }, { name: 'Cinza Grafite', value: '#4a515a' },
  { name: 'Preto Fosco', value: '#1c1f24' }, { name: 'Marrom Bronze', value: '#8a5a34' },
];
export const RIMS = [
  { name: 'Prata', value: '#cfd5db' }, { name: 'Preto', value: '#1b1e23' }, { name: 'Ouro', value: '#d8a63a' },
  { name: 'Branco', value: '#f1f2f0' }, { name: 'Bronze', value: '#a8724a' }, { name: 'Azul', value: '#3b6fe0' },
];
export const NEONS = [
  { name: 'Desligado', value: 'none' }, { name: 'Ciano', value: '#19e6ff' }, { name: 'Rosa', value: '#ff2bd6' },
  { name: 'Verde', value: '#9dff3a' }, { name: 'Laranja', value: '#ff8a1e' }, { name: 'Vermelho', value: '#ff2d2d' },
];
export const SPOILERS = [
  { id: 'stock', name: 'Original' }, { id: 'none', name: 'Sem aerofólio' }, { id: 'lip', name: 'Spoiler Lip' }, { id: 'gt', name: 'Asa GT' },
];

/* Os 30 carros. Os 11 primeiros são liberados pelo starter e pelas fases 1–10; os demais são comprados na loja. */
const RAW_CARS = [
  ['lancer-evo-x', 'Mitsubishi Lancer Evo X', 'LANCER EVO X', 'MITSUBISHI', 'SEDÃ DE RALI', 'starter', 0, 'sedan', '#e23b32', 232, 6.8, 8.6, 6.5, 'lip', { scoop: true }, ['Motor 4B11 Turbo', { accel: 0.05 }]],
  ['skyline-r34', 'Nissan Skyline GT-R R34', 'SKYLINE R34', 'NISSAN', 'LENDA JDM', 'phase', 0, 'coupe', '#2f6fd6', 255, 7.6, 8.4, 6.2, 'gt', {}, ['AWD ATTESA', { handling: 0.06 }]],
  ['gtr-r35', 'Nissan GT-R R35', 'GT-R R35', 'NISSAN', 'GODZILLA', 'phase', 0, 'coupe', '#b9c0c7', 285, 8.2, 8.6, 6.4, 'lip', {}, ['Câmbio Dual-Clutch', { speed: 0.04 }]],
  ['supra-mk4', 'Toyota Supra MK4', 'SUPRA MK4', 'TOYOTA', 'LENDA 2JZ', 'phase', 0, 'coupe', '#f28c28', 270, 8.0, 7.2, 5.8, 'gt', {}, ['Motor 2JZ-GTE', { accel: 0.07 }]],
  ['supra-mk5', 'Toyota Supra MK5', 'SUPRA MK5', 'TOYOTA', 'TUNER MODERNO', 'phase', 0, 'coupe', '#eef1f2', 280, 8.1, 8.0, 6.2, 'lip', {}, ['Turbo B58', { speed: 0.03, accel: 0.03 }]],
  ['impreza-wrx', 'Subaru Impreza WRX STI', 'IMPREZA STI', 'SUBARU', 'RALI JAPONÊS', 'phase', 0, 'sedan', '#2a5bd7', 250, 7.4, 8.2, 6.8, 'gt', { scoop: true }, ['Tração Integral STI', { handling: 0.07 }]],
  ['rx-7', 'Mazda RX-7', 'RX-7', 'MAZDA', 'ROTATIVO FD', 'phase', 0, 'coupe', '#f4c430', 262, 7.5, 8.3, 5.6, 'lip', {}, ['Motor Rotativo 13B', { speed: 0.04 }]],
  ['rx-8', 'Mazda RX-8', 'RX-8', 'MAZDA', 'ROTATIVO 4 PORTAS', 'phase', 0, 'coupe', '#b4202a', 240, 6.9, 8.0, 6.0, 'lip', {}, ['Chassi Leve', { handling: 0.05 }]],
  ['civic-type-r', 'Honda Civic Type R', 'CIVIC TYPE R', 'HONDA', 'HOT HATCH', 'phase', 0, 'hatch', '#f3f4f2', 260, 7.2, 8.5, 6.0, 'gt', {}, ['VTEC Turbo', { accel: 0.06 }]],
  ['nsx', 'Honda NSX', 'NSX', 'HONDA', 'SUPERCAR JAPONESA', 'phase', 0, 'super', '#d92525', 290, 8.0, 8.7, 5.8, 'lip', {}, ['Aero Ativo', { speed: 0.04, handling: 0.03 }]],
  ['camaro', 'Chevrolet Camaro', 'CAMARO', 'CHEVROLET', 'MUSCLE V8', 'phase', 0, 'muscle', '#f5c518', 280, 7.8, 7.3, 7.4, 'lip', {}, ['V8 6.2', { speed: 0.05 }]],
  ['corvette', 'Chevrolet Corvette', 'CORVETTE', 'CHEVROLET', 'AMERICANO PURO', 'shop', 25000, 'super', '#f2c21a', 305, 8.3, 8.1, 6.8, 'lip', {}, ['Fibra de Carbono', { speed: 0.04 }]],
  ['charger', 'Dodge Charger', 'CHARGER', 'DODGE', 'SEDÃ MUSCLE', 'shop', 30000, 'sedan', '#23262b', 275, 7.5, 6.9, 8.2, 'lip', {}, ['Blindagem Reforçada', { armor: 0.1 }]],
  ['challenger', 'Dodge Challenger', 'CHALLENGER', 'DODGE', 'MUSCLE CLÁSSICO', 'shop', 34000, 'muscle', '#e8611c', 272, 7.6, 6.8, 8.0, 'lip', {}, ['Supercharger Hellcat', { accel: 0.06 }]],
  ['mustang', 'Ford Mustang', 'MUSTANG', 'FORD', 'PONY CAR', 'shop', 38000, 'muscle', '#2b5fc7', 278, 7.7, 7.0, 7.6, 'lip', {}, ['Eixo Curto 4.10', { accel: 0.05 }]],
  ['ford-gt', 'Ford GT', 'FORD GT', 'FORD', 'SUPERCAR AMERICANA', 'shop', 88000, 'super', '#4aa3df', 330, 8.9, 8.6, 6.6, 'lip', {}, ['EcoBoost V6 Race', { speed: 0.05 }]],
  ['bmw-m3', 'BMW M3', 'M3', 'BMW', 'SEDÃ ESPORTIVO', 'shop', 52000, 'sedan', '#3a4149', 290, 8.2, 8.4, 7.2, 'lip', {}, ['Diferencial Ativo M', { handling: 0.05 }]],
  ['bmw-m5', 'BMW M5', 'M5', 'BMW', 'SUPER SEDÃ', 'shop', 66000, 'sedan', '#243b6b', 305, 8.4, 8.0, 7.8, 'lip', {}, ['Tração xDrive M', { handling: 0.06 }]],
  ['amg-gt', 'Mercedes-Benz AMG GT', 'AMG GT', 'MERCEDES', 'SUPERCAR ALEMÃ', 'shop', 98000, 'super', '#b7bcc2', 318, 8.6, 8.2, 6.8, 'lip', {}, ['Motor V8 Biturbo', { accel: 0.05 }]],
  ['audi-r8', 'Audi R8', 'R8', 'AUDI', 'V10 QUATTRO', 'shop', 112000, 'super', '#9aa2aa', 325, 8.9, 8.8, 6.9, 'lip', {}, ['Quattro', { handling: 0.06 }]],
  ['porsche-911', 'Porsche 911 Turbo', '911 TURBO', 'PORSCHE', 'TRASEIRA LENDÁRIA', 'shop', 128000, 'coupe', '#f1f1ee', 330, 9.0, 8.9, 7.4, 'gt', {}, ['PDK Launch', { accel: 0.05 }]],
  ['porsche-cayman', 'Porsche Cayman', 'CAYMAN', 'PORSCHE', 'PRECISÃO ALEMÃ', 'shop', 96000, 'coupe', '#f1c232', 300, 8.4, 9.0, 6.8, 'lip', {}, ['Suspensão PASM', { handling: 0.05 }]],
  ['aventador', 'Lamborghini Aventador', 'AVENTADOR', 'LAMBORGHINI', 'V12 ITALIANO', 'shop', 195000, 'hyper', '#ff7a1a', 350, 9.2, 8.7, 7.0, 'gt', {}, ['V12 6.5', { speed: 0.06 }]],
  ['huracan', 'Lamborghini Huracán', 'HURACÁN', 'LAMBORGHINI', 'V10 ITALIANO', 'shop', 178000, 'super', '#6fd63f', 340, 9.1, 9.0, 6.9, 'lip', {}, ['Aerodinâmica Attiva', { speed: 0.05 }]],
  ['mclaren-p1', 'McLaren P1', 'MCLAREN P1', 'MCLAREN', 'HÍBRIDO HIPER', 'shop', 300000, 'hyper', '#ff8a00', 360, 9.4, 9.1, 7.2, 'gt', {}, ['Hybrid Boost IPAS', { accel: 0.06 }]],
  ['mclaren-720s', 'McLaren 720S', '720S', 'MCLAREN', 'SUPERCAR BRITÂNICA', 'shop', 255000, 'super', '#ff7a2f', 350, 9.2, 9.2, 7.0, 'lip', {}, ['MonoCage II', { handling: 0.06 }]],
  ['veyron', 'Bugatti Veyron', 'VEYRON', 'BUGATTI', 'W16 QUAD-TURBO', 'shop', 360000, 'hyper', '#7d93b5', 380, 9.3, 8.0, 8.2, 'gt', {}, ['W16 Quad-Turbo', { speed: 0.07 }]],
  ['chiron', 'Bugatti Chiron', 'CHIRON', 'BUGATTI', '400 KM/H', 'shop', 420000, 'hyper', '#2c5bd0', 400, 9.5, 8.1, 8.4, 'gt', {}, ['Speed Key', { speed: 0.08 }]],
  ['agera', 'Koenigsegg Agera', 'AGERA', 'KOENIGSEGG', 'HIPERCARRO SUECO', 'shop', 470000, 'hyper', '#e9ecef', 405, 9.5, 8.8, 7.6, 'gt', {}, ['Triplex Suspension', { handling: 0.07 }]],
  ['ferrari-sf90', 'Ferrari SF90 Stradale', 'SF90 STRADALE', 'FERRARI', 'O MAIS CARO', 'shop', 520000, 'hyper', '#e2231a', 420, 9.8, 9.3, 7.8, 'gt', {}, ['Pacote Elétrico 1000cv', { speed: 0.08, accel: 0.05 }]],
];

export const CARS = RAW_CARS.map((r, index) => ({
  index, id: r[0], name: r[1], short: r[2], brand: r[3], tag: r[4], unlock: r[5], price: r[6], type: r[7],
  paint: r[8], topSpeed: r[9], acceleration: r[10], handling: r[11], armor: r[12], spoiler: r[13],
  extras: r[14] || {}, part: { id: r[0], name: r[15][0], mods: r[15][1] },
  unlockPhase: r[5] === 'phase' ? index : null,
}));

/* Modelos 3D baixados de sites de modelagem (carregados de public/models/):
   - Poly Pizza (poly.pizza): modelos reais dos carros abaixo.
   - Kenney Car Kit (kenney.nl, CC0): variantes por tipo de carroceria. */
const POLY_GLB = {
  'gtr-r35': 'poly/gtr-r35',
  'rx-7': 'poly/rx-7',
  camaro: 'poly/camaro',
  charger: 'poly/charger',
  challenger: 'poly/challenger',
  'ferrari-sf90': 'poly/ferrari-three',
};
const KENNEY_BY_TYPE = {
  sedan: ['kenney/sedan', 'kenney/sedan-sports'],
  coupe: ['kenney/hatchback-sports', 'kenney/sedan-sports'],
  muscle: ['kenney/sedan-sports', 'kenney/sedan'],
  hatch: ['kenney/hatchback-sports', 'kenney/suv'],
  super: ['kenney/race-future', 'kenney/race'],
  hyper: ['kenney/race-future', 'kenney/race'],
};
for (const car of CARS) {
  car.glb = POLY_GLB[car.id] || KENNEY_BY_TYPE[car.type][car.index % 2];
}

/* Velocidade máxima REAL de cada modelo (km/h, valores de fábrica
   aproximados na ordem oficial da lista). */
const REAL_TOP_SPEEDS = [
  250, 265, 315, 280, 250, 255, 257, 235, 275, 307,
  290, 296, 282, 282, 250, 330, 290, 305, 303, 330,
  330, 285, 350, 325, 350, 341, 407, 420, 440, 340,
];
for (const car of CARS) {
  car.topSpeed = REAL_TOP_SPEEDS[car.index];
}

/* Modelos realistas do Sketchfab (CC-BY/CC0, otimizados com gltf-transform),
   carregados sob demanda quando o carro é exibido. */
const SF_GLB = [
  'lancer-evo-x', 'skyline-r34', 'supra-mk4', 'impreza-wrx', 'mustang', 'porsche-911',
  'huracan', 'aventador', 'chiron', 'mclaren-p1', 'civic-type-r', 'nsx', 'corvette',
  'ford-gt', 'bmw-m3', 'amg-gt', 'audi-r8', 'porsche-cayman', 'mclaren-720s',
  'veyron', 'agera', 'rx-8', 'bmw-m5', 'supra-mk5',
  'gtr-r35', 'rx-7', 'camaro', 'charger', 'challenger', 'ferrari-sf90',
];
for (const car of CARS) {
  if (SF_GLB.includes(car.id)) car.glbSf = 'sketchfab/' + car.id;
}

export const DEFAULT_SAVE = {
  money: 0,
  ownedCars: ['lancer-evo-x'],
  selectedCarId: 'lancer-evo-x',
  selectedWorldId: 'litoral',
  unlockedPhase: 1,
  completedPhases: [],
  upgrades: {},
  custom: {},
  parts: {},
  sound: true,
};
