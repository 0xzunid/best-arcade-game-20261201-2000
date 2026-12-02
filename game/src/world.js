// LUMEN DRIFT — the world: one salvage skiff, drifting shards, hunter
// drones, spitter turrets, lumen orbs, and the wave machine. Pure rules, no
// drawing, no DOM: the renderer reads `state`, the autopilot drives `step`.
import { FIELD, PLAYER, ORB, ENEMY, WAVE, POWERUP } from './config.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export const EVENT_OVER = 1;
export const EVENT_WAVE_CLEAR = 2;

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_OVER = 'over';

let nextId = 1;

function edgeSpawn(rng) {
  const side = rng.int(0, 3);
  const m = 40;
  if (side === 0) return { x: rng.range(0, FIELD.width), y: -m };
  if (side === 1) return { x: FIELD.width + m, y: rng.range(0, FIELD.height) };
  if (side === 2) return { x: rng.range(0, FIELD.width), y: FIELD.height + m };
  return { x: -m, y: rng.range(0, FIELD.height) };
}

function shardVerts(rng, radius) {
  const n = rng.int(7, 10);
  const verts = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    verts.push({ a, r: radius * rng.range(0.72, 1.12) });
  }
  return verts;
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    mode: MODE_TITLE,
    time: 0,
    score: 0,
    best: 0,
    wave: 1,
    lives: PLAYER.startLives,
    combo: 0,
    comboTimer: 0,
    comboBest: 0,
    orbsCollected: 0,
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    waveBanner: 0,
    waveBannerText: '',
    shake: 0,
    flash: 0,
    message: '',
    messageTimer: 0,
    player: null,
    enemies: [],
    bolts: [],
    plasmas: [],
    orbs: [],
    powerups: [],
    particles: [],
    popups: [],
    stars: [],
    spawnQueue: [],
    spawnTimer: 0,
    breather: 0,
    stats: { wavesCleared: 0, orbs: 0, kills: 0, bestCombo: 0 },
  };

  // Parallax starfield, three depths.
  for (let i = 0; i < 130; i += 1) {
    state.stars.push({
      x: rng.range(0, FIELD.width),
      y: rng.range(0, FIELD.height),
      depth: rng.pick([0.25, 0.5, 1]),
      size: rng.range(0.6, 2.2),
      tw: rng.range(0, Math.PI * 2),
    });
  }

  function resetPlayer() {
    state.player = {
      x: FIELD.width / 2,
      y: FIELD.height / 2 + 120,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: PLAYER.radius,
      fireTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashX: 0,
      dashY: 0,
      invuln: 0,
      shield: 0,
      magnet: 0,
      overcharge: 0,
      thrust: 0,
    };
  }

  function planWave(n) {
    const queue = [];
    const count = WAVE.baseCount + WAVE.perWave * n;
    for (let i = 0; i < count; i += 1) {
      const roll = rng.next();
      if (n >= 3 && roll < 0.16) queue.push('spitter');
      else if (n >= 2 && roll < 0.42) queue.push('seeker');
      else queue.push('shard');
    }
    return queue;
  }

  function startWave(n) {
    state.wave = n;
    state.spawnQueue = planWave(n);
    state.spawnTimer = 0.4;
    state.waveBanner = 2.2;
    state.waveBannerText = `WAVE ${n}`;
    sfx.wave();
  }

  function spawnEnemy(kind) {
    const p = edgeSpawn(rng);
    const cx = FIELD.width / 2;
    const cy = FIELD.height / 2;
    const a = Math.atan2(cy - p.y, cx - p.x) + rng.range(-0.5, 0.5);
    if (kind === 'shard') {
      const size = rng.pick([0, 0, 1, 1, 2]);
      const speed = ENEMY.shard.speed[size] * rng.range(0.8, 1.25);
      state.enemies.push({
        id: nextId += 1, kind, size,
        x: p.x, y: p.y,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        hp: ENEMY.shard.hp[size], radius: ENEMY.shard.radius[size],
        score: ENEMY.shard.score[size],
        rot: rng.angle(), rotSpeed: rng.range(-1.6, 1.6),
        verts: shardVerts(rng, ENEMY.shard.radius[size]),
        flash: 0,
      });
    } else if (kind === 'seeker') {
      state.enemies.push({
        id: nextId += 1, kind,
        x: p.x, y: p.y, vx: 0, vy: 0,
        hp: ENEMY.seeker.hp, radius: ENEMY.seeker.radius,
        score: ENEMY.seeker.score, angle: a,
        rot: 0, rotSpeed: 0, verts: null, flash: 0,
        fireTimer: 0,
      });
    } else {
      state.enemies.push({
        id: nextId += 1, kind,
        x: p.x, y: p.y, vx: Math.cos(a) * ENEMY.spitter.speed, vy: Math.sin(a) * ENEMY.spitter.speed,
        hp: ENEMY.spitter.hp, radius: ENEMY.spitter.radius,
        score: ENEMY.spitter.score,
        rot: rng.angle(), rotSpeed: rng.range(-0.6, 0.6), verts: null, flash: 0,
        fireTimer: rng.range(1.2, 2.2),
      });
    }
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = rng.angle();
      const s = rng.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: rng.range(0.3, 0.8), maxLife: 0.8,
        size: rng.range(1.5, 4), color,
      });
    }
  }

  function popup(x, y, text, color) {
    state.popups.push({ x, y, text, color: color || '#e8f4ff', life: 1.1 });
  }

  function addScore(n, x, y) {
    state.score += n;
    if (x !== undefined) popup(x, y, `+${n}`, '#ffd75e');
  }

  function dropOrbs(x, y, n) {
    for (let i = 0; i < n; i += 1) {
      const a = rng.angle();
      state.orbs.push({
        x, y,
        vx: Math.cos(a) * rng.range(20, 90), vy: Math.sin(a) * rng.range(20, 90),
        radius: ORB.radius, life: ORB.lifetime,
        pulse: rng.range(0, Math.PI * 2),
      });
    }
  }

  function maybeDropPowerup(x, y) {
    if (rng.next() > POWERUP.dropChance) return;
    state.powerups.push({
      x, y, vx: 0, vy: 24,
      kind: rng.pick(POWERUP.kinds),
      radius: 13, life: 12, pulse: 0,
    });
  }

  function killEnemy(e, awardScore) {
    state.kills += 1;
    state.stats.kills += 1;
    if (awardScore) addScore(e.score, e.x, e.y);
    burst(e.x, e.y, e.kind === 'shard' ? '#d8c8a8' : e.kind === 'seeker' ? '#ff5e7a' : '#c07dff', e.kind === 'shard' ? 14 : 20, 260);
    dropOrbs(e.x, e.y, e.kind === 'shard' ? (e.size === 2 ? 3 : e.size === 1 ? 2 : 1) : 2);
    maybeDropPowerup(e.x, e.y);
    sfx.explode();
    if (e.kind === 'shard' && e.size > 0) {
      for (let i = 0; i < 2; i += 1) {
        const a = rng.angle();
        const ns = e.size - 1;
        state.enemies.push({
          id: nextId += 1, kind: 'shard', size: ns,
          x: e.x + Math.cos(a) * 10, y: e.y + Math.sin(a) * 10,
          vx: Math.cos(a) * rng.range(60, 130), vy: Math.sin(a) * rng.range(60, 130),
          hp: ENEMY.shard.hp[ns], radius: ENEMY.shard.radius[ns],
          score: ENEMY.shard.score[ns],
          rot: rng.angle(), rotSpeed: rng.range(-2.4, 2.4),
          verts: shardVerts(rng, ENEMY.shard.radius[ns]),
          flash: 0,
        });
      }
    }
  }

  function hurtPlayer() {
    const p = state.player;
    if (p.invuln > 0 || p.dashTimer > 0) return;
    if (p.shield > 0) {
      p.shield = 0;
      p.invuln = 1.2;
      state.flash = 0.25;
      burst(p.x, p.y, '#6ec6ff', 22, 300);
      popup(p.x, p.y - 30, 'SHIELD DOWN', '#6ec6ff');
      sfx.hit();
      return;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    p.invuln = PLAYER.invulnAfterHit;
    state.shake = 0.5;
    state.flash = 0.4;
    burst(p.x, p.y, '#7df9ff', 30, 340);
    sfx.hurt();
    if (state.lives <= 0) {
      state.mode = MODE_OVER;
      state.best = Math.max(state.best, state.score);
      state.stats.bestCombo = state.comboBest;
      burst(p.x, p.y, '#7df9ff', 60, 420);
      sfx.gameover();
    }
  }

  function reset() {
    state.time = 0;
    state.mode = MODE_PLAY;
    state.score = 0;
    state.wave = 1;
    state.lives = PLAYER.startLives;
    state.combo = 0;
    state.comboTimer = 0;
    state.comboBest = 0;
    state.orbsCollected = 0;
    state.kills = 0;
    state.shotsFired = 0;
    state.shotsHit = 0;
    state.shake = 0;
    state.flash = 0;
    state.message = '';
    state.messageTimer = 0;
    state.enemies = [];
    state.bolts = [];
    state.plasmas = [];
    state.orbs = [];
    state.powerups = [];
    state.particles = [];
    state.popups = [];
    state.spawnQueue = [];
    state.spawnTimer = 0;
    state.breather = 0;
    state.stats = { wavesCleared: 0, orbs: 0, kills: 0, bestCombo: 0 };
    resetPlayer();
    startWave(1);
  }

  function startGame() {
    reset();
    state.mode = MODE_PLAY;
  }

  function step(dt, input) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.waveBanner > 0) state.waveBanner = Math.max(0, state.waveBanner - dt);
    if (state.messageTimer > 0) state.messageTimer = Math.max(0, state.messageTimer - dt);

    for (const s of state.stars) s.tw += dt * 2;
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const pp of state.popups) { pp.y -= 34 * dt; pp.life -= dt; }
    state.popups = state.popups.filter((pp) => pp.life > 0);

    if (state.mode !== MODE_PLAY) {
      // Title / game-over backdrop: the field keeps drifting.
      for (const e of state.enemies) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.rot += e.rotSpeed * dt;
      }
      return 0;
    }

    const p = state.player;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.shield > 0) p.shield -= dt;
    if (p.magnet > 0) p.magnet -= dt;
    if (p.overcharge > 0) p.overcharge -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.fireTimer > 0) p.fireTimer -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // --- movement ---
    const mv = input.move || { x: 0, y: 0 };
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.x += p.dashX * PLAYER.dashSpeed * dt;
      p.y += p.dashY * PLAYER.dashSpeed * dt;
      burst(p.x, p.y, '#7df9ff', 2, 60);
    } else {
      p.vx += mv.x * PLAYER.accel * dt;
      p.vy += mv.y * PLAYER.accel * dt;
      const damp = Math.exp(-PLAYER.drag * dt);
      p.vx *= damp;
      p.vy *= damp;
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > PLAYER.maxSpeed) {
        p.vx = (p.vx / speed) * PLAYER.maxSpeed;
        p.vy = (p.vy / speed) * PLAYER.maxSpeed;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.thrust = Math.hypot(mv.x, mv.y) > 0 ? 1 : 0;
    }
    p.x = Math.max(p.radius, Math.min(FIELD.width - p.radius, p.x));
    p.y = Math.max(p.radius, Math.min(FIELD.height - p.radius, p.y));

    // Aim at the mouse (or the autopilot's aim point).
    const aimX = input.aimX ?? p.x;
    const aimY = input.aimY ?? p.y - 100;
    p.angle = Math.atan2(aimY - p.y, aimX - p.x);

    // --- dash ---
    if (input.dash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      const dx = mv.x;
      const dy = mv.y;
      const len = Math.hypot(dx, dy);
      const nx = len > 0 ? dx / len : Math.cos(p.angle);
      const ny = len > 0 ? dy / len : Math.sin(p.angle);
      p.dashX = nx;
      p.dashY = ny;
      p.dashTimer = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      sfx.dash();
    }

    // --- fire ---
    if (input.firing && p.fireTimer <= 0) {
      const cd = p.overcharge > 0 ? PLAYER.rapidCooldown : PLAYER.fireCooldown;
      p.fireTimer = cd;
      const spread = p.overcharge > 0 ? 0.09 : 0;
      for (const off of spread === 0 ? [0] : [-spread, 0, spread]) {
        const a = p.angle + off;
        state.bolts.push({
          x: p.x + Math.cos(a) * (p.radius + 8),
          y: p.y + Math.sin(a) * (p.radius + 8),
          vx: Math.cos(a) * PLAYER.boltSpeed + p.vx * 0.4,
          vy: Math.sin(a) * PLAYER.boltSpeed + p.vy * 0.4,
          life: PLAYER.boltLife,
          radius: PLAYER.boltRadius,
        });
      }
      state.shotsFired += 1;
      sfx.shoot();
    }

    // --- wave spawner ---
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEnemy(state.spawnQueue.shift());
        state.spawnTimer = WAVE.spawnEvery * rng.range(0.75, 1.25);
      }
    } else if (state.enemies.length === 0 && state.breather <= 0) {
      // Wave cleared.
      const bonus = WAVE.clearBonus * state.wave;
      addScore(bonus, FIELD.width / 2, FIELD.height / 2 - 60);
      state.stats.wavesCleared += 1;
      popup(FIELD.width / 2, FIELD.height / 2 - 90, `WAVE ${state.wave} CLEAR  +${bonus}`, '#ffd75e');
      state.breather = WAVE.breather;
      startWave(state.wave + 1);
    }
    if (state.breather > 0) state.breather -= dt;

    // --- enemies ---
    for (const e of state.enemies) {
      e.flash = Math.max(0, (e.flash || 0) - dt);
      if (e.kind === 'shard') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.rot += e.rotSpeed * dt;
        // Wrap around the field edges.
        if (e.x < -60) e.x = FIELD.width + 50;
        if (e.x > FIELD.width + 60) e.x = -50;
        if (e.y < -60) e.y = FIELD.height + 50;
        if (e.y > FIELD.height + 60) e.y = -50;
      } else if (e.kind === 'seeker') {
        const want = Math.atan2(p.y - e.y, p.x - e.x);
        let diff = want - e.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        e.angle += Math.max(-ENEMY.seeker.turn * dt, Math.min(ENEMY.seeker.turn * dt, diff));
        e.vx = Math.cos(e.angle) * ENEMY.seeker.speed;
        e.vy = Math.sin(e.angle) * ENEMY.seeker.speed;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      } else {
        // Spitter: drift in, then hold range and shoot plasma.
        const d = Math.hypot(p.x - e.x, p.y - e.y);
        if (d > 320) {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        } else {
          e.vx *= 0.98;
          e.vy *= 0.98;
        }
        e.rot += e.rotSpeed * dt;
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && d < 560) {
          e.fireTimer = ENEMY.spitter.fireEvery * rng.range(0.9, 1.2);
          const a = Math.atan2(p.y - e.y, p.x - e.x);
          state.plasmas.push({
            x: e.x, y: e.y,
            vx: Math.cos(a) * ENEMY.spitter.plasmaSpeed,
            vy: Math.sin(a) * ENEMY.spitter.plasmaSpeed,
            life: 4, radius: 8,
          });
          sfx.shoot();
        }
      }
    }

    // --- bolts ---
    for (const b of state.bolts) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
    }
    state.bolts = state.bolts.filter((b) => b.life > 0 && b.x > -20 && b.x < FIELD.width + 20 && b.y > -20 && b.y < FIELD.height + 20);

    // --- plasma ---
    for (const pl of state.plasmas) {
      pl.x += pl.vx * dt;
      pl.y += pl.vy * dt;
      pl.life -= dt;
    }
    state.plasmas = state.plasmas.filter((pl) => pl.life > 0 && pl.x > -20 && pl.x < FIELD.width + 20 && pl.y > -20 && pl.y < FIELD.height + 20);

    // --- orbs ---
    for (const o of state.orbs) {
      o.pulse += dt * 5;
      o.life -= dt;
      const dx = p.x - o.x;
      const dy = p.y - o.y;
      const d = Math.hypot(dx, dy);
      const pull = p.magnet > 0 ? ORB.magnetRadius : ORB.collectRadius * 2.2;
      if (d < pull && d > 1) {
        const pullSpeed = p.magnet > 0 ? 420 : 160;
        o.vx += (dx / d) * pullSpeed * dt * 3;
        o.vy += (dy / d) * pullSpeed * dt * 3;
      }
      o.vx *= 0.985;
      o.vy *= 0.985;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (d < p.radius + o.radius + 6) {
        o.life = 0;
        state.combo += 1;
        state.comboTimer = ORB.comboWindow;
        if (state.combo > state.comboBest) state.comboBest = state.combo;
        const mult = 1 + Math.min(4, Math.floor(state.combo / 5));
        const value = ORB.value * mult;
        state.score += value;
        state.orbsCollected += 1;
        state.stats.orbs += 1;
        popup(o.x, o.y - 12, `+${value}`, '#8dff6e');
        burst(o.x, o.y, '#8dff6e', 6, 140);
        sfx.pickup(state.combo);
      }
    }
    state.orbs = state.orbs.filter((o) => o.life > 0);

    // --- power-ups ---
    for (const pu of state.powerups) {
      pu.pulse += dt * 4;
      pu.life -= dt;
      pu.y += pu.vy * dt;
      const d = Math.hypot(p.x - pu.x, p.y - pu.y);
      if (d < p.radius + pu.radius + 6) {
        pu.life = 0;
        if (pu.kind === 'shield') { p.shield = POWERUP.duration.shield; state.message = 'SHIELD UP'; }
        if (pu.kind === 'magnet') { p.magnet = POWERUP.duration.magnet; state.message = 'ORB MAGNET'; }
        if (pu.kind === 'overcharge') { p.overcharge = POWERUP.duration.overcharge; state.message = 'OVERCHARGE'; }
        state.messageTimer = 1.6;
        popup(pu.x, pu.y - 16, state.message, '#6ec6ff');
        sfx.powerup();
      }
    }
    state.powerups = state.powerups.filter((pu) => pu.life > 0);

    // --- bolt vs enemy ---
    for (const b of state.bolts) {
      if (b.life <= 0) continue;
      for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - b.x, e.y - b.y);
        if (d < e.radius + b.radius) {
          b.life = 0;
          e.hp -= 1;
          e.flash = 0.12;
          state.shotsHit += 1;
          burst(b.x, b.y, '#ffe45e', 4, 160);
          if (e.hp <= 0) killEnemy(e, true);
          else sfx.hit();
          break;
        }
      }
    }
    state.enemies = state.enemies.filter((e) => e.hp > 0);

    // --- enemy / plasma vs player ---
    for (const e of state.enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < e.radius + p.radius - 2) {
        hurtPlayer();
        // Shove the enemy away so one hit cannot chain instantly.
        const a = Math.atan2(e.y - p.y, e.x - p.x);
        e.x = p.x + Math.cos(a) * (e.radius + p.radius + 4);
        e.y = p.y + Math.sin(a) * (e.radius + p.radius + 4);
        if (state.mode !== MODE_PLAY) break;
      }
    }
    if (state.mode === MODE_PLAY) {
      for (const pl of state.plasmas) {
        const d = Math.hypot(pl.x - p.x, pl.y - p.y);
        if (d < pl.radius + p.radius - 2) {
          pl.life = 0;
          hurtPlayer();
          if (state.mode !== MODE_PLAY) break;
        }
      }
    }

    return state.mode === MODE_OVER ? EVENT_OVER : 0;
  }

  return { state, reset, startGame, startWave, step };
}
