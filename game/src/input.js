// EMBERFIST — input.js: keyboard + mouse state, one job only.
// Tracks held keys, pressed-this-frame edges, and mouse clicks for menus.
// The game reads this; nothing here knows about fighters or rounds.

const held = new Set();
const pressed = new Set();
let mouseX = 0;
let mouseY = 0;
let mouseClicked = false;

export const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  jab: ['KeyF'],
  swing: ['KeyG'],
  slam: ['KeyH'],
  special: ['KeyJ'],
  dash: ['ShiftLeft'],
};

export const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  jab: ['Numpad1', 'Comma'],
  swing: ['Numpad2', 'Period'],
  slam: ['Numpad3', 'Slash'],
  special: ['Numpad0', 'KeyM'],
  dash: ['ShiftRight', 'Quote'],
};

export function bindInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    mouseClicked = true;
  });
}

// Read a named action for one player's key map.
export function actionHeld(map, action) {
  return map[action].some((code) => held.has(code));
}
export function actionPressed(map, action) {
  return map[action].some((code) => pressed.has(code));
}

export function anyKeyPressed() { return pressed.size > 0; }
export function keyPressed(code) { return pressed.has(code); }
export function mousePos() { return { x: mouseX, y: mouseY }; }
export function consumeClick() { const c = mouseClicked; mouseClicked = false; return c; }

// Call at the end of every frame: edges live for exactly one frame.
export function endFrame() { pressed.clear(); }

// Test / shot harness: pretend keys are held (used by the CPU driver too).
export function injectHold(code) { held.add(code); }
export function injectRelease(code) { held.delete(code); }
export function injectPress(code) { pressed.add(code); held.add(code); }
