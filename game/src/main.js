// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, play, paused, round end and match over.
//
// ?seed=N fixes the AI's rolls. ?shot=start|play|special|ko (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_BLOCK, EVENT_SPECIAL, EVENT_KO, EVENT_MATCH, EVENT_JUMP, EVENT_FIGHT } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE, ACTION_RESTART, ACTION_CPU, createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './render.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), { cpu: true });
const renderer = createRenderer(canvas);
const audio = createAudio();
window.__gameErrors = [];
window.addEventListener('error', (event) => window.__gameErrors.push(String(event.message || event.error)));

// The live game exposes its state for play-testing (and the staged scenes for screenshots):
// screen, round, timer, fighters with hp / meter / rounds won, status, winner.
let currentScreen = SCREEN_TITLE;
window.__fight = {
  get state() { return world.state; },
  screen: () => currentScreen,
};

function readRecord() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(BEST_KEY) ?? 'null');
    if (parsed && Number.isInteger(parsed.ember) && Number.isInteger(parsed.gale)) return parsed;
  } catch {
    // Storage can be off (private windows): the record then lasts this visit only.
  }
  return { ember: 0, gale: 0 };
}

function saveRecord(record) {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(record));
  } catch {
    // See above.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  currentScreen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.record, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let lastClick = null;
  const input = createInput(canvas, (x, y) => {
    lastClick = { x, y };
  });
  let record = readRecord();
  let accumulator = 0;
  let last = performance.now();
  let prevStatus = world.state.status;
  let matchCounted = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    world.resetMatch();
    input.takeInput(); // drop any attack pressed on the title screen
    accumulator = 0;
    prevStatus = world.state.status;
    matchCounted = false;
    currentScreen = SCREEN_PLAY;
    audio.unlock();
    announce('Round 1. Ember versus Gale. Fight!');
  }

  function handleEvents(events) {
    if (events & EVENT_FIGHT) {
      audio.bell();
      announce(`Round ${world.state.round}. Fight!`);
    }
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_SPECIAL) audio.special();
    if (events & EVENT_HIT) {
      audio.punch();
      const [f0, f1] = world.state.fighters;
      announce(`Hit! Ember ${f0.hp}, Gale ${f1.hp}.`);
    }
    if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_KO) {
      audio.ko();
      const name = world.state.fighters[world.state.winner].name;
      announce(`K.O.! ${name} takes round ${world.state.round}.`);
    }
    if (events & EVENT_MATCH) {
      audio.win();
      const winner = world.state.matchWinner;
      if (!matchCounted && winner !== null && winner >= 0) {
        matchCounted = true;
        if (winner === 0) record.ember += 1;
        else record.gale += 1;
        saveRecord(record);
      }
      announce(`${world.state.fighters[winner].name} wins the match! Press R for a rematch.`);
    }
  }

  function syncScreen() {
    const s = world.state.status;
    if (s === 'roundEnd' && currentScreen !== SCREEN_ROUND_END) currentScreen = SCREEN_ROUND_END;
    else if (s === 'matchEnd' && currentScreen !== SCREEN_OVER) currentScreen = SCREEN_OVER;
    else if ((s === 'intro' || s === 'fight' || s === 'ko') && currentScreen !== SCREEN_PAUSED && currentScreen !== SCREEN_PLAY) {
      currentScreen = SCREEN_PLAY;
    }
    prevStatus = s;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CPU && currentScreen === SCREEN_TITLE) {
      world.state.cpu = !world.state.cpu;
      announce(world.state.cpu ? 'Player 2 is the CPU.' : 'Player 2 is human.');
    }
    if (actions & ACTION_RESTART && currentScreen !== SCREEN_TITLE) {
      startMatch();
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (currentScreen === SCREEN_TITLE) {
        // Clicking the CPU line toggles the opponent; anywhere else starts the match.
        if (lastClick && lastClick.y >= 480 && lastClick.y <= 532) {
          world.state.cpu = !world.state.cpu;
          announce(world.state.cpu ? 'Player 2 is the CPU.' : 'Player 2 is human.');
        } else {
          startMatch();
          return;
        }
      } else if (currentScreen === SCREEN_OVER) {
        startMatch();
        return;
      } else if (currentScreen === SCREEN_PAUSED) {
        currentScreen = SCREEN_PLAY;
        announce('Fighting.');
      }
    }
    if (actions & ACTION_PAUSE) {
      if (currentScreen === SCREEN_PLAY) {
        currentScreen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (currentScreen === SCREEN_PAUSED) {
        currentScreen = SCREEN_PLAY;
        announce('Fighting.');
      }
    }
    lastClick = null;
  }

  function step() {
    if (currentScreen === SCREEN_TITLE) {
      world.step(STEP, { p1: { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, p2: { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false } }, true);
      return;
    }
    const held = input.takeInput();
    // KO slow motion: the world crawls at a third speed while the KO timer runs in real time.
    const slow = world.state.status === 'ko';
    const events = world.step(slow ? STEP * 0.35 : STEP, held, false, STEP);
    handleEvents(events);
    syncScreen();
    void prevStatus;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (currentScreen === SCREEN_TITLE || currentScreen === SCREEN_PLAY || currentScreen === SCREEN_ROUND_END || currentScreen === SCREEN_OVER) {
      while (accumulator >= STEP && (currentScreen === SCREEN_TITLE || currentScreen === SCREEN_PLAY || currentScreen === SCREEN_ROUND_END || currentScreen === SCREEN_OVER)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, currentScreen, record, audio.muted);
  }

  // Leaving the tab pauses a running fight rather than letting the clock run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && currentScreen === SCREEN_PLAY) {
      currentScreen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember and Gale, Rooftop Rumble. Press Space or click to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
