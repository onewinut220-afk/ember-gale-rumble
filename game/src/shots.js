// The screenshot scenes behind ?shot=start|play|special|ko. Each one plays the real
// rules forward from a fresh match for a fixed number of steps, steered by a simple
// autopilot (walk in, jab and kick in range), so the frame is what a short game
// really looks like and the same seed always gives the same frame.
//
// The cover (start) and the play shot then freeze the camera on the hardest hit:
// after a real exchange has landed, Ember is re-posed to a kick at full
// extension and Gale to hitstun, with the sparks and the damage number still in
// the air. The pose, the HP and the timer are the exchange's own; only the
// attacker's limb is held for the camera, the way a photographer holds a frame.
import { FIELD, STEP, FIGHTER, FIGHTER_SCALE, MOVE_JAB, MOVE_KICK } from './config.js';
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
 * Freeze the frame on Ember's kick landing: the attacker held at full
 * extension, the defender in hitstun, sparks and a big damage number in the
 * air, a white impact frame behind it all. HP, meter and timer stay exactly
 * what the exchange produced; the particles are placed on a fixed ring so
 * the same seed always gives the same frame.
 */
function freezeHit(world) {
  const [f0, f1] = world.state.fighters;
  // Pull the fighters close together around their midpoint, so the kick
  // visibly connects: 120 px apart, foot reaching into Gale's guard.
  // Kept left of centre, clear of the pagoda and the sun.
  const mid = Math.max(400, Math.min(780, (f0.x + f1.x) / 2));
  f0.x = mid - 60;
  f1.x = mid + 60;
  // Both fighters back on the roof: the exchange may have caught one mid-jump.
  for (const f of [f0, f1]) {
    f.feetY = FIELD.groundY;
    f.onGround = true;
    f.vy = 0;
  }
  f0.facing = f1.x >= f0.x ? 1 : -1;
  f1.facing = f0.x >= f1.x ? 1 : -1;
  f0.state = 'attack';
  f0.stateT = 0;
  f0.attack = { move: MOVE_KICK, t: MOVE_KICK.startup + 0.01, hasHit: false, fired: false };
  f0.blocking = false;
  f1.state = 'hit';
  f1.stateT = 0;
  f1.stunT = MOVE_KICK.hitstun;
  f1.stunned = true;
  f1.attack = null;
  f1.blocking = false;
  // No hit-flash flicker on a frozen frame: with the clock stopped the
  // flicker is a coin flip, and a half-transparent defender reads as a bug.
  f1.hitFlash = 0;
  // Drop the exchange's own sparks and numbers: only this hit is in the air.
  world.state.particles.length = 0;
  world.state.floaters.length = 0;
  const hx = f1.x - f0.facing * 24;
  const hy = f1.feetY - Math.round(105 * FIGHTER_SCALE);
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const v = 300 + (i % 5) * 90;
    world.state.particles.push({
      kind: 'spark', x: hx, y: hy,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.5, max: 0.5, size: 3 + (i % 4), color: '#ffe066',
    });
  }
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + 0.3;
    const v = 120 + (i % 4) * 70;
    world.state.particles.push({
      kind: 'ember', x: hx, y: hy,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120,
      life: 0.8, max: 1, size: 5 + (i % 5), color: '#ff9a2f',
    });
  }
  world.state.floaters.push({ x: hx, y: hy - 24, text: '-9', color: '#ff5a4d', life: 0.8, max: 0.8 });
  world.state.shake = 0;
  world.state.flash = 0.8;
}

/**
 * Freeze the frame on a blocked jab: Ember's fist at Gale's guard, blue
 * block sparks and a big "BLOCK" in the air. Same staging rules as freezeHit.
 */
function freezeBlock(world) {
  const [f0, f1] = world.state.fighters;
  const mid = Math.max(400, Math.min(780, (f0.x + f1.x) / 2));
  f0.x = mid - 60;
  f1.x = mid + 60;
  // Both fighters back on the roof: the exchange may have caught one mid-jump.
  for (const f of [f0, f1]) {
    f.feetY = FIELD.groundY;
    f.onGround = true;
    f.vy = 0;
  }
  f0.facing = f1.x >= f0.x ? 1 : -1;
  f1.facing = f0.x >= f1.x ? 1 : -1;
  f0.state = 'attack';
  f0.stateT = 0;
  f0.attack = { move: MOVE_JAB, t: MOVE_JAB.startup + 0.01, hasHit: false, fired: false };
  f0.blocking = false;
  f1.state = 'block';
  f1.stateT = 0;
  f1.stunT = MOVE_JAB.blockstun;
  f1.stunned = true;
  f1.attack = null;
  f1.blocking = true;
  f1.hitFlash = 0;
  world.state.particles.length = 0;
  world.state.floaters.length = 0;
  const hx = f1.x - f0.facing * 24;
  const hy = f1.feetY - Math.round(105 * FIGHTER_SCALE);
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const v = 260 + (i % 5) * 70;
    world.state.particles.push({
      kind: 'spark', x: hx, y: hy,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.5, max: 0.5, size: 3 + (i % 4), color: '#9fd8ff',
    });
  }
  world.state.floaters.push({ x: hx, y: hy - 24, text: 'BLOCK', color: '#9fd8ff', life: 0.8, max: 0.8 });
  world.state.shake = 0;
  world.state.flash = 0;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the match record.
 * start: the cover — a real exchange frozen on Ember's kick landing on Gale,
 * sparks and a big "-9" in the air, Gale's health bar depleted. play: a
 * mid-round exchange, both fighters trading blows. special: Ember's fireball
 * and Gale's wind slash crossing mid-screen. ko: Gale knocked out — the K.O.
 * banner over the fallen rogue.
 */
export function stageShot(name, world) {
  world.resetMatch();
  if (name === 'start') {
    // The cover: a real exchange first, then freeze on the hardest hit.
    world.state.status = 'fight';
    world.state.introTimer = 0;
    world.state.fighters[0].x = 520;
    world.state.fighters[1].x = 700;
    // Trade blows until Gale is clearly hurt (or 16 s of steps pass).
    let ran = 0;
    while (world.state.fighters[1].hp > 45 && ran < 16 && world.state.status === 'fight') {
      runFor(world, 4, fightPilot);
      ran += 4;
    }
    if (world.state.status !== 'fight') {
      // The exchange ended the round (rare): stage the hit directly instead.
      world.resetMatch();
      world.state.status = 'fight';
      world.state.introTimer = 0;
      world.state.fighters[0].x = 540;
      world.state.fighters[1].x = 660;
      world.state.fighters[1].hp = 35;
      world.state.fighters[0].meter = 70;
      world.state.fighters[1].meter = 45;
    }
    freezeHit(world);
    return { screen: SCREEN_PLAY, record: { ember: 0, gale: 0 } };
  }
  if (name !== 'play' && name !== 'special' && name !== 'ko') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { p1: blankInput(), p2: blankInput() }, true);
    return { screen: SCREEN_TITLE, record: { ember: 0, gale: 0 } };
  }
  // Skip the intro banner for the fight scenes: the round is already on.
  world.state.status = 'fight';
  world.state.introTimer = 0;
  if (name === 'play') {
    // A real exchange, then freeze on a blocked jab: the block reads, the
    // guard is up, and the frame shows a different mechanic than the cover.
    world.state.status = 'fight';
    world.state.introTimer = 0;
    world.state.fighters[0].x = 480;
    world.state.fighters[1].x = 660;
    runFor(world, PLAY_SECONDS, fightPilot);
    if (world.state.fighters[1].hp >= 100) runFor(world, 6, fightPilot);
    if (world.state.status !== 'fight') {
      world.resetMatch();
      world.state.status = 'fight';
      world.state.introTimer = 0;
      world.state.fighters[0].x = 480;
      world.state.fighters[1].x = 660;
      world.state.fighters[1].hp = 70;
    }
    freezeBlock(world);
    return { screen: SCREEN_PLAY, record: { ember: 0, gale: 0 } };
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
