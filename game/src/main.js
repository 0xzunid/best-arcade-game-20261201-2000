// LUMEN DRIFT — boot, game loop, keyboard/mouse wiring, ?shot= scenes and
// the ?test=1 hook the scripted playtest drives. Plain ES modules, no
// library, no network request.
import { FIELD } from './config.js';
import { createWorld, MODE_TITLE, MODE_PLAY, MODE_OVER, EVENT_OVER } from './world.js';
import { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { unlockAudio, toggleMute, sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');
const testMode = params.has('test');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const world = createWorld(seed);
const state = world.state;
try {
  state.best = Number(localStorage.getItem('lumen-drift-best') || '0') || 0;
} catch { state.best = 0; }

const input = createInput(canvas);
let screen = SCREEN_TITLE;
let paused = false;
let last = performance.now();

// A ?shot= scene is staged once, synchronously, then drawn; __shotReady
// tells the screenshot script the frame is final.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  if (screen === SCREEN_OVER) state.mode = MODE_OVER;
  if (screen === SCREEN_TITLE) state.mode = MODE_TITLE;
  draw(ctx, state, screen);
  window.__shotReady = true;
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  unlockAudio();
  world.startGame();
  screen = SCREEN_PLAY;
  paused = false;
  setStatus(`Wave 1. Score 0, 3 lives.`);
}

function endToTitle() {
  world.reset();
  state.mode = MODE_TITLE;
  screen = SCREEN_TITLE;
}

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) {
    // Edge-triggered keys, consumed once per frame.
    if (input.keys.has('Enter')) {
      if (state.mode === MODE_TITLE) startGame();
      input.keys.delete('Enter');
    }
    if (input.keys.has('KeyR')) {
      if (state.mode === MODE_OVER) startGame();
      input.keys.delete('KeyR');
    }
    if (input.keys.has('KeyP') && state.mode === MODE_PLAY) {
      paused = !paused;
      input.keys.delete('KeyP');
    }
    if (input.keys.has('KeyM')) {
      toggleMute();
      input.keys.delete('KeyM');
    }
    if (input.keys.has('KeyH') && state.mode === MODE_PLAY) {
      paused = true;
      input.keys.delete('KeyH');
    }
    if (!paused && state.mode === MODE_PLAY) {
      const mv = input.moveVector();
      const over = world.step(dt, {
        move: mv,
        aimX: input.mouseX,
        aimY: input.mouseY,
        firing: input.firing,
        dash: input.dashQueued,
      });
      input.dashQueued = false;
      if (over === EVENT_OVER) {
        screen = SCREEN_OVER;
        try {
          if (state.score > Number(localStorage.getItem('lumen-drift-best') || '0')) {
            localStorage.setItem('lumen-drift-best', String(state.score));
          }
          state.best = Number(localStorage.getItem('lumen-drift-best') || '0') || 0;
        } catch { /* best score is decoration */ }
        setStatus(`Run over. Final score ${state.score}. Press R to fly again.`);
      }
    } else {
      input.dashQueued = false;
    }
    if (state.mode === MODE_TITLE && input.firing) {
      input.firing = false;
      startGame();
    }
    if (paused && state.mode === MODE_PLAY) {
      // Frozen frame + pause veil.
      draw(ctx, state, screen);
      ctx.fillStyle = 'rgba(4,6,16,0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8f4ff';
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
      ctx.fillStyle = '#8fa8c8';
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillText('P to resume · R to restart · M to mute', FIELD.width / 2, FIELD.height / 2 + 28);
    } else {
      draw(ctx, state, screen);
    }
  }
  requestAnimationFrame(tick);
}

if (!shotName) requestAnimationFrame(tick);

// Test hook: the playtest drives the real update path through this.
window.__lumen = {
  state,
  tick(dt) {
    if (state.mode === MODE_PLAY) {
      const mv = { x: 0, y: 0 };
      world.step(dt, { move: mv, aimX: 640, aimY: 200, firing: false, dash: false });
    }
  },
  step(dt, input) { return world.step(dt, input); },
  start: startGame,
  reset() { world.reset(); },
  setModeTitle() { endToTitle(); },
};
