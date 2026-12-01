// Bloomwick rules and state, with no drawing and no browser in it: the Wickherd, the glade,
// gathering, building, vitals, the day cycle and the ink-moths. step() advances one fixed
// step and returns what happened as bit flags.

import { CYCLE, HEARTH, MOTH, PLAYER, RECIPE, VITALS, WORLD } from './config.js';
import { irange, range } from './random.js';

export const EVENT_GATHER = 1;
export const EVENT_BUILD = 2;
export const EVENT_EAT = 4;
export const EVENT_HURT = 8;
export const EVENT_OVER = 16;
export const EVENT_NIGHT = 32;
export const EVENT_DAWN = 64;
export const EVENT_STARVE = 128;

export const FLOWER_CUP = 0;
export const FLOWER_DISK = 1;
export const FLOWER_BELL = 2;

const FLOWER_COUNT = 28;
const POD_COUNT = 10;
const STONE_COUNT = 8;
const MOTE_POOL = 36;
const MOTH_POOL = 8;
const HEARTH_POOL = 6;
const FLOAT_POOL = 12;

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function phaseOpen(cycle) {
  if (cycle < CYCLE.morning) return (cycle - CYCLE.dawn) / (CYCLE.morning - CYCLE.dawn) * 0.5;
  if (cycle < CYCLE.dusk) return 0.5 + Math.min(1, (cycle - CYCLE.morning) / 0.12) * 0.5;
  if (cycle < CYCLE.night) return 1 - (cycle - CYCLE.dusk) / (CYCLE.night - CYCLE.dusk);
  return 0;
}

export function cycleName(cycle) {
  if (cycle < CYCLE.morning) return 'DAWN';
  if (cycle < CYCLE.dusk) return 'DAY';
  if (cycle < CYCLE.night) return 'DUSK';
  return 'NIGHT';
}

export function isNight(cycle) {
  return cycle >= CYCLE.night;
}

export function nightAmount(cycle) {
  if (cycle < CYCLE.dusk) return 0;
  if (cycle < CYCLE.night) return (cycle - CYCLE.dusk) / (CYCLE.night - CYCLE.dusk);
  if (cycle < 0.97) return 1;
  return 1 - (cycle - 0.97) / 0.03;
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const player = {
    x: WORLD.width * 0.5,
    y: WORLD.height * 0.52,
    facing: 1,
    bob: 0,
    gathering: 0,
    invulnerable: 0,
    sprinting: false,
  };
  const flowers = [];
  const pods = [];
  const stones = [];
  const motes = [];
  const moths = [];
  const hearths = [];
  const floats = [];
  const brook = [];
  const patches = [];

  const state = {
    player,
    flowers,
    pods,
    stones,
    motes,
    moths,
    hearths,
    floats,
    brook,
    patches,
    health: VITALS.max,
    hunger: VITALS.max,
    nectar: 0,
    pollen: 0,
    silk: 0,
    selected: 0,
    time: CYCLE.morning * CYCLE.dayLength + 4,
    day: 1,
    elapsed: 0,
    cameraX: 0,
    cameraY: 0,
    moteTimer: 0,
    starveTimer: 0,
    lastPhase: 'DAY',
    gatherTarget: null,
    ghost: null,
    over: false,
    daysLived: 0,
  };

  function makeFlower(x, y, kind, scale) {
    return { x, y, kind, scale, nectar: 3, sway: range(random, 0, Math.PI * 2) };
  }

  function makePod(x, y) {
    return { x, y, silk: 2, taken: false };
  }

  function resetMote(mote, x, y) {
    mote.active = true;
    mote.x = x;
    mote.y = y;
    mote.vx = range(random, -8, 8);
    mote.vy = range(random, -14, -4);
    mote.life = range(random, 8, 16);
    mote.age = 0;
  }

  function stampGlade() {
    flowers.length = 0;
    pods.length = 0;
    stones.length = 0;
    patches.length = 0;
    brook.length = 0;
    const cx = WORLD.width * 0.5;
    const cy = WORLD.height * 0.5;
    for (let t = 0; t <= 24; t += 1) {
      const u = t / 24;
      brook.push({
        x: 180 + u * (WORLD.width - 360) + Math.sin(u * 6.2) * 90,
        y: cy + 80 + Math.sin(u * 4.1) * 70 + Math.cos(u * 9) * 24,
      });
    }
    for (let index = 0; index < 18; index += 1) {
      patches.push({
        x: range(random, 120, WORLD.width - 120),
        y: range(random, 140, WORLD.height - 140),
        rx: range(random, 70, 180),
        ry: range(random, 40, 110),
        kind: irange(random, 0, 2),
      });
    }
    let attempts = 0;
    while (flowers.length < FLOWER_COUNT && attempts < 400) {
      attempts += 1;
      const angle = random() * Math.PI * 2;
      const radius = 80 + random() * 720;
      const x = cx + Math.cos(angle) * radius * 1.15;
      const y = cy + Math.sin(angle) * radius * 0.8;
      if (x < 80 || y < 100 || x > WORLD.width - 80 || y > WORLD.height - 80) continue;
      let ok = true;
      for (const flower of flowers) {
        if (dist2(flower.x, flower.y, x, y) < 70 * 70) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      flowers.push(makeFlower(x, y, irange(random, 0, 2), range(random, 0.78, 1.22)));
    }
    while (pods.length < POD_COUNT) {
      const flower = flowers[irange(random, 0, flowers.length - 1)];
      const x = clamp(flower.x + range(random, -50, 50), 80, WORLD.width - 80);
      const y = clamp(flower.y + range(random, 30, 70), 80, WORLD.height - 80);
      pods.push(makePod(x, y));
    }
    for (let index = 0; index < STONE_COUNT; index += 1) {
      stones.push({
        x: range(random, 150, WORLD.width - 150),
        y: range(random, 150, WORLD.height - 150),
        scale: range(random, 0.7, 1.3),
        tilt: range(random, -0.3, 0.3),
      });
    }
  }

  function clearPools() {
    for (const mote of motes) mote.active = false;
    for (const moth of moths) moth.active = false;
    for (const hearth of hearths) hearth.active = false;
    for (const flake of floats) flake.active = false;
  }

  function freeOf(list) {
    for (let index = 0; index < list.length; index += 1) if (!list[index].active) return list[index];
    return null;
  }

  function spawnMoth(x, y, bold) {
    const moth = freeOf(moths);
    if (!moth) return null;
    moth.active = true;
    moth.x = x;
    moth.y = y;
    moth.vx = range(random, -20, 20);
    moth.vy = range(random, -20, 20);
    moth.flap = range(random, 0, Math.PI * 2);
    moth.bold = bold ? 1 : 0;
    moth.life = 1;
    return moth;
  }

  function placeHearth(x, y) {
    const hearth = freeOf(hearths);
    if (!hearth) return null;
    hearth.active = true;
    hearth.x = x;
    hearth.y = y;
    hearth.lit = 1;
    hearth.age = 0;
    return hearth;
  }

  function floatText(x, y, text, tint) {
    const flake = freeOf(floats);
    if (!flake) return;
    flake.active = true;
    flake.x = x;
    flake.y = y;
    flake.text = text;
    flake.tint = tint;
    flake.age = 0;
    flake.life = 1.1;
  }

  function nearestFlower(x, y, openNeed) {
    let best = null;
    let bestDist = PLAYER.gatherRange * PLAYER.gatherRange;
    for (const flower of flowers) {
      if (openNeed > 0 && flower.open < 0.35) continue;
      if (flower.nectar <= 0) continue;
      const d = dist2(x, y, flower.x, flower.y - 18);
      if (d < bestDist) {
        bestDist = d;
        best = flower;
      }
    }
    return best;
  }

  function nearestPod(x, y) {
    let best = null;
    let bestDist = PLAYER.gatherRange * PLAYER.gatherRange;
    for (const pod of pods) {
      if (pod.taken || pod.silk <= 0) continue;
      const d = dist2(x, y, pod.x, pod.y);
      if (d < bestDist) {
        bestDist = d;
        best = pod;
      }
    }
    return best;
  }

  function nearestMote(x, y) {
    let best = null;
    let bestDist = (PLAYER.gatherRange + 16) * (PLAYER.gatherRange + 16);
    for (const mote of motes) {
      if (!mote.active) continue;
      const d = dist2(x, y, mote.x, mote.y);
      if (d < bestDist) {
        bestDist = d;
        best = mote;
      }
    }
    return best;
  }

  function canBuild() {
    return state.nectar >= RECIPE.nectar && state.pollen >= RECIPE.pollen && state.silk >= RECIPE.silk;
  }

  function hearthAt(x, y) {
    for (const hearth of hearths) {
      if (hearth.active && dist2(x, y, hearth.x, hearth.y) < (HEARTH.radius + 36) ** 2) return hearth;
    }
    return null;
  }

  function lightAt(x, y) {
    let light = 0;
    const lantern = dist2(x, y, player.x, player.y - 20);
    const lanternR = PLAYER.lanternRadius;
    if (lantern < lanternR * lanternR) light = Math.max(light, 1 - Math.sqrt(lantern) / lanternR);
    for (const hearth of hearths) {
      if (!hearth.active) continue;
      const d = Math.sqrt(dist2(x, y, hearth.x, hearth.y));
      if (d < HEARTH.light) light = Math.max(light, (1 - d / HEARTH.light) * hearth.lit);
    }
    return light;
  }

  function countMoths() {
    let n = 0;
    for (const moth of moths) if (moth.active) n += 1;
    return n;
  }

  function reset() {
    stampGlade();
    if (motes.length === 0) {
      for (let index = 0; index < MOTE_POOL; index += 1) motes.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, age: 0 });
      for (let index = 0; index < MOTH_POOL; index += 1) moths.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, flap: 0, bold: 0, life: 1 });
      for (let index = 0; index < HEARTH_POOL; index += 1) hearths.push({ active: false, x: 0, y: 0, lit: 1, age: 0 });
      for (let index = 0; index < FLOAT_POOL; index += 1) floats.push({ active: false, x: 0, y: 0, text: '', tint: '#fff', age: 0, life: 1 });
    }
    clearPools();
    player.x = WORLD.width * 0.5;
    player.y = WORLD.height * 0.52;
    player.facing = 1;
    player.bob = 0;
    player.gathering = 0;
    player.invulnerable = 0;
    player.sprinting = false;
    state.health = VITALS.max;
    state.hunger = VITALS.max;
    state.nectar = 0;
    state.pollen = 0;
    state.silk = 0;
    state.selected = 0;
    state.time = CYCLE.morning * CYCLE.dayLength + 2;
    state.day = 1;
    state.elapsed = 0;
    state.moteTimer = 0.4;
    state.starveTimer = 0;
    state.lastPhase = 'DAY';
    state.gatherTarget = null;
    state.ghost = null;
    state.over = false;
    state.daysLived = 0;
    followCamera();
  }

  function followCamera() {
    state.cameraX = clamp(player.x - FIELD_HALF_W, 0, WORLD.width - 1280);
    state.cameraY = clamp(player.y - FIELD_HALF_H - 40, 0, WORLD.height - 720);
  }

  const FIELD_HALF_W = 640;
  const FIELD_HALF_H = 360;

  function cycleOf() {
    const unit = ((state.time % CYCLE.dayLength) + CYCLE.dayLength) % CYCLE.dayLength;
    return unit / CYCLE.dayLength;
  }

  function tryGather() {
    const flower = nearestFlower(player.x, player.y, 0.35);
    if (flower) {
      state.gatherTarget = { kind: 'flower', ref: flower };
      player.gathering = 0.01;
      return;
    }
    const pod = nearestPod(player.x, player.y);
    if (pod) {
      state.gatherTarget = { kind: 'pod', ref: pod };
      player.gathering = 0.01;
      return;
    }
    const mote = nearestMote(player.x, player.y);
    if (mote) {
      mote.active = false;
      state.pollen += 1;
      floatText(mote.x, mote.y, '+1 POLLEN', '#F4E16A');
      return 'pollen';
    }
    return null;
  }

  function finishGather() {
    const target = state.gatherTarget;
    state.gatherTarget = null;
    player.gathering = 0;
    if (!target) return 0;
    if (target.kind === 'flower') {
      const flower = target.ref;
      if (flower.nectar <= 0 || flower.open < 0.3) return 0;
      flower.nectar -= 1;
      state.nectar += 1;
      if (random() < 0.45) {
        state.pollen += 1;
        floatText(flower.x, flower.y - 40, '+1 NECTAR  +1 POLLEN', '#FFE08A');
      } else {
        floatText(flower.x, flower.y - 40, '+1 NECTAR', '#FFB43C');
      }
      return EVENT_GATHER;
    }
    if (target.kind === 'pod') {
      const pod = target.ref;
      if (pod.silk <= 0) return 0;
      pod.silk -= 1;
      if (pod.silk <= 0) pod.taken = true;
      state.silk += 1;
      floatText(pod.x, pod.y - 24, '+1 SILK', '#FF6AA8');
      return EVENT_GATHER;
    }
    return 0;
  }

  function tryBuild(x, y) {
    if (!canBuild()) return 0;
    const px = clamp(x, 60, WORLD.width - 60);
    const py = clamp(y, 60, WORLD.height - 60);
    if (dist2(px, py, player.x, player.y) > PLAYER.buildRange * PLAYER.buildRange) return 0;
    if (hearthAt(px, py)) return 0;
    const hearth = placeHearth(px, py);
    if (!hearth) return 0;
    state.nectar -= RECIPE.nectar;
    state.pollen -= RECIPE.pollen;
    state.silk -= RECIPE.silk;
    floatText(px, py - 36, 'WICKHEARTH BUILT', '#FFE8A0');
    return EVENT_BUILD;
  }

  function tryEat() {
    if (state.nectar <= 0) return 0;
    state.nectar -= 1;
    state.hunger = clamp(state.hunger + VITALS.nectarHunger, 0, VITALS.max);
    state.health = clamp(state.health + VITALS.nectarHealth, 0, VITALS.max);
    floatText(player.x, player.y - 50, 'ATE NECTAR', '#FFB43C');
    return EVENT_EAT;
  }

  function hurt(amount) {
    if (player.invulnerable > 0 || state.over) return 0;
    state.health = clamp(state.health - amount, 0, VITALS.max);
    player.invulnerable = VITALS.mothCooldown;
    if (state.health <= 0) {
      state.health = 0;
      state.over = true;
      state.daysLived = Math.max(state.daysLived, state.day);
      return EVENT_HURT | EVENT_OVER;
    }
    return EVENT_HURT;
  }

  /**
   * One fixed step. `move` is {x,y,sprint} in -1..1. `intent` may include gather, build
   * (with x,y), eat. Returns event flags.
   */
  function step(dt, move, intent) {
    if (state.over) {
      state.elapsed += dt;
      for (const moth of moths) {
        if (!moth.active) continue;
        moth.flap += dt * 8;
        moth.x += Math.sin(moth.flap) * 10 * dt;
        moth.y += Math.cos(moth.flap * 0.7) * 6 * dt;
      }
      for (const flake of floats) {
        if (!flake.active) continue;
        flake.age += dt;
        flake.y -= 18 * dt;
        if (flake.age >= flake.life) flake.active = false;
      }
      return 0;
    }

    let events = 0;
    const wasNight = isNight(cycleOf());
    const previousDay = Math.floor(state.time / CYCLE.dayLength);
    state.time += dt;
    state.elapsed += dt;
    const dayIndex = Math.floor(state.time / CYCLE.dayLength);
    if (dayIndex > previousDay) state.day = dayIndex + 1;
    const cycle = cycleOf();
    const open = phaseOpen(cycle);
    const night = isNight(cycle);
    const phase = cycleName(cycle);
    if (state.lastPhase !== 'NIGHT' && phase === 'NIGHT') events |= EVENT_NIGHT;
    if (state.lastPhase === 'NIGHT' && phase === 'DAWN') events |= EVENT_DAWN;
    state.lastPhase = phase;

    for (const flower of flowers) {
      flower.open = open * (0.85 + 0.15 * Math.sin(state.elapsed * 0.7 + flower.sway));
      flower.sway += dt;
    }

    const speed = move && move.sprint ? PLAYER.sprint : PLAYER.speed;
    player.sprinting = !!(move && move.sprint && (move.x || move.y));
    if (move && (move.x || move.y)) {
      player.x = clamp(player.x + move.x * speed * dt, 40, WORLD.width - 40);
      player.y = clamp(player.y + move.y * speed * dt, 40, WORLD.height - 40);
      if (move.x !== 0) player.facing = move.x > 0 ? 1 : -1;
      player.bob += dt * (player.sprinting ? 14 : 10);
      player.gathering = 0;
      state.gatherTarget = null;
    } else {
      player.bob += dt * 3;
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    let drain = night ? VITALS.hungerDrainNight : VITALS.hungerDrain;
    if (player.sprinting) drain += VITALS.hungerDrainSprint;
    state.hunger = clamp(state.hunger - drain * dt, 0, VITALS.max);
    if (state.hunger <= 0) {
      state.starveTimer += dt;
      if (state.starveTimer >= 1) {
        state.starveTimer -= 1;
        events |= EVENT_STARVE | hurt(VITALS.starveDamage);
        if (events & EVENT_OVER) return events;
      }
    } else {
      state.starveTimer = 0;
    }

    if (intent && intent.eat) events |= tryEat();
    if (intent && intent.gather && player.gathering === 0) {
      const instant = tryGather();
      if (instant === 'pollen') events |= EVENT_GATHER;
    }
    if (player.gathering > 0) {
      player.gathering += dt;
      if (player.gathering >= 0.45) events |= finishGather();
    }
    if (intent && intent.build) events |= tryBuild(intent.buildX, intent.buildY);

    if (canBuild() && intent && intent.ghostX != null) {
      state.ghost = {
        x: intent.ghostX,
        y: intent.ghostY,
        ok: dist2(intent.ghostX, intent.ghostY, player.x, player.y) <= PLAYER.buildRange * PLAYER.buildRange && !hearthAt(intent.ghostX, intent.ghostY),
      };
    } else {
      state.ghost = canBuild() ? state.ghost : null;
    }

    state.moteTimer -= dt;
    if (state.moteTimer <= 0 && open > 0.4) {
      state.moteTimer = range(random, 1.1, 2.2);
      const bloom = flowers[irange(random, 0, Math.max(0, flowers.length - 1))];
      if (bloom) {
        const mote = freeOf(motes);
        if (mote) resetMote(mote, bloom.x + range(random, -10, 10), bloom.y - 30);
      }
    }
    for (const mote of motes) {
      if (!mote.active) continue;
      mote.age += dt;
      mote.x += mote.vx * dt + Math.sin(mote.age * 3) * 8 * dt;
      mote.y += mote.vy * dt;
      if (mote.age >= mote.life) mote.active = false;
    }

    const wanted = night ? MOTH.nightSpawn + Math.min(2, state.day - 1) : MOTH.dayLinger;
    if (countMoths() < wanted) {
      const edge = irange(random, 0, 3);
      const x = edge === 0 ? 80 : edge === 1 ? WORLD.width - 80 : range(random, 80, WORLD.width - 80);
      const y = edge === 2 ? 80 : edge === 3 ? WORLD.height - 80 : range(random, 80, WORLD.height - 80);
      spawnMoth(x, y, night);
    }
    if (!night && countMoths() > MOTH.dayLinger) {
      // Extra moths slip away after dawn.
      let extra = countMoths() - MOTH.dayLinger;
      for (const moth of moths) {
        if (!moth.active || extra <= 0) continue;
        moth.life -= dt * 0.25;
        if (moth.life <= 0) {
          moth.active = false;
          extra -= 1;
        }
      }
    }

    for (const moth of moths) {
      if (!moth.active) continue;
      moth.flap += dt * (night ? 14 : 9);
      const toPlayerX = player.x - moth.x;
      const toPlayerY = player.y - 10 - moth.y;
      const distance = Math.hypot(toPlayerX, toPlayerY) || 1;
      const light = lightAt(moth.x, moth.y);
      const fear = night ? light * 1.4 : light * 0.4;
      const speed = night ? (fear > 0.45 ? MOTH.speedNight * 0.35 : MOTH.charge) : MOTH.speedDay;
      let ax = (toPlayerX / distance) * speed;
      let ay = (toPlayerY / distance) * speed;
      if (fear > 0.5) {
        ax = -ax * 0.8 + Math.sin(moth.flap) * 40;
        ay = -ay * 0.8 + Math.cos(moth.flap) * 40;
      } else {
        ax += Math.sin(moth.flap * 1.7) * 30;
        ay += Math.cos(moth.flap * 1.3) * 24;
      }
      moth.vx = moth.vx * 0.85 + ax * 0.15;
      moth.vy = moth.vy * 0.85 + ay * 0.15;
      moth.x = clamp(moth.x + moth.vx * dt, 40, WORLD.width - 40);
      moth.y = clamp(moth.y + moth.vy * dt, 40, WORLD.height - 40);
      if (light > 0.7 && night) {
        moth.life -= HEARTH.mothBurn * dt * 0.02;
        if (moth.life <= 0) moth.active = false;
      }
      if (distance < PLAYER.radius + MOTH.radius - 4) {
        events |= hurt(VITALS.mothDamage);
        moth.vx -= (toPlayerX / distance) * 180;
        moth.vy -= (toPlayerY / distance) * 180;
        if (events & EVENT_OVER) break;
      }
    }

    for (const hearth of hearths) {
      if (!hearth.active) continue;
      hearth.age += dt;
      const near = dist2(player.x, player.y, hearth.x, hearth.y) < (HEARTH.light * 0.45) ** 2;
      if (near && night) state.health = clamp(state.health + VITALS.hearthHeal * dt, 0, VITALS.max);
    }

    for (const flake of floats) {
      if (!flake.active) continue;
      flake.age += dt;
      flake.y -= 22 * dt;
      if (flake.age >= flake.life) flake.active = false;
    }

    followCamera();
    if (!wasNight && night) {
      // keep event already set
    }
    return events;
  }

  function applyShot(name) {
    reset();
    // Shared mid-game kit: gathered goods in the pack, a wickhearth already built, moths present.
    state.nectar = 6;
    state.pollen = 5;
    state.silk = 4;
    state.selected = 0;
    player.x = WORLD.width * 0.5 - 40;
    player.y = WORLD.height * 0.52 + 20;
    player.facing = 1;
    const hearth = placeHearth(player.x + 150, player.y - 10);
    if (hearth) hearth.age = 8;
    const mid = flowers.slice().sort((a, b) => dist2(a.x, a.y, player.x, player.y) - dist2(b.x, b.y, player.x, player.y));
    if (mid[0]) {
      mid[0].x = player.x + 70;
      mid[0].y = player.y - 20;
      mid[0].nectar = 2;
      mid[0].kind = FLOWER_CUP;
      mid[0].scale = 1.15;
    }
    if (mid[1]) {
      mid[1].x = player.x - 90;
      mid[1].y = player.y + 50;
      mid[1].kind = FLOWER_DISK;
    }
    if (mid[2]) {
      mid[2].x = player.x + 40;
      mid[2].y = player.y + 90;
      mid[2].kind = FLOWER_BELL;
    }
    const pod = pods[0];
    if (pod) {
      pod.x = player.x - 60;
      pod.y = player.y + 20;
      pod.taken = false;
      pod.silk = 1;
    }
    const mote = freeOf(motes);
    if (mote) resetMote(mote, player.x + 30, player.y - 50);

    function placeThreat(ox, oy, bold) {
      const moth = spawnMoth(player.x + ox, player.y + oy, bold);
      if (moth) {
        moth.life = 1;
        moth.vx = -10;
        moth.vy = 8;
      }
    }

    if (name === 'night') {
      state.time = (Math.floor(state.time / CYCLE.dayLength) + CYCLE.night + 0.12) * CYCLE.dayLength;
      state.time = CYCLE.dayLength * (CYCLE.night + 0.14);
      state.day = 2;
      state.health = 74;
      state.hunger = 58;
      player.gathering = 0;
      floatText(player.x + 70, player.y - 70, '+1 NECTAR', '#FFB43C');
      placeThreat(210, -80, true);
      placeThreat(250, 40, true);
      placeThreat(120, -140, true);
    } else if (name === 'critical') {
      state.time = CYCLE.dayLength * (CYCLE.night + 0.2);
      state.day = 3;
      state.health = 18;
      state.hunger = 12;
      state.nectar = 1;
      placeThreat(90, -30, true);
      placeThreat(160, -70, true);
      placeThreat(40, 70, true);
      floatText(player.x, player.y - 60, 'STARVING', '#FF4D6D');
    } else if (name === 'over') {
      state.time = CYCLE.dayLength * (CYCLE.night + 0.22);
      state.day = 3;
      state.health = 0;
      state.hunger = 8;
      state.over = true;
      state.daysLived = 3;
      placeThreat(70, -40, true);
      placeThreat(140, -20, true);
      placeThreat(100, 50, true);
      floatText(player.x, player.y - 58, 'THE WICK WENT OUT', '#FFD0DE');
    } else {
      // day: golden morning, flowers open, a moth lingering in the shade, hearth built, gathering.
      state.time = CYCLE.dayLength * 0.28;
      state.day = 1;
      state.health = 86;
      state.hunger = 64;
      if (mid[0]) {
        state.gatherTarget = { kind: 'flower', ref: mid[0] };
        player.gathering = 0.3;
      }
      floatText(player.x + 70, player.y - 70, '+1 NECTAR', '#FFB43C');
      placeThreat(240, -90, false);
      placeThreat(280, 20, false);
    }
    // Open amount depends on time; recompute once.
    const open = phaseOpen(cycleOf());
    for (const flower of flowers) flower.open = open;
    followCamera();
    // Keep the staged cluster in frame: pin camera so player, hearth and moths all show.
    state.cameraX = clamp(player.x - 520, 0, WORLD.width - 1280);
    state.cameraY = clamp(player.y - 400, 0, WORLD.height - 720);
  }

  reset();
  return {
    state,
    reset,
    step,
    applyShot,
    cycleOf,
    canBuild,
    lightAt,
    tryGather,
    tryBuild,
    tryEat,
  };
}
