// The screenshot scenes behind ?shot=start|play|special|ko. Each one plays the real
// rules forward from a fresh match for a fixed number of steps, steered by a simple
// autopilot (walk in, jab and kick in range), so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { STEP, FIGHTER } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 6;
const KO_SEARCH_SECONDS = 5;

function blankInput() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
}

function runFor(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const inputs = pilot ? pilot(world.state) : { p1: blankInput(), p2: blankInput() };
    world.step(STEP, inputs, false, STEP);
    if (world.state.status !== 'fight' && world.state.status !== 'intro') return world.state.status;
  }
  return world.state.status;
}

/** P1 walks in and jabs (jabs only, so the scene stays mid-round, never a KO). */
function fightPilot(state) {
  const p1 = blankInput();
  const [f0, f1] = state.fighters;
  const dist = Math.abs(f1.x - f0.x);
  if (dist > 105) {
    if (f1.x > f0.x) p1.right = true;
    else p1.left = true;
  } else {
    p1.punch = true;
  }
  return { p1, p2: blankInput() };
}

/** P1 walks into kick range and kicks until the round ends (retrying past a block). */
function koPilot(state) {
  const p1 = blankInput();
  const [f0, f1] = state.fighters;
  const dist = Math.abs(f1.x - f0.x);
  if (dist > 105) {
    if (f1.x > f0.x) p1.right = true;
    else p1.left = true;
  } else {
    p1.kick = true;
  }
  return { p1, p2: blankInput() };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the match record.
 * start: the title over the rooftop at dusk. play: a mid-round exchange, both fighters
 * trading blows. special: Ember's fireball and Gale's wind slash crossing mid-screen.
 * ko: Gale knocked out — the K.O. banner over the fallen rogue.
 */
export function stageShot(name, world) {
  world.resetMatch();
  if (name !== 'play' && name !== 'special' && name !== 'ko') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { p1: blankInput(), p2: blankInput() }, true);
    return { screen: SCREEN_TITLE, record: { ember: 0, gale: 0 } };
  }
  // Skip the intro banner for the fight scenes: the round is already on.
  world.state.status = 'fight';
  world.state.introTimer = 0;
  if (name === 'play') {
    // Start the fighters near the middle so the exchange stays in frame.
    world.state.fighters[0].x = 500;
    world.state.fighters[1].x = 780;
    runFor(world, PLAY_SECONDS, fightPilot);
    if (world.state.fighters[1].hp >= 100) runFor(world, 6, fightPilot);
    const screen = world.state.status === 'fight' ? SCREEN_PLAY
      : world.state.status === 'roundEnd' ? SCREEN_ROUND_END : SCREEN_OVER;
    return { screen, record: { ember: 0, gale: 0 } };
  }
  if (name === 'special') {
    // Gale fires first, then Ember: the wind slash flies left and the fireball
    // flies right, so both cross the screen at once instead of cancelling out.
    // The CPU stays off for this scene so Gale stays planted on the roof.
    world.state.cpu = false;
    const [f0, f1] = world.state.fighters;
    f0.x = 360;
    f1.x = 920;
    f0.meter = FIGHTER.meterMax;
    f1.meter = FIGHTER.meterMax;
    const galeSpecial = { p1: blankInput(), p2: { ...blankInput(), special: true } };
    world.step(STEP, galeSpecial, false, STEP);
    runFor(world, 0.25, null);
    const emberSpecial = { p1: { ...blankInput(), special: true }, p2: blankInput() };
    world.step(STEP, emberSpecial, false, STEP);
    runFor(world, 0.4, null);
    return { screen: SCREEN_PLAY, record: { ember: 0, gale: 0 } };
  }
  // ko: Gale on 8 HP, Ember in kick range — kicks until the round ends.
  const [f0, f1] = world.state.fighters;
  f1.hp = 8;
  f0.x = 700;
  f1.x = 800;
  f0.meter = 60;
  f1.meter = 40;
  runFor(world, KO_SEARCH_SECONDS, koPilot);
  // A few slow-motion frames into the KO so the banner is up and Gale is down.
  // (runFor returns at once in 'ko' status, so step the slow motion by hand.)
  if (world.state.status === 'ko') {
    for (let i = 0; i < Math.floor(0.35 / STEP); i += 1) {
      world.step(STEP, { p1: blankInput(), p2: blankInput() }, false, STEP);
    }
  }
  return { screen: SCREEN_PLAY, record: { ember: 0, gale: 0 } };
}
