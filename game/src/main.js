// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between title, play,
// paused and game over.
//
// ?seed=N fixes the glade. ?shot=day|night|critical|over (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady so a
// screenshot can be taken of a still, composed frame.

import { BEST_KEY, RECIPE, STEP } from './config.js';
import { createRandom } from './random.js';
import { ACTION_BUILD, ACTION_CONFIRM, ACTION_EAT, ACTION_GATHER, ACTION_MUTE, ACTION_PAUSE, ACTION_SLOT1, ACTION_SLOT2, ACTION_SLOT3, createInput } from './input.js';
import { createWorld, EVENT_BUILD, EVENT_DAWN, EVENT_EAT, EVENT_GATHER, EVENT_HURT, EVENT_NIGHT, EVENT_OVER, cycleName } from './world.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, { shot: !!shot });
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best stay then lasts this visit only.
  }
}

function runShot(name) {
  document.documentElement.style.background = '#0A0810';
  document.body.style.margin = '0';
  document.body.style.overflow = 'hidden';
  document.body.style.width = '1280px';
  document.body.style.height = '720px';
  canvas.style.position = 'fixed';
  canvas.style.left = '0';
  canvas.style.top = '0';
  canvas.style.width = '1280px';
  canvas.style.height = '720px';
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.resize();
    renderer.draw(world.state, scene.screen, scene.cycle, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('The wick is lit. Gather nectar, pollen and silk. Build a wickhearth before night.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const lived = world.state.daysLived || world.state.day;
    if (lived > best) {
      best = lived;
      saveBest(best);
    }
    audio.over();
    announce(`The wick went out. Days tended ${lived}. Best ${best}.`);
  }

  function handleActions(pointer) {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggle();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_SLOT1) world.state.selected = 0;
    if (actions & ACTION_SLOT2) world.state.selected = 1;
    if (actions & ACTION_SLOT3) world.state.selected = 2;
    const intent = {
      gather: !!(actions & ACTION_GATHER) || !!(pointer && pointer.clicked),
      eat: !!(actions & ACTION_EAT),
      build: false,
      buildX: 0,
      buildY: 0,
      ghostX: pointer ? pointer.x : null,
      ghostY: pointer ? pointer.y : null,
    };
    if (pointer && pointer.clicked) {
      const sx = pointer.x - world.state.cameraX;
      const sy = pointer.y - world.state.cameraY;
      // Inventory clicks
      if (sy > 720 - 126) {
        intent.gather = false;
        const slot = 86;
        const gap = 14;
        const total = 3 * slot + 2 * gap;
        const ix = (1280 - total) / 2;
        const iy = 720 - 126 + 4;
        if (sy >= iy && sy <= iy + slot) {
          for (let index = 0; index < 3; index += 1) {
            const x = ix + index * (slot + gap);
            if (pointer.x - world.state.cameraX >= x && pointer.x - world.state.cameraX <= x + slot) {
              world.state.selected = index;
              if (index === 0) intent.eat = true;
            }
          }
        }
      } else if (world.canBuild() && (actions & ACTION_BUILD) === 0) {
        // A click in the world with a full recipe also places a hearth if the gather
        // click did not start (handled after tryGather fails inside step, but we also
        // allow an explicit F). Leave gather for flowers; F or a second nearby click builds.
      }
    }
    if (actions & ACTION_BUILD && pointer) {
      intent.build = true;
      intent.buildX = pointer.x;
      intent.buildY = pointer.y;
    } else if (actions & ACTION_BUILD) {
      intent.build = true;
      intent.buildX = world.state.player.x + world.state.player.facing * 70;
      intent.buildY = world.state.player.y;
    }
    return intent;
  }

  function react(events) {
    if (events & EVENT_OVER) {
      endGame();
      return;
    }
    if (events & EVENT_GATHER) audio.gather();
    if (events & EVENT_BUILD) audio.build();
    if (events & EVENT_EAT) audio.eat();
    if (events & EVENT_HURT) audio.hurt();
    if (events & EVENT_NIGHT) {
      audio.nightfall();
      announce('Night falls. Ink-moths hunt the unlit grass.');
    }
    if (events & EVENT_DAWN) {
      audio.dawn();
      announce(`Dawn of day ${world.state.day}. The cups open again.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const pointer = input.pointer(renderer.view);
    const intent = handleActions(pointer) || null;
    if (screen === SCREEN_TITLE) {
      // Let the glade breathe behind the title card.
      while (accumulator >= STEP) {
        world.step(STEP, { x: 0, y: 0, sprint: false }, null);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      const move = input.vector();
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const events = world.step(STEP, move, intent);
        // Intent is one-shot: only the first substep of a frame should gather/build/eat.
        if (intent) {
          intent.gather = false;
          intent.eat = false;
          intent.build = false;
        }
        react(events);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    audio.setNight(world.cycleOf() >= 0.6 ? 1 : 0);
    renderer.view.camX = world.state.cameraX;
    renderer.view.camY = world.state.cameraY;
    const cycle = world.cycleOf();
    const shown = screen;
    renderer.draw(world.state, shown, cycle, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  document.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  document.addEventListener('keydown', () => audio.unlock(), { once: true });

  announce('Bloomwick. Press Space or click to begin. Keep the last meadow wick alight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
