// input.js — keyboard (two players, one keyboard) plus mouse.
// Edge-triggered presses are consumed once per frame by the game loop.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', sweep: 'KeyH', special: 'KeyT',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', sweep: 'Slash', special: 'KeyM',
};

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = false;
    this.anyPressed = false;
  }

  attach(canvas) {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.down.add(e.code);
      this.pressed.add(e.code);
      this.anyPressed = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
      this.clicked = true;
      this.anyPressed = true;
    });
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    });
  }

  isDown(code) { return this.down.has(code); }
  wasPressed(code) { return this.pressed.has(code); }

  // Per-player helpers: map is P1_KEYS or P2_KEYS.
  axis(map) {
    let a = 0;
    if (this.isDown(map.left)) a -= 1;
    if (this.isDown(map.right)) a += 1;
    return a;
  }

  // One frame of input for player idx (0 = P1, 1 = P2).
  playerInput(idx) {
    const map = idx === 0 ? P1_KEYS : P2_KEYS;
    return {
      axis: this.axis(map),
      jump: this.wasPressed(map.jump),
      block: this.isDown(map.block),
      jab: this.wasPressed(map.jab),
      heavy: this.wasPressed(map.heavy),
      sweep: this.wasPressed(map.sweep),
      special: this.wasPressed(map.special),
    };
  }

  endFrame() {
    this.pressed.clear();
    this.clicked = false;
    this.anyPressed = false;
  }
}
