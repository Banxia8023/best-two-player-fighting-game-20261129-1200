// Ember Clash — keyboard and mouse input. Each player has a key map; the
// game reads held keys and per-frame presses (edge-triggered).
export const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], block: ['KeyS'],
  light: ['KeyF'], heavy: ['KeyG'], special: ['KeyH'],
};
export const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], block: ['ArrowDown'],
  light: ['Comma'], heavy: ['Period'], special: ['Slash'],
};

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set(); // cleared each frame after the game reads it
    this.mouse = { x: 0, y: 0, clicked: false };
    this.onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    };
    this.onKeyUp = (e) => this.down.delete(e.code);
    this.onMouseMove = (e) => {
      const r = e.target.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (1280 / r.width);
      this.mouse.y = (e.clientY - r.top) * (720 / r.height);
    };
    this.onMouseDown = (e) => { this.onMouseMove(e); this.mouse.clicked = true; };
  }

  attach(canvas) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  held(map, action) {
    return map[action].some((code) => this.down.has(code));
  }

  wasPressed(map, action) {
    return map[action].some((code) => this.pressed.has(code));
  }

  anyPressed(codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}

// A clickable rectangle on the canvas (title-screen buttons).
export function clickedIn(input, x, y, w, h) {
  return input.mouse.clicked && input.mouse.x >= x && input.mouse.x <= x + w
    && input.mouse.y >= y && input.mouse.y <= y + h;
}
export function hoverIn(input, x, y, w, h) {
  return input.mouse.x >= x && input.mouse.x <= x + w
    && input.mouse.y >= y && input.mouse.y <= y + h;
}
