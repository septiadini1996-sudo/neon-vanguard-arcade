// LAST LIGHT HARBOUR - input.js
// Keyboard, mouse and touch in one place. The skiff answers in the same
// frame: keys are read directly by the simulation every step, the mouse
// steers while it moves, and a touch drag moves the skiff with the finger
// while auto-fire stays on.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, active: false, lastMove: -9 };
    this.touch = { x: 0, y: 0, down: false };
    this.pressed = new Set(); // edge-triggered keys, consumed by main loop

    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.toLowerCase());
      this.keys.add(e.key.toLowerCase());
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));

    const toGame = (clientX, clientY) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: (clientX - r.left) * (canvas.width / r.width),
        y: (clientY - r.top) * (canvas.height / r.height),
      };
    };
    canvas.addEventListener('mousemove', (e) => {
      const p = toGame(e.clientX, e.clientY);
      this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.active = true;
      this.mouse.lastMove = performance.now() / 1000;
    });
    canvas.addEventListener('mousedown', (e) => { this.mouse.down = true; this.pressed.add('mouse'); });
    addEventListener('mouseup', () => { this.mouse.down = false; });
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.touches[0]; const p = toGame(t.clientX, t.clientY);
      this.touch.x = p.x; this.touch.y = p.y; this.touch.down = true; this.pressed.add('touch');
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const t = e.touches[0]; const p = toGame(t.clientX, t.clientY);
      this.touch.x = p.x; this.touch.y = p.y;
    }, { passive: false });
    canvas.addEventListener('touchend', (e) => { e.preventDefault(); this.touch.down = false; }, { passive: false });
  }

  down(...names) { return names.some((n) => this.keys.has(n)); }
  takePress(...names) {
    for (const n of names) if (this.pressed.has(n)) { this.pressed.delete(n); return true; }
    return false;
  }
  clearPresses() { this.pressed.clear(); }
}
