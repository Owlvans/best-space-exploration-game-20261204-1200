// Keyboard and mouse input: held keys, pressed edges, and pointer position
// in canvas coordinates. The game reads this, never the DOM events directly.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, down: false };

  function codeOf(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(codeOf(e));
    held.add(codeOf(e));
  });
  window.addEventListener('keyup', (e) => held.delete(codeOf(e)));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    pointer.y = (e.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('pointerdown', (e) => {
    pointer.down = true;
    pressed.add('Pointer');
  });
  window.addEventListener('pointerup', () => { pointer.down = false; });

  return {
    held,
    pointer,
    // True only on the frame the key went down; main.js drains this each tick.
    wasPressed(code) { return pressed.has(code); },
    isDown(code) { return held.has(code); },
    thrust() {
      return {
        up: held.has('KeyW') || held.has('ArrowUp'),
        down: held.has('KeyS') || held.has('ArrowDown'),
        left: held.has('KeyA') || held.has('ArrowLeft'),
        right: held.has('KeyD') || held.has('ArrowRight'),
      };
    },
    scanHeld() { return held.has('KeyE'); },
    endFrame() { pressed.clear(); },
  };
}
