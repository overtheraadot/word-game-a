// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world, steered by a simple autopilot that finds a real word on the grid and
// traces it, so every frame is what a short game really looks like and the same seed always
// gives the same frame.
import { EVENT_OVER, findWordPath } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The autopilot traces one word, submits it, and rests a moment, as a player would. */
function playOneWord(world) {
  const path = findWordPath(world.state.grid, world.random);
  if (!path) return false;
  for (const index of path) world.select(index);
  world.submit();
  return true;
}

function runFor(world, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) {
    if (world.step(1 / 60) & EVENT_OVER) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // Title scene: a fresh grid, untouched, behind the how-to-play panel.
    return { screen: SCREEN_TITLE, best: 0 };
  }
  // Play scene: about 35 seconds in, several words found, one traced mid-word.
  let played = 0;
  while (played < 5) {
    if (!playOneWord(world)) break;
    played += 1;
    if (runFor(world, 6)) break;
  }
  runFor(world, 4);
  // Leave one word half-traced, so the play shot shows the path line and the word panel.
  const path = findWordPath(world.state.grid, world.random);
  if (path) {
    for (let i = 0; i < Math.max(2, path.length - 1); i += 1) world.select(path[i]);
  }
  if (name !== 'end') return { screen: SCREEN_PLAY, best: world.state.score + 40 };
  // End scene: play the round out to the buzzer, then show the final score.
  let guard = 0;
  while (!world.state.over && guard < 40) {
    playOneWord(world);
    runFor(world, 5);
    guard += 1;
  }
  runFor(world, 120);
  return { screen: SCREEN_OVER, best: world.state.score };
}
