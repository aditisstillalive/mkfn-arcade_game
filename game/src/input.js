// Keyboard and mouse. Held keys and buttons are read every step; one-shot presses (fling, dash,
// start, pause, restart, draft picks) queue until the loop takes them, so no press is lost.

const KEYS = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  fling: ['KeyE', 'KeyQ'], dash: ['Space', 'ShiftLeft', 'ShiftRight'], confirm: ['Enter', 'Space'],
  pause: ['KeyP', 'Escape'], restart: ['KeyR'], pick1: ['Digit1'], pick2: ['Digit2'], pick3: ['Digit3'], mute: ['KeyM'],
};

export function createInput(canvas, toField) {
  const held = new Set();
  const presses = new Set();
  const mouse = { x: 640, y: 300, left: false };
  let clicks = [];

  window.addEventListener('keydown', (ev) => {
    let known = false;
    for (const action in KEYS) {
      if (!KEYS[action].includes(ev.code)) continue;
      known = true;
      if (!ev.repeat) presses.add(action);
    }
    if (!known) return;
    held.add(ev.code);
    ev.preventDefault();
  });
  window.addEventListener('keyup', (ev) => held.delete(ev.code));
  window.addEventListener('blur', () => { held.clear(); mouse.left = false; });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
  canvas.addEventListener('pointermove', (ev) => Object.assign(mouse, toField(ev.clientX, ev.clientY)));
  canvas.addEventListener('pointerdown', (ev) => {
    Object.assign(mouse, toField(ev.clientX, ev.clientY));
    if (ev.button === 0) { mouse.left = true; clicks.push({ x: mouse.x, y: mouse.y }); }
    if (ev.button === 2) presses.add('fling');
  });
  window.addEventListener('pointerup', (ev) => { if (ev.button === 0) mouse.left = false; });

  const isHeld = (action) => KEYS[action].some((code) => held.has(code));

  return {
    /** The world command for this step: movement, aim, fire, and the one-shot fling and dash. */
    command() {
      const cmd = {
        moveX: (isHeld('right') ? 1 : 0) - (isHeld('left') ? 1 : 0),
        moveY: (isHeld('down') ? 1 : 0) - (isHeld('up') ? 1 : 0),
        aimX: mouse.x, aimY: mouse.y, fire: mouse.left, fling: presses.has('fling'), dash: presses.has('dash'),
      };
      presses.delete('fling');
      presses.delete('dash');
      return cmd;
    },
    /** Take a one-shot press: true once per press. */
    take(action) {
      const had = presses.has(action);
      presses.delete(action);
      return had;
    },
    takeClicks() {
      const c = clicks;
      clicks = [];
      return c;
    },
    clear() { presses.clear(); clicks = []; },
  };
}
