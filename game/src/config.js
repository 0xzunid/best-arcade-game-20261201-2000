// LUMEN DRIFT — configuration. One place for every tuning number so the
// world, the renderer and the screenshot autopilot agree on the field.
export const FIELD = { width: 1280, height: 720 };

export const PLAYER = {
  radius: 14,
  accel: 1500,
  maxSpeed: 430,
  drag: 2.4,
  fireCooldown: 0.15,
  rapidCooldown: 0.07,
  boltSpeed: 760,
  boltLife: 0.85,
  boltRadius: 5,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 1.6,
  invulnAfterHit: 2.2,
  startLives: 3,
};

export const ORB = {
  value: 10,
  radius: 9,
  collectRadius: 30,
  magnetRadius: 110,
  comboWindow: 3.0,
  lifetime: 14,
};

export const ENEMY = {
  shard: { hp: [1, 2, 3], radius: [13, 22, 34], score: [100, 50, 25], speed: [70, 55, 40] },
  seeker: { hp: 2, radius: 15, score: 75, speed: 165, turn: 3.2 },
  spitter: { hp: 4, radius: 20, score: 150, speed: 90, fireEvery: 2.6, plasmaSpeed: 190 },
};

export const WAVE = {
  baseCount: 5,
  perWave: 3,
  spawnEvery: 1.15,
  clearBonus: 250,
  breather: 2.5,
};

export const POWERUP = {
  dropChance: 0.06,
  kinds: ['shield', 'magnet', 'overcharge'],
  duration: { shield: 25, magnet: 12, overcharge: 10 },
};

export const COLORS = {
  bg0: '#05060f',
  bg1: '#0b1030',
  nebulaA: '#1b2a6b',
  nebulaB: '#4b1e63',
  nebulaC: '#0e4a4a',
  player: '#7df9ff',
  playerCore: '#e8feff',
  bolt: '#ffe45e',
  orb: '#8dff6e',
  orbCore: '#eaffd8',
  shard: '#b8a88f',
  shardDark: '#6e5f4b',
  seeker: '#ff5e7a',
  spitter: '#c07dff',
  plasma: '#ff9df5',
  shield: '#6ec6ff',
  text: '#e8f4ff',
  dim: '#8fa8c8',
  gold: '#ffd75e',
  danger: '#ff5e5e',
};
