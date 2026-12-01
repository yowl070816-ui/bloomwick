// The screenshot scenes behind ?shot=day|night|critical|over. Each one loads a composed
// mid-game state through the real world types (player, flowers, a built wickhearth,
// gathered inventory, ink-moths, vitals) so the frame is a real render of the game.

import { cycleName } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

export function stageShot(name, world) {
  const key = name === 'play' ? 'night' : name === 'start' ? 'day' : name === 'end' ? 'over' : name;
  world.applyShot(key);
  const over = key === 'over' || world.state.over;
  return {
    screen: over ? SCREEN_OVER : SCREEN_PLAY,
    cycle: world.cycleOf(),
    phase: cycleName(world.cycleOf()),
    best: world.state.daysLived || world.state.day,
  };
}
