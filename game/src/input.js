// TIDEBREAK CUP — keyboard and mouse input.
// One job: turn raw browser events into the small input state the game
// reads each frame. No game logic lives here.

export function createInput() {
  return {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    shotHeld: 0,
    shotCharging: false,
  };
}

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyX', 'Space', 'ShiftLeft', 'ShiftRight',
  'KeyP', 'Enter',
]);

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    input.keys.add(event.code);
    input.pressed.add(event.code);
    if (event.code === 'Space' && !input.shotCharging) {
      input.shotCharging = true;
      input.shotHeld = 0;
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
    if (event.code === 'Space') input.shotCharging = false;
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.shotCharging = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    input.mouse.clicked = true;
    input.mouse.clickX = input.mouse.x;
    input.mouse.clickY = input.mouse.y;
  });
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.hypot(x, y);
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

export function isSprinting(input) {
  return input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
}

export function wasPressed(input, code) {
  return input.pressed.has(code);
}

export function consumePress(input, code) {
  if (!input.pressed.has(code)) return false;
  input.pressed.delete(code);
  return true;
}

export function wasClicked(input) {
  return input.mouse.clicked;
}

export function consumeClick(input) {
  if (!input.mouse.clicked) return null;
  input.mouse.clicked = false;
  return { x: input.mouse.clickX, y: input.mouse.clickY };
}

// Called at the end of every frame so one press never fires twice.
export function endInputFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}

