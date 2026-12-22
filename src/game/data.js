export const STORAGE_KEY = 'metro_dash_save_v1';

export const CHARACTERS = [
  {
    id: 'kai',
    name: 'Kai',
    role: 'Street Sprinter',
    price: 0,
    skin: '#f4c095',
    hair: '#3b2618',
    outfit: '#2563eb',
    accent: '#ff6b4a',
    pants: '#475569',
    shoes: '#ff5d3a',
    sole: '#f8fafc',
    headgear: 'cap',
    headgearColor: '#ff6b4a',
    perk: 'Balanced runner'
  },
  {
    id: 'maya',
    name: 'Maya',
    role: 'Beat Skater',
    price: 400,
    skin: '#c68652',
    hair: '#1e1b18',
    outfit: '#f59e0b',
    accent: '#14b8a6',
    pants: '#1e293b',
    shoes: '#14b8a6',
    sole: '#ffffff',
    headgear: 'headphones',
    headgearColor: '#0ea5e9',
    perk: '+5% coin glow'
  },
  {
    id: 'bolt',
    name: 'Bolt',
    role: 'Express Pro',
    price: 900,
    skin: '#8d5524',
    hair: '#111827',
    outfit: '#dc2626',
    accent: '#facc15',
    pants: '#1f2937',
    shoes: '#111827',
    sole: '#facc15',
    headgear: 'visor',
    headgearColor: '#facc15',
    perk: 'Fast lane snap'
  },
  {
    id: 'nori',
    name: 'Nori',
    role: 'Harbor Courier',
    price: 1500,
    skin: '#f1c9a5',
    hair: '#1f2937',
    outfit: '#059669',
    accent: '#a3e635',
    pants: '#334155',
    shoes: '#a3e635',
    sole: '#f8fafc',
    headgear: 'beanie',
    headgearColor: '#10b981',
    perk: 'Crisp jump lift'
  },
  {
    id: 'nova',
    name: 'Nova',
    role: 'Night Glider',
    price: 2500,
    skin: '#d9a47e',
    hair: '#312e81',
    outfit: '#1e40af',
    accent: '#22d3ee',
    pants: '#0f172a',
    shoes: '#22d3ee',
    sole: '#e0f2fe',
    headgear: 'visor',
    headgearColor: '#22d3ee',
    perk: 'Sleek aero kit'
  },
  {
    id: 'rex',
    name: 'Rex',
    role: 'Line Legend',
    price: 4000,
    skin: '#6f4222',
    hair: '#0b0f19',
    outfit: '#f8fafc',
    accent: '#f97316',
    pants: '#0f172a',
    shoes: '#f97316',
    sole: '#fef08a',
    headgear: 'cap',
    headgearColor: '#0f172a',
    perk: 'Golden crown flair'
  }
];

export const HOVERBOARDS = [
  {
    id: 'classic',
    name: 'Classic Glide',
    price: 0,
    deckColor: '#ff6b4a',
    stripeColor: '#fde047',
    glowColor: '#38bdf8',
    perk: 'Standard shield',
    jumpBoost: 1,
    magnetBonus: 0,
    coinBonus: 1,
    gravityScale: 1
  },
  {
    id: 'bouncer',
    name: 'Sky Bouncer',
    price: 500,
    deckColor: '#10b981',
    stripeColor: '#f8fafc',
    glowColor: '#a3e635',
    perk: 'Higher jumps',
    jumpBoost: 1.24,
    magnetBonus: 0,
    coinBonus: 1,
    gravityScale: 0.94
  },
  {
    id: 'wave',
    name: 'Wave Rider',
    price: 1100,
    deckColor: '#0284c7',
    stripeColor: '#67e8f9',
    glowColor: '#22d3ee',
    perk: 'Built-in magnet',
    jumpBoost: 1,
    magnetBonus: 4.5,
    coinBonus: 1,
    gravityScale: 1
  },
  {
    id: 'gold',
    name: 'Gold Streak',
    price: 1800,
    deckColor: '#eab308',
    stripeColor: '#fef9c3',
    glowColor: '#f59e0b',
    perk: '2x coins while riding',
    jumpBoost: 1.05,
    magnetBonus: 0,
    coinBonus: 2,
    gravityScale: 1
  },
  {
    id: 'drift',
    name: 'Cloud Drift',
    price: 2600,
    deckColor: '#f1f5f9',
    stripeColor: '#fb7185',
    glowColor: '#38bdf8',
    perk: 'Smooth hangtime',
    jumpBoost: 1.12,
    magnetBonus: 1.8,
    coinBonus: 1,
    gravityScale: 0.78
  }
];

export const WORLDS = [
  {
    id: 'sunny',
    name: 'Sunny Central',
    price: 0,
    skyTop: '#1d78d8',
    skyMid: '#5ab8fa',
    skyBottom: '#d8f1ff',
    fogColor: '#bfe7ff',
    fogNear: 52,
    fogFar: 170,
    sunColor: '#fff4cf',
    hemiSky: '#a8e1ff',
    hemiGround: '#8b7355',
    ambientIntensity: 0.65,
    dirIntensity: 1.25,
    groundColor: '#7ca85f',
    wallBase: '#e8dec8',
    buildingPalette: ['#f3b562', '#e07a5f', '#4e9bd9', '#70b77e', '#f2e8cf', '#3d7ea6'],
    trainPalette: [
      { body: '#e03e36', stripe: '#facc15', roof: '#cfd8dc' },
      { body: '#0d9488', stripe: '#e0f2fe', roof: '#cbd5e1' },
      { body: '#2563eb', stripe: '#fde047', roof: '#d1d5db' },
      { body: '#f59e0b', stripe: '#ffffff', roof: '#d6d3d1' }
    ],
    treeCrown: '#3ea355',
    treeCrownAlt: '#5cc460',
    lampGlow: '#fff8c4',
    cloudColor: '#ffffff'
  },
  {
    id: 'sunset',
    name: 'Sunset Harbor',
    price: 600,
    skyTop: '#1e3a5f',
    skyMid: '#ea580c',
    skyBottom: '#fde68a',
    fogColor: '#f8b980',
    fogNear: 48,
    fogFar: 165,
    sunColor: '#ffd28a',
    hemiSky: '#ffba8a',
    hemiGround: '#593b2f',
    ambientIntensity: 0.62,
    dirIntensity: 1.35,
    groundColor: '#8d7a4c',
    wallBase: '#dfbe9f',
    buildingPalette: ['#b45309', '#c2410c', '#334155', '#e76f51', '#f4a261', '#264653'],
    trainPalette: [
      { body: '#be123c', stripe: '#fde68a', roof: '#cbd5e1' },
      { body: '#0369a1', stripe: '#fed7aa', roof: '#cbd5e1' },
      { body: '#ea580c', stripe: '#fef9c3', roof: '#e2e8f0' },
      { body: '#115e59', stripe: '#fbbf24', roof: '#cbd5e1' }
    ],
    treeCrown: '#7c9a3d',
    treeCrownAlt: '#c97d2f',
    lampGlow: '#ffd166',
    cloudColor: '#ffe4c4'
  },
  {
    id: 'sakura',
    name: 'Blossom Park',
    price: 1200,
    skyTop: '#3b82f6',
    skyMid: '#93c5fd',
    skyBottom: '#ffe4ec',
    fogColor: '#f6d8e3',
    fogNear: 52,
    fogFar: 170,
    sunColor: '#fff0f3',
    hemiSky: '#ffcce0',
    hemiGround: '#6b705c',
    ambientIntensity: 0.72,
    dirIntensity: 1.15,
    groundColor: '#6ea86a',
    wallBase: '#f1e3df',
    buildingPalette: ['#f8edeb', '#e2ece9', '#f4978e', '#5fa8d3', '#fbc4ab', '#6d9dc5'],
    trainPalette: [
      { body: '#0284c7', stripe: '#f9a8d4', roof: '#e2e8f0' },
      { body: '#f43f5e', stripe: '#ffffff', roof: '#e2e8f0' },
      { body: '#14b8a6', stripe: '#fef08a', roof: '#e2e8f0' },
      { body: '#f8fafc', stripe: '#fb7185', roof: '#cbd5e1' }
    ],
    treeCrown: '#ff8fb1',
    treeCrownAlt: '#ffb7c5',
    lampGlow: '#fff1d6',
    cloudColor: '#fff5f8'
  },
  {
    id: 'night',
    name: 'Starlight Express',
    price: 1800,
    skyTop: '#0b1528',
    skyMid: '#162d50',
    skyBottom: '#2d4b73',
    fogColor: '#1d3659',
    fogNear: 46,
    fogFar: 155,
    sunColor: '#b9dbff',
    hemiSky: '#5882b8',
    hemiGround: '#1e293b',
    ambientIntensity: 0.78,
    dirIntensity: 0.95,
    groundColor: '#253c48',
    wallBase: '#2c3e55',
    buildingPalette: ['#1f334d', '#28405e', '#334e68', '#1d3557', '#2b4a62', '#3a506b'],
    trainPalette: [
      { body: '#0ea5e9', stripe: '#fef08a', roof: '#94a3b8' },
      { body: '#f43f5e', stripe: '#67e8f9', roof: '#94a3b8' },
      { body: '#f59e0b', stripe: '#e0f2fe', roof: '#94a3b8' },
      { body: '#10b981', stripe: '#fef9c3', roof: '#94a3b8' }
    ],
    treeCrown: '#1f6f5b',
    treeCrownAlt: '#2d8a6e',
    lampGlow: '#fef08a',
    cloudColor: '#3b597d'
  }
];

export const UPGRADES = [
  { id: 'magnet', name: 'Coin Magnet', icon: 'magnet', desc: 'Pull coins from all 3 lanes', baseDuration: 8, perLevel: 2.5, costs: [200, 450, 900, 1600, 2600] },
  { id: 'jetpack', name: 'Jetpack', icon: 'jetpack', desc: 'Soar on the sky coin highway', baseDuration: 7, perLevel: 2.0, costs: [250, 550, 1100, 1900, 3000] },
  { id: 'sneakers', name: 'Super Sneakers', icon: 'sneakers', desc: 'Vault straight onto train roofs', baseDuration: 8, perLevel: 2.2, costs: [200, 450, 900, 1600, 2600] },
  { id: 'multiplier', name: '2x Multiplier', icon: 'multiplier', desc: 'Double your live score rate', baseDuration: 8, perLevel: 2.5, costs: [250, 550, 1100, 1900, 3000] }
];

export const CONSUMABLES = [
  { id: 'hoverboard', name: 'Hoverboard', desc: 'Crash shield + blast wave', price: 150, bundle: 1 },
  { id: 'hoverboard5', name: '5x Hoverboards', desc: 'Value pack for long runs', price: 650, bundle: 5, itemId: 'hoverboard' },
  { id: 'headstart', name: 'Headstart', desc: 'Rocket past the opening rush', price: 350, bundle: 1 },
  { id: 'scoreBooster', name: 'Score Booster', desc: '+5x multiplier for one run', price: 450, bundle: 1 }
];

export const MISSION_POOL = [
  { type: 'coinsRun', target: 80, label: 'Collect {n} coins in one run', rewardCoins: 200 },
  { type: 'coinsRun', target: 160, label: 'Collect {n} coins in one run', rewardCoins: 350 },
  { type: 'coinsTotal', target: 300, label: 'Collect {n} coins total', rewardCoins: 300 },
  { type: 'scoreRun', target: 2500, label: 'Score {n} in one run', rewardCoins: 250 },
  { type: 'scoreRun', target: 7500, label: 'Score {n} in one run', rewardCoins: 450 },
  { type: 'jumps', target: 15, label: 'Jump {n} times', rewardCoins: 180 },
  { type: 'jumps', target: 35, label: 'Jump {n} times', rewardCoins: 320 },
  { type: 'rolls', target: 10, label: 'Roll under barriers {n} times', rewardCoins: 180 },
  { type: 'rolls', target: 25, label: 'Roll under barriers {n} times', rewardCoins: 320 },
  { type: 'powerups', target: 2, label: 'Pick up {n} power-ups', rewardCoins: 220 },
  { type: 'powerups', target: 5, label: 'Pick up {n} power-ups', rewardCoins: 380 },
  { type: 'hoverboards', target: 1, label: 'Activate a hoverboard', rewardCoins: 200 },
  { type: 'hoverboards', target: 3, label: 'Activate {n} hoverboards', rewardCoins: 350 },
  { type: 'distanceRun', target: 350, label: 'Run {n}m in one run', rewardCoins: 220 },
  { type: 'distanceRun', target: 800, label: 'Run {n}m in one run', rewardCoins: 420 },
  { type: 'lanes', target: 30, label: 'Switch lanes {n} times', rewardCoins: 180 },
  { type: 'roofs', target: 3, label: 'Run on top of {n} trains', rewardCoins: 280 }
];

export const DAILY_REWARDS = [
  { day: 1, label: '250 Coins', coins: 250, hoverboards: 0, keys: 0 },
  { day: 2, label: '2 Hoverboards', coins: 0, hoverboards: 2, keys: 0 },
  { day: 3, label: '500 Coins', coins: 500, hoverboards: 0, keys: 0 },
  { day: 4, label: '1 Key + 300 Coins', coins: 300, hoverboards: 0, keys: 1 },
  { day: 5, label: '3 Hoverboards', coins: 0, hoverboards: 3, keys: 0 },
  { day: 6, label: '900 Coins', coins: 900, hoverboards: 0, keys: 0 },
  { day: 7, label: '2 Keys + 1,200 Coins', coins: 1200, hoverboards: 2, keys: 2 }
];

export function createMissionSet(level = 1) {
  const scale = 1 + Math.min(level - 1, 10) * 0.25;
  const chosen = [];
  const usedTypes = new Set();
  const shuffled = [...MISSION_POOL].sort(() => Math.random() - 0.5);
  for (const tpl of shuffled) {
    if (usedTypes.has(tpl.type)) continue;
    usedTypes.add(tpl.type);
    const target = tpl.type === 'hoverboards' && tpl.target === 1
      ? 1
      : Math.max(2, Math.round(tpl.target * scale / (tpl.target >= 100 ? 10 : 1)) * (tpl.target >= 100 ? 10 : 1));
    chosen.push({
      id: `${tpl.type}_${level}_${chosen.length}`,
      type: tpl.type,
      target,
      progress: 0,
      done: false,
      label: tpl.label.replace('{n}', target.toLocaleString()),
      rewardCoins: Math.round(tpl.rewardCoins * (1 + (level - 1) * 0.15))
    });
    if (chosen.length === 3) break;
  }
  return chosen;
}

export function defaultSave() {
  return {
    coins: 350,
    keys: 3,
    bestScore: 0,
    bestDistance: 0,
    totalRuns: 0,
    totalCoins: 0,
    multiplierLevel: 1,
    missions: createMissionSet(1),
    unlockedCharacters: ['kai'],
    selectedCharacter: 'kai',
    unlockedBoards: ['classic'],
    selectedBoard: 'classic',
    unlockedWorlds: ['sunny'],
    selectedWorld: 'sunny',
    hoverboards: 3,
    headstarts: 1,
    scoreBoosters: 1,
    upgrades: {
      magnet: 1,
      jetpack: 1,
      sneakers: 1,
      multiplier: 1
    },
    settings: {
      sfx: true,
      music: true,
      quality: 'auto', // 'auto' | 'high' | 'low'
      tvMode: false,
      touchButtons: true
    },
    dailyStreak: 0,
    lastDailyDate: ''
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    const base = defaultSave();
    const merged = {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) }
    };
    if (!Array.isArray(merged.missions) || merged.missions.length !== 3) {
      merged.missions = createMissionSet(merged.multiplierLevel || 1);
    }
    return merged;
  } catch {
    return defaultSave();
  }
}

export function persistSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Storage quota or private browsing fallback
  }
}

export function getUpgradeDuration(save, id) {
  const def = UPGRADES.find((u) => u.id === id);
  const lvl = save.upgrades?.[id] || 1;
  return def.baseDuration + (lvl - 1) * def.perLevel;
}

export function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function isDailyAvailable(save) {
  return save.lastDailyDate !== todayKey();
}

export function claimDailyReward(save) {
  const today = todayKey();
  if (save.lastDailyDate === today) return null;
  const yesterday = new Date(Date.now() - 86400000);
  const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  save.dailyStreak = save.lastDailyDate === yKey ? (save.dailyStreak % 7) + 1 : 1;
  save.lastDailyDate = today;
  const reward = DAILY_REWARDS[save.dailyStreak - 1];
  save.coins += reward.coins;
  save.hoverboards += reward.hoverboards;
  save.keys += reward.keys;
  persistSave(save);
  return reward;
}

export function openMysteryBox(save) {
  const roll = Math.random();
  if (roll < 0.35) {
    const coins = 200 + Math.floor(Math.random() * 5) * 100;
    save.coins += coins;
    return { title: `${coins} Coins`, kind: 'coins', amount: coins };
  }
  if (roll < 0.6) {
    const qty = 2 + Math.floor(Math.random() * 2);
    save.hoverboards += qty;
    return { title: `${qty} Hoverboards`, kind: 'hoverboard', amount: qty };
  }
  if (roll < 0.78) {
    save.scoreBoosters += 1;
    return { title: '1 Score Booster', kind: 'booster', amount: 1 };
  }
  if (roll < 0.91) {
    save.headstarts += 1;
    return { title: '1 Headstart', kind: 'headstart', amount: 1 };
  }
  const keys = Math.random() < 0.35 ? 2 : 1;
  save.keys += keys;
  return { title: `${keys} ${keys === 1 ? 'Key' : 'Keys'}`, kind: 'key', amount: keys };
}
