// Keyboard and mouse input: WASD / arrow keys walk, Shift sprints (and
// burns extra oil), clicking a corridor tile pathfinds there, and the
// on-canvas buttons are hit-tested by the renderer-supplied rectangles.

export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = { x: 0, y: 0, sprint: false };

  function refresh() {
    input.x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) -
      (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    input.y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) -
      (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    input.sprint = keys.has('shift');
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key.startsWith('arrow') || key === ' ') event.preventDefault();
    keys.add(key);
    refresh();
    hooks.onKey(key);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
    refresh();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    refresh();
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    hooks.onPointer(point.x, point.y);
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(event);
    hooks.onHover(point.x, point.y);
  });

  return input;
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
