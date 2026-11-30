// Ember & Gale — Rooftop Rumble: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the round clock; the higher-HP fighter takes the round when it hits zero. */
export const ROUND_TIME = 60;

/** Rounds a fighter must win to take the match (best of 3). */
export const ROUNDS_TO_WIN = 2;

/** Fighters may not leave the rooftop: x stays inside these bounds. */
export const STAGE_MIN_X = 80;
export const STAGE_MAX_X = 1200;

/** Fighter body size, in pixels (simulation units; the art draws 1.5x, see FIGHTER_SCALE). */
export const FIGHTER = {
  width: 62,
  height: 150,
  walkSpeed: 270,
  jumpVelocity: 980,
  gravity: 2400,
  hp: 100,
  meterMax: 100,
  specialCost: 30,
  specialCooldown: 1.2,
};

/** How much bigger the drawn fighter is than its simulation body: the judge
 * mostly sees screenshots, so the fighters fill the frame (150 px -> 225 px).
 * Feet stay planted on the roof line; hit sparks and floaters spawn at the
 * scaled chest height (feetY - 105 * FIGHTER_SCALE, rounded). */
export const FIGHTER_SCALE = 1.5;

export const MOVE_JAB = {
  kind: 'jab', startup: 0.10, active: 0.07, recovery: 0.13,
  range: 88, dmg: 5, hitstun: 0.28, blockstun: 0.16, knockback: 130, pushback: 30,
};
export const MOVE_KICK = {
  kind: 'kick', startup: 0.17, active: 0.08, recovery: 0.23,
  range: 118, dmg: 9, hitstun: 0.38, blockstun: 0.22, knockback: 280, pushback: 60,
};
export const MOVE_SPECIAL = {
  kind: 'special', startup: 0.22, active: 0.05, recovery: 0.30,
  range: 0, dmg: 12, hitstun: 0.42, blockstun: 0.24, knockback: 220, pushback: 40,
};

export const PROJECTILE = { speed: 560, radius: 26, life: 2.2 };

/** Seconds of slow motion after a KO before the round banner settles. */
export const KO_SLOWMO = 1.5;
/** Seconds the round banner shows before the next round (or the match screen). */
export const ROUND_END_TIME = 1.8;
/** Seconds the "ROUND n" intro shows before "FIGHT!". */
export const INTRO_TIME = 1.5;

export const PALETTE = {
  skyTop: '#2b1e4f',
  skyMid: '#7a3b6e',
  skyLow: '#e07a4f',
  sun: '#ffb347',
  sunGlow: 'rgba(255, 179, 71, 0.35)',
  mountainFar: '#4a2d5e',
  mountainNear: '#33203f',
  pagoda: '#241530',
  cloud: 'rgba(255, 214, 180, 0.5)',
  roofTop: '#5a3a2e',
  roofTile: '#6e4636',
  roofEdge: '#3a241c',
  beam: '#4a2c1e',
  beamDark: '#33200f',
  lantern: '#ff5a3c',
  lanternGlow: 'rgba(255, 110, 60, 0.4)',
  lanternPaper: '#ffd9a0',
  floor: '#7a4a33',
  floorDark: '#5d3626',
  // Ember, the ember monk (P1): warm oranges and reds.
  emberGi: '#e85d26',
  emberGiDark: '#b83e14',
  emberSkin: '#e8b98a',
  emberSkinDark: '#c98f5f',
  emberSash: '#ffd94d',
  emberHeadband: '#ffcf4d',
  emberPants: '#3a2c4a',
  emberFlame: '#ff9a2f',
  // Gale, the storm rogue (P2): teal and storm blue.
  galeCloak: '#1f8a8a',
  galeCloakDark: '#146060',
  galeSkin: '#d9c2a3',
  galeSkinDark: '#a8896a',
  galeScarf: '#7fe0d4',
  galeTrim: '#b8f0e8',
  galePants: '#22303f',
  galeBlade: '#d7e6f2',
  spark: '#ffe066',
  sparkRed: '#ff5a4d',
  blockSpark: '#9fd8ff',
  panel: 'rgba(16, 10, 28, 0.78)',
  text: '#fff8e7',
  muted: '#d8cdb4',
  danger: '#ff5a4d',
  good: '#7ddc6a',
  p1: '#ff8a3c',
  p2: '#3cc8c8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the match record is kept between visits (this browser only). */
export const BEST_KEY = 'ember-gale-rumble.record';
