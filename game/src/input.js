// Keyboard + mouse input. Keys are tracked by code so WASD and arrows both
// work; the mouse position is kept in field coordinates for aiming.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    mouseX: 0,
    mouseY: 0,
    firing: false,
    // Edge-triggered actions, consumed by the world each step.
    dashQueued: false,
    anyKey() { return keys.size > 0; },
  };

  function toField(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / Math.max(1, rect.width);
    const scaleY = 720 / Math.max(1, rect.height);
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'Space' && !e.repeat) input.dashQueued = true;
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const p = toField(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toField(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (e.button === 0) input.firing = true;
    if (e.button === 2) input.dashQueued = true;
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) input.firing = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Movement vector from the held keys: -1..1 on each axis.
  input.moveVector = () => {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  };

  return input;
}
