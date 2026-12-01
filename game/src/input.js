// Keyboard and mouse. Held keys give a move vector; one-shot presses are queued as bit
// flags and taken once by the loop, so a press between two frames is never lost.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GATHER = 4;
export const ACTION_BUILD = 8;
export const ACTION_EAT = 16;
export const ACTION_MUTE = 32;
export const ACTION_SLOT1 = 64;
export const ACTION_SLOT2 = 128;
export const ACTION_SLOT3 = 256;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const GATHER = new Set(['KeyE']);
const BUILD = new Set(['KeyF']);
const EAT = new Set(['KeyQ']);
const MUTE = new Set(['KeyM']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);

export function createInput(canvas) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let sprint = false;
  let actions = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerDown = false;
  let pointerClicked = false;
  let pointerRight = false;

  function onKey(event, downPress) {
    const code = event.code;
    if (UP.has(code)) up = downPress;
    else if (DOWN.has(code)) down = downPress;
    else if (LEFT.has(code)) left = downPress;
    else if (RIGHT.has(code)) right = downPress;
    else if (SPRINT.has(code)) sprint = downPress;
    else if (!downPress) return;
    else if (CONFIRM.has(code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (GATHER.has(code)) {
      if (!event.repeat) actions |= ACTION_GATHER;
    } else if (BUILD.has(code)) {
      if (!event.repeat) actions |= ACTION_BUILD;
    } else if (EAT.has(code)) {
      if (!event.repeat) actions |= ACTION_EAT;
    } else if (MUTE.has(code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (code === 'Digit1' || code === 'Numpad1') actions |= ACTION_SLOT1;
    else if (code === 'Digit2' || code === 'Numpad2') actions |= ACTION_SLOT2;
    else if (code === 'Digit3' || code === 'Numpad3') actions |= ACTION_SLOT3;
    else return;
    event.preventDefault();
  }

  window.addEventListener('keydown', (event) => onKey(event, true));
  window.addEventListener('keyup', (event) => onKey(event, false));
  window.addEventListener('blur', () => {
    up = down = left = right = sprint = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointerX = event.clientX - rect.left;
    pointerY = event.clientY - rect.top;
    pointerDown = true;
    if (event.button === 2) pointerRight = true;
    else {
      pointerClicked = true;
      actions |= ACTION_CONFIRM;
    }
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointerX = event.clientX - rect.left;
    pointerY = event.clientY - rect.top;
  });
  canvas.addEventListener('pointerup', () => {
    pointerDown = false;
    pointerRight = false;
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    actions |= ACTION_EAT;
  });

  return {
    vector() {
      const x = (right ? 1 : 0) - (left ? 1 : 0);
      const y = (down ? 1 : 0) - (up ? 1 : 0);
      const length = Math.hypot(x, y);
      if (length === 0) return { x: 0, y: 0, sprint };
      return { x: x / length, y: y / length, sprint };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    pointer(view) {
      const clicked = pointerClicked;
      const righted = pointerRight;
      pointerClicked = false;
      const sx = (pointerX * (typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1) - view.x) / view.scale;
      const sy = (pointerY * (typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1) - view.y) / view.scale;
      return {
        screenX: pointerX,
        screenY: pointerY,
        x: sx + view.camX,
        y: sy + view.camY,
        down: pointerDown,
        clicked,
        right: righted,
      };
    },
  };
}
