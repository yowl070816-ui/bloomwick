// Bloomwick tuning and palettes. The playfield the camera shows is a fixed 1280x720
// logical frame; the world around it is larger. No rule below depends on the window size.

export const FIELD = { width: 1280, height: 720 };

export const WORLD = { width: 2200, height: 1600 };

export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  height: 58,
  speed: 195,
  sprint: 300,
  gatherRange: 56,
  buildRange: 110,
  lanternRadius: 130,
  invulnerable: 0.7,
};

export const VITALS = {
  max: 100,
  hungerDrain: 2.35,
  hungerDrainNight: 3.4,
  hungerDrainSprint: 1.8,
  starveDamage: 8,
  nectarHunger: 30,
  nectarHealth: 8,
  mothDamage: 16,
  mothCooldown: 0.85,
  hearthHeal: 6,
};

export const CYCLE = {
  dayLength: 96,
  // Phase boundaries as a fraction of one day.
  dawn: 0.00,
  morning: 0.10,
  day: 0.18,
  dusk: 0.48,
  night: 0.60,
  lateNight: 0.88,
};

export const RECIPE = { nectar: 4, pollen: 3, silk: 2 };

export const INVENTORY_SLOTS = [
  { id: 'nectar', name: 'NECTAR', hint: 'Eat (Q)' },
  { id: 'pollen', name: 'POLLEN', hint: 'Build' },
  { id: 'silk', name: 'SILK', hint: 'Build' },
];

export const MOTH = {
  radius: 22,
  speedDay: 42,
  speedNight: 88,
  charge: 130,
  roam: 220,
  nightSpawn: 4,
  dayLinger: 1,
};

export const HEARTH = {
  radius: 28,
  light: 260,
  mothBurn: 18,
};

export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_TITLE = 'Georgia, "Palatino Linotype", Palatino, "Times New Roman", serif';

// Four keyed palettes; the renderer blends between neighbours as the day turns.
export const PALETTES = {
  day: {
    skyTop: '#7EC8E8',
    skyMid: '#FFE2A8',
    skyHorizon: '#FFB07A',
    groundA: '#3B6E58',
    groundB: '#2A5546',
    groundPink: '#C9847A',
    groundGold: '#C9A25A',
    brook: '#4EB7C2',
    brookDeep: '#2A7C8A',
    ambient: '#FFF4DC',
    shade: 'rgba(16, 30, 40, 0.08)',
    sun: '#FFE9A0',
    sunHalo: 'rgba(255, 200, 110, 0.55)',
    cloud: 'rgba(255, 252, 246, 0.55)',
    stem: '#1F5A3C',
    leaf: '#2F8A55',
    text: '#141018',
    panel: 'rgba(18, 12, 20, 0.72)',
    panelEdge: 'rgba(255, 236, 200, 0.45)',
  },
  dusk: {
    skyTop: '#4A2B6A',
    skyMid: '#E05A7A',
    skyHorizon: '#FFB070',
    groundA: '#2C4A48',
    groundB: '#1C3336',
    groundPink: '#A45A62',
    groundGold: '#A87840',
    brook: '#3A7A9A',
    brookDeep: '#1D4C64',
    ambient: '#FFD0B8',
    shade: 'rgba(20, 8, 30, 0.28)',
    sun: '#FF8A5A',
    sunHalo: 'rgba(255, 90, 80, 0.45)',
    cloud: 'rgba(255, 180, 160, 0.28)',
    stem: '#163E32',
    leaf: '#226B48',
    text: '#FFF6EA',
    panel: 'rgba(16, 8, 18, 0.78)',
    panelEdge: 'rgba(255, 180, 140, 0.4)',
  },
  night: {
    skyTop: '#070716',
    skyMid: '#14133A',
    skyHorizon: '#2A1654',
    groundA: '#102028',
    groundB: '#0A161C',
    groundPink: '#3A2434',
    groundGold: '#2A2818',
    brook: '#1A3A4E',
    brookDeep: '#0C2230',
    ambient: '#C8D8FF',
    shade: 'rgba(2, 2, 10, 0.55)',
    sun: '#F4E8C0',
    sunHalo: 'rgba(200, 210, 255, 0.28)',
    cloud: 'rgba(80, 90, 140, 0.18)',
    stem: '#0C2A22',
    leaf: '#164834',
    text: '#F4F0E6',
    panel: 'rgba(6, 6, 16, 0.82)',
    panelEdge: 'rgba(180, 140, 255, 0.35)',
  },
  dawn: {
    skyTop: '#3A4A8A',
    skyMid: '#F0A070',
    skyHorizon: '#FFD0A0',
    groundA: '#335A50',
    groundB: '#22443C',
    groundPink: '#B87070',
    groundGold: '#C09050',
    brook: '#3A90A8',
    brookDeep: '#1C5870',
    ambient: '#FFE8D0',
    shade: 'rgba(20, 16, 30, 0.2)',
    sun: '#FFD090',
    sunHalo: 'rgba(255, 160, 90, 0.5)',
    cloud: 'rgba(255, 220, 200, 0.35)',
    stem: '#1A4A36',
    leaf: '#287848',
    text: '#18141A',
    panel: 'rgba(16, 10, 16, 0.75)',
    panelEdge: 'rgba(255, 210, 160, 0.42)',
  },
};

export const COLORS = {
  health: '#FF4D6D',
  healthBg: '#3A1520',
  hunger: '#FFB020',
  hungerBg: '#3A2A10',
  nectar: '#FFB43C',
  pollen: '#F4E16A',
  silk: '#FF6AA8',
  moth: '#140814',
  mothVein: '#FF2E8A',
  mothGlow: '#7AFFE8',
  hearthFlame: '#FFF4C2',
  hearthCore: '#FF9A3C',
  playerCloak: '#145C58',
  playerCloakDark: '#0B3534',
  playerHood: '#E8735A',
  playerLantern: '#FFE8A0',
  cupbloom: '#E83A7A',
  cupbloomInner: '#FFD0DE',
  diskgold: '#F4C14E',
  diskgoldInner: '#FFF0B0',
  tealbell: '#1FB8A8',
  tealbellInner: '#B8FFF2',
  threat: '#FF3A8A',
  critical: '#FF2040',
  ok: '#7CFFB2',
};

export const BEST_KEY = 'bloomwick.bestDays';
