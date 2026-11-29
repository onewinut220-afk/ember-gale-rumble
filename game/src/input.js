// Keyboard and pointer input for two fighters plus the game-level actions.
// Held keys steer (move, jump, block); one-shot presses (punch, kick, special,
// start/restart, pause, mute, CPU toggle) are queued as bit flags and taken once
// by the loop, so a press between two frames is never lost and never counted twice.
//
//   P1 — A/D move, W jump, S block, F punch, G kick, H special
//   P2 — ←/→ move, ↑ jump, ↓ block, K punch, L kick, ; special
//   P pause, M mute, R restart, C toggle CPU (title screen), Space/Enter/click confirm.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;
export const ACTION_CPU = 16;

const P1_LEFT = new Set(['KeyA']);
const P1_RIGHT = new Set(['KeyD']);
const P1_JUMP = new Set(['KeyW']);
const P1_BLOCK = new Set(['KeyS']);
const P1_PUNCH = new Set(['KeyF']);
const P1_KICK = new Set(['KeyG']);
const P1_SPECIAL = new Set(['KeyH']);

const P2_LEFT = new Set(['ArrowLeft']);
const P2_RIGHT = new Set(['ArrowRight']);
const P2_JUMP = new Set(['ArrowUp']);
const P2_BLOCK = new Set(['ArrowDown']);
const P2_PUNCH = new Set(['KeyK']);
const P2_KICK = new Set(['KeyL']);
const P2_SPECIAL = new Set(['Semicolon']);

const CONFIRM = new Set(['Enter', 'Space']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);
const CPU = new Set(['KeyC']);

function blankFighter() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
}

export function createInput(target, onConfirm) {
  const p1 = blankFighter();
  const p2 = blankFighter();
  let actions = 0;

  function press(fighter, field) {
    fighter[field] = true;
  }

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (P1_LEFT.has(code)) p1.left = true;
    else if (P1_RIGHT.has(code)) p1.right = true;
    else if (P1_JUMP.has(code)) { if (!event.repeat) press(p1, 'jump'); }
    else if (P1_BLOCK.has(code)) p1.block = true;
    else if (P1_PUNCH.has(code)) { if (!event.repeat) press(p1, 'punch'); }
    else if (P1_KICK.has(code)) { if (!event.repeat) press(p1, 'kick'); }
    else if (P1_SPECIAL.has(code)) { if (!event.repeat) press(p1, 'special'); }
    else if (P2_LEFT.has(code)) p2.left = true;
    else if (P2_RIGHT.has(code)) p2.right = true;
    else if (P2_JUMP.has(code)) { if (!event.repeat) press(p2, 'jump'); }
    else if (P2_BLOCK.has(code)) p2.block = true;
    else if (P2_PUNCH.has(code)) { if (!event.repeat) press(p2, 'punch'); }
    else if (P2_KICK.has(code)) { if (!event.repeat) press(p2, 'kick'); }
    else if (P2_SPECIAL.has(code)) { if (!event.repeat) press(p2, 'special'); }
    else if (CONFIRM.has(code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (MUTE.has(code)) { if (!event.repeat) actions |= ACTION_MUTE; }
    else if (RESTART.has(code)) { if (!event.repeat) actions |= ACTION_RESTART; }
    else if (CPU.has(code)) { if (!event.repeat) actions |= ACTION_CPU; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const code = event.code;
    if (P1_LEFT.has(code)) p1.left = false;
    else if (P1_RIGHT.has(code)) p1.right = false;
    else if (P1_BLOCK.has(code)) p1.block = false;
    else if (P2_LEFT.has(code)) p2.left = false;
    else if (P2_RIGHT.has(code)) p2.right = false;
    else if (P2_BLOCK.has(code)) p2.block = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    for (const f of [p1, p2]) { f.left = false; f.right = false; f.block = false; }
  });
  // Click / tap: confirm on the title / end screens (start / restart). The caller
  // decides what a click means from the coordinates, so the raw point is passed on.
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    actions |= ACTION_CONFIRM;
    if (onConfirm) onConfirm(x, y);
  });

  return {
    /** The held-keys and one-shot presses for this frame; one-shots are consumed. */
    takeInput() {
      const taken = {
        p1: { ...p1 },
        p2: { ...p2 },
      };
      p1.jump = false; p1.punch = false; p1.kick = false; p1.special = false;
      p2.jump = false; p2.punch = false; p2.kick = false; p2.special = false;
      return taken;
    },
    /** The one-shot game-level presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
