// Screenshot scenes behind ?shot=start|play|wave|end. Each one plays the
// real rules forward from a fresh seeded world, steered by an autopilot, so
// every frame is what a short game really looks like and the same seed
// always gives the same frame.
import { FIELD } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const WAVE_SECONDS = 95;
const END_LIMIT_SECONDS = 600;

/** Steer the skiff: chase the nearest orb, keep clear of enemies, fire at the nearest foe. */
function autopilot(state, skill) {
  const p = state.player;
  if (!p) return { move: { x: 0, y: 0 }, aimX: FIELD.width / 2, aimY: 0, firing: false, dash: false };
  let move = { x: 0, y: 0 };
  let aimX = p.x;
  let aimY = p.y - 200;
  let firing = false;

  // Nearest live enemy: aim and fire.
  let foe = null;
  let foeD = Infinity;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < foeD) { foeD = d; foe = e; }
  }
  if (foe) {
    const lead = Math.min(0.35, foeD / 760);
    aimX = foe.x + (foe.vx || 0) * lead;
    aimY = foe.y + (foe.vy || 0) * lead;
    firing = foeD < 620;
  }

  // Nearest orb: drift toward it when no enemy is breathing down our neck.
  let orb = null;
  let orbD = Infinity;
  for (const o of state.orbs) {
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < orbD) { orbD = d; orb = o; }
  }
  let tx = p.x;
  let ty = p.y;
  if (orb && (!foe || foeD > 170)) { tx = orb.x; ty = orb.y; }
  else if (foe && foeD < 170) {
    // Flee: away from the foe, toward the centre.
    tx = p.x + (p.x - foe.x);
    ty = p.y + (p.y - foe.y);
  } else if (orb) { tx = orb.x; ty = orb.y; }

  // Keep inside a margin of the field.
  tx = Math.max(70, Math.min(FIELD.width - 70, tx));
  ty = Math.max(90, Math.min(FIELD.height - 70, ty));
  const dx = tx - p.x;
  const dy = ty - p.y;
  const len = Math.hypot(dx, dy);
  if (len > 12) { move = { x: dx / len, y: dy / len }; }

  // Dash away when a foe is very close and the dash is ready.
  const dash = skill && foe && foeD < 110 && p.dashCooldown <= 0;
  return { move, aimX, aimY, firing, dash: !!dash };
}

function run(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = pilot ? pilot(world.state) : { move: { x: 0, y: 0 }, aimX: 640, aimY: 200, firing: false, dash: false };
    const over = world.step(STEP, input);
    if (over) break;
    if (world.state.mode !== 'play') break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: a live field drifting behind the title. play: ~26 s of good play.
 * wave: good play into wave 3. end: good play, then the pilot goes idle and
 * the drift takes the ship — game over with a real final score.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    run(world, START_SECONDS, (s) => autopilot(s, true));
    world.state.mode = 'title';
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    run(world, PLAY_SECONDS, (s) => autopilot(s, true));
    return { screen: world.state.mode === 'over' ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'wave') {
    // Play well until wave 3 has enemies on screen, then keep fighting for
    // a few more seconds so the wave banner has faded and the fight is
    // spread across the field when the frame is taken.
    const steps = Math.floor(WAVE_SECONDS / STEP);
    let settled = 0;
    for (let i = 0; i < steps; i += 1) {
      world.step(STEP, autopilot(world.state, true));
      if (world.state.mode !== 'play') break;
      if (world.state.wave >= 3 && world.state.enemies.length >= 3) {
        settled += 1;
        if (settled >= Math.floor(4 / STEP)) break;
      }
    }
    return { screen: world.state.mode === 'over' ? SCREEN_OVER : SCREEN_PLAY };
  }
  // end: earn a score first, then stop flying.
  run(world, 40, (s) => autopilot(s, true));
  if (world.state.mode === 'play') {
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      const over = world.step(STEP, { move: { x: 0, y: 0 }, aimX: 640, aimY: 200, firing: false, dash: false });
      if (over || world.state.mode !== 'play') break;
    }
  }
  return { screen: SCREEN_OVER };
}
