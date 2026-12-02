// LUMEN DRIFT — canvas renderer. All art is drawn primitives (glow via
// shadowBlur, gradients, polygons): no image assets, no network.
import { FIELD, PLAYER, ORB, COLORS } from './config.js';
import { MODE_TITLE, MODE_PLAY, MODE_OVER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, COLORS.bg1);
  g.addColorStop(1, COLORS.bg0);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Nebula blobs.
  const blobs = [
    { x: 240, y: 150, r: 260, c: COLORS.nebulaA },
    { x: 1080, y: 560, r: 300, c: COLORS.nebulaB },
    { x: 1000, y: 110, r: 200, c: COLORS.nebulaC },
    { x: 180, y: 620, r: 220, c: COLORS.nebulaC },
  ];
  for (const b of blobs) {
    const rg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    rg.addColorStop(0, b.c + '55');
    rg.addColorStop(1, b.c + '00');
    ctx.fillStyle = rg;
    ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }

  // Parallax stars.
  for (const s of state.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(s.tw));
    ctx.globalAlpha = tw * (0.35 + s.depth * 0.65);
    ctx.fillStyle = '#dfeaff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, x, y, angle, color, core, scale, thrust, invuln, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  if (invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  if (thrust) {
    const len = 16 + Math.random() * 10;
    const fg = ctx.createLinearGradient(-14, 0, -14 - len, 0);
    fg.addColorStop(0, '#ffb35e');
    fg.addColorStop(1, '#ff5e3a00');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-13, -5);
    ctx.lineTo(-14 - len, 0);
    ctx.lineTo(-13, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.rot);
  ctx.shadowColor = '#d8c8a8';
  ctx.shadowBlur = e.flash > 0 ? 22 : 6;
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : COLORS.shard;
  ctx.strokeStyle = COLORS.shardDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  e.verts.forEach((v, i) => {
    const x = Math.cos(v.a) * v.r;
    const y = Math.sin(v.a) * v.r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(-e.radius * 0.25, -e.radius * 0.2, e.radius * 0.28, 0, Math.PI * 2);
  ctx.arc(e.radius * 0.3, e.radius * 0.3, e.radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSeeker(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.shadowColor = COLORS.seeker;
  ctx.shadowBlur = e.flash > 0 ? 24 : 10;
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : COLORS.seeker;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-11, -12);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2b0a12';
  ctx.beginPath();
  ctx.arc(3, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8ba0';
  ctx.beginPath();
  ctx.arc(3, 0, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpitter(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.rot);
  ctx.shadowColor = COLORS.spitter;
  ctx.shadowBlur = e.flash > 0 ? 24 : 10;
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : COLORS.spitter;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * e.radius;
    const y = Math.sin(a) * e.radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2a0a3d';
  ctx.beginPath();
  ctx.arc(0, 0, e.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  const pulse = 0.5 + 0.5 * Math.sin(e.fireTimer * 6);
  ctx.fillStyle = `rgba(255,157,245,${0.4 + pulse * 0.6})`;
  ctx.beginPath();
  ctx.arc(0, 0, e.radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOrb(ctx, o) {
  const r = o.radius * (1 + 0.08 * Math.sin(o.pulse));
  ctx.save();
  ctx.shadowColor = COLORS.orb;
  ctx.shadowBlur = 14;
  const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, r);
  g.addColorStop(0, COLORS.orbCore);
  g.addColorStop(0.55, COLORS.orb);
  g.addColorStop(1, COLORS.orb + '00');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, pu) {
  const bob = Math.sin(pu.pulse) * 3;
  ctx.save();
  ctx.translate(pu.x, pu.y + bob);
  ctx.shadowBlur = 14;
  const color = pu.kind === 'shield' ? COLORS.shield : pu.kind === 'magnet' ? '#ff9df5' : COLORS.gold;
  ctx.shadowColor = color;
  ctx.strokeStyle = color;
  ctx.fillStyle = 'rgba(5,8,20,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, pu.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pu.kind === 'shield' ? 'S' : pu.kind === 'magnet' ? 'M' : 'X', 0, 1);
  ctx.restore();
}

function drawHud(ctx, state) {
  const p = state.player;
  // Top bar: nearly opaque so drifting shards and orbs never show through
  // behind the score.
  ctx.fillStyle = 'rgba(4,6,16,0.88)';
  ctx.fillRect(0, 0, FIELD.width, 64);

  // Wave, top-left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('WAVE', 24, 22);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(String(state.wave), 24, 46);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 12px system-ui, sans-serif';
  const remaining = state.enemies.length + state.spawnQueue.length;
  ctx.fillText(remaining > 0 ? `${remaining} HOSTILE${remaining === 1 ? '' : 'S'}` : 'CLEAR!', 72, 46);

  // Score, top-center.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD.width / 2, 20);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 46);
  if (state.combo >= 5) {
    ctx.fillStyle = COLORS.orb;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`COMBO x${1 + Math.min(4, Math.floor(state.combo / 5))}  ·  ${state.combo} ORBS`, FIELD.width / 2, 62);
  }

  // Lives, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('LIVES', FIELD.width - 24, 20);
  for (let i = 0; i < PLAYER.startLives; i += 1) {
    const x = FIELD.width - 34 - i * 30;
    const y = 44;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = i < state.lives ? 1 : 0.18;
    ctx.fillStyle = COLORS.player;
    ctx.shadowColor = COLORS.player;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Power-up timers + dash, bottom-left.
  let bx = 24;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (p) {
    if (p.shield > 0) {
      ctx.fillStyle = COLORS.shield;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`SHIELD ${Math.ceil(p.shield)}s`, bx, FIELD.height - 24);
      bx += 110;
    }
    if (p.magnet > 0) {
      ctx.fillStyle = '#ff9df5';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`MAGNET ${Math.ceil(p.magnet)}s`, bx, FIELD.height - 24);
      bx += 110;
    }
    if (p.overcharge > 0) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`OVERCHARGE ${Math.ceil(p.overcharge)}s`, bx, FIELD.height - 24);
      bx += 140;
    }
    // Dash cooldown pip.
    const ready = p.dashCooldown <= 0;
    ctx.fillStyle = ready ? COLORS.player : COLORS.dim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(ready ? 'DASH READY [SPACE]' : 'DASH…', bx, FIELD.height - 24);
  }

  // Controls hint, bottom-right (fades after the first seconds of play).
  if (state.time < 9 && state.mode === MODE_PLAY) {
    ctx.globalAlpha = Math.max(0, 1 - (state.time - 6) / 3);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.dim;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('WASD move · MOUSE aim · CLICK fire · SPACE dash · P pause · M mute', FIELD.width - 24, FIELD.height - 24);
    ctx.globalAlpha = 1;
  }

  // Wave banner.
  if (state.waveBanner > 0) {
    ctx.globalAlpha = Math.min(1, state.waveBanner);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.shadowColor = COLORS.player;
    ctx.shadowBlur = 24;
    ctx.fillText(state.waveBannerText, FIELD.width / 2, FIELD.height / 2 - 40);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  // Toast message.
  if (state.messageTimer > 0) {
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.shield;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(state.message, FIELD.width / 2, FIELD.height / 2 + 60);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4,6,16,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.player;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 32;
  ctx.fillText('LUMEN DRIFT', FIELD.width / 2, 218);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.gold;
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('a salvage run in the drift', FIELD.width / 2, 262);
  ctx.fillStyle = COLORS.text;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Blast the shards. Dodge the hunters. Sweep up every lumen orb.', FIELD.width / 2, 330);
  ctx.fillText('Chain orbs into a combo — the longer the chain, the richer each orb.', FIELD.width / 2, 358);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      CLICK / HOLD — fire      SPACE — dash', FIELD.width / 2, 420);
  ctx.fillText('P — pause      M — mute      3 lives · waves get faster · shields, magnets and overcharge drop from kills', FIELD.width / 2, 446);
  if (state.best > 0) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`BEST RUN  ${String(state.best).padStart(6, '0')}`, FIELD.width / 2, 500);
  }
  const blink = 0.75 + 0.25 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', FIELD.width / 2, 570);
  ctx.globalAlpha = 1;
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(4,6,16,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 28;
  ctx.fillText('RUN OVER', FIELD.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 248);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 318);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = COLORS.orb;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST ★', FIELD.width / 2, 356);
  }
  const acc = state.shotsFired > 0 ? Math.round((100 * state.shotsHit) / state.shotsFired) : 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '17px system-ui, sans-serif';
  const stats = `WAVE ${state.wave}  ·  ${state.kills} KILLS  ·  ${state.orbsCollected} ORBS  ·  BEST COMBO ${state.comboBest}  ·  ACCURACY ${acc}%`;
  ctx.fillText(stats, FIELD.width / 2, 408);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('The drift keeps what it takes. Fly again?', FIELD.width / 2, 448);
  const blink = 0.75 + 0.25 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, 520);
  ctx.globalAlpha = 1;
}

export function draw(ctx, state, screen) {
  ctx.save();
  if (state.shake > 0) {
    const m = state.shake * 14;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawBackground(ctx, state);

  // Orbs under everything else.
  for (const o of state.orbs) drawOrb(ctx, o);
  for (const pu of state.powerups) drawPowerup(ctx, pu);

  for (const e of state.enemies) {
    if (e.kind === 'shard') drawShard(ctx, e);
    else if (e.kind === 'seeker') drawSeeker(ctx, e);
    else drawSpitter(ctx, e);
  }

  // Plasma.
  for (const pl of state.plasmas) {
    ctx.save();
    ctx.shadowColor = COLORS.plasma;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.plasma;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, pl.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, pl.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Bolts.
  for (const b of state.bolts) {
    ctx.save();
    ctx.shadowColor = COLORS.bolt;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = COLORS.bolt;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.016, b.y - b.vy * 0.016);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  // Particles.
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // Player.
  const p = state.player;
  if (p && screen !== SCREEN_OVER) {
    if (p.shield > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(110,198,255,0.75)';
      ctx.lineWidth = 2;
      ctx.shadowColor = COLORS.shield;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 10 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawShip(ctx, p.x, p.y, p.angle, COLORS.player, COLORS.playerCore, 1, p.thrust > 0, p.invuln, state.time);
  }

  // Popups.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pp of state.popups) {
    ctx.globalAlpha = Math.max(0, pp.life);
    ctx.fillStyle = pp.color;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;

  if (screen === SCREEN_PLAY || state.mode === MODE_PLAY) drawHud(ctx, state);
  if (screen === SCREEN_TITLE || state.mode === MODE_TITLE) drawTitle(ctx, state);
  if (screen === SCREEN_OVER || state.mode === MODE_OVER) {
    drawHud(ctx, state);
    drawGameOver(ctx, state);
  }

  // Hit flash.
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,80,80,${state.flash * 0.55})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
}
