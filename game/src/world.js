// Ember & Gale — Rooftop Rumble: the fight itself. Two fighters on a rooftop, best of 3
// rounds, 60-second clock. Jab (short), kick (mid), special projectile (long, costs
// meter). Hitstun, blockstun, knockback, hit-stop, KO slow motion, and a CPU brain
// for player 2 so the game plays solo and can be play-tested headlessly.
import {
  FIELD, STEP, ROUND_TIME, ROUNDS_TO_WIN, STAGE_MIN_X, STAGE_MAX_X,
  FIGHTER, FIGHTER_SCALE, MOVE_JAB, MOVE_KICK, MOVE_SPECIAL, PROJECTILE,
  KO_SLOWMO, ROUND_END_TIME, INTRO_TIME,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_SPECIAL = 4;
export const EVENT_KO = 8;
export const EVENT_ROUND = 16;
export const EVENT_MATCH = 32;
export const EVENT_JUMP = 64;
export const EVENT_FIGHT = 128;

const MOVES = { jab: MOVE_JAB, kick: MOVE_KICK, special: MOVE_SPECIAL };

function makeFighter(id, name) {
  return {
    id, name,
    x: 0, feetY: FIELD.groundY, vy: 0, onGround: true,
    facing: id === 0 ? 1 : -1,
    hp: FIGHTER.hp, meter: 0, roundsWon: 0,
    state: 'idle', // idle | walk | jump | attack | hit | block | ko | win
    stateT: 0, stunT: 0, stunned: false,
    attack: null, // { move, t, hasHit, fired }
    blocking: false,
    specialCooldown: 0,
    hitFlash: 0,
    walkPhase: 0,
    aiT: 0, aiAction: 'idle', aiHold: 0, aiAttack: null,
  };
}

export function createWorld(random, options = {}) {
  const state = {
    status: 'intro', // intro | fight | ko | roundEnd | matchEnd
    round: 1,
    timer: ROUND_TIME,
    time: 0,
    introTimer: INTRO_TIME,
    koTimer: 0,
    roundEndTimer: 0,
    winner: null, // fighter index, or -1 for a draw
    matchWinner: null,
    roundEndReason: null, // 'ko' | 'time' | 'draw'
    fighters: [makeFighter(0, 'Ember'), makeFighter(1, 'Gale')],
    projectiles: [],
    particles: [],
    floaters: [],
    shake: 0,
    flash: 0, // white impact frame after a hit lands, 1 -> 0
    hitStop: 0,
    cpu: options.cpu !== false,
    attract: false,
  };

  function resetRound() {
    for (const f of state.fighters) {
      f.x = f.id === 0 ? 420 : 860;
      f.feetY = FIELD.groundY;
      f.vy = 0;
      f.onGround = true;
      f.facing = f.id === 0 ? 1 : -1;
      f.hp = FIGHTER.hp;
      f.meter = 0;
      f.state = 'idle';
      f.stateT = 0;
      f.stunT = 0;
      f.stunned = false;
      f.attack = null;
      f.blocking = false;
      f.specialCooldown = 0;
      f.hitFlash = 0;
      f.walkPhase = 0;
      f.aiT = 0;
      f.aiAction = 'idle';
      f.aiHold = 0;
      f.aiAttack = null;
    }
    state.timer = ROUND_TIME;
    state.introTimer = INTRO_TIME;
    state.koTimer = 0;
    state.roundEndTimer = 0;
    state.winner = null;
    state.roundEndReason = null;
    state.projectiles.length = 0;
    state.particles.length = 0;
    state.floaters.length = 0;
    state.shake = 0;
    state.flash = 0;
    state.hitStop = 0;
    state.status = 'intro';
  }

  function resetMatch() {
    state.round = 1;
    state.matchWinner = null;
    for (const f of state.fighters) f.roundsWon = 0;
    resetRound();
  }

  function reset() {
    resetMatch();
  }

  function addParticles(list) {
    for (const p of list) state.particles.push(p);
    if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
  }

  function hitSpark(x, y, color, n, speed) {
    const list = [];
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      list.push({
        kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        life: 0.25 + random() * 0.25, max: 0.5, size: 3 + random() * 4, color,
      });
    }
    addParticles(list);
  }

  function burst(x, y, color, n) {
    const list = [];
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const v = 120 + random() * 260;
      list.push({
        kind: 'ember', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120,
        life: 0.5 + random() * 0.5, max: 1, size: 4 + random() * 6, color,
      });
    }
    addParticles(list);
  }

  function floater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 0.8, max: 0.8 });
    if (state.floaters.length > 12) state.floaters.shift();
  }

  function spawnProjectile(fighter) {
    const dir = fighter.facing;
    state.projectiles.push({
      owner: fighter.id,
      kind: fighter.id === 0 ? 'fire' : 'wind',
      x: fighter.x + dir * 55,
      y: fighter.feetY - 140,
      vx: dir * PROJECTILE.speed,
      life: PROJECTILE.life,
      radius: PROJECTILE.radius,
    });
  }

  function startAttack(fighter, kind) {
    const move = MOVES[kind];
    if (!move) return false;
    if (kind === 'special') {
      if (fighter.meter < FIGHTER.specialCost || fighter.specialCooldown > 0) return false;
      fighter.meter -= FIGHTER.specialCost;
      fighter.specialCooldown = FIGHTER.specialCooldown;
    }
    fighter.state = 'attack';
    fighter.stateT = 0;
    fighter.attack = { move, t: 0, hasHit: false, fired: false };
    fighter.blocking = false;
    return true;
  }

  function applyHit(attacker, defender, move, blocked) {
    const dmg = blocked ? 1 : move.dmg;
    defender.hp = Math.max(0, defender.hp - dmg);
    const dir = Math.sign(defender.x - attacker.x) || attacker.facing;
    const stun = blocked ? move.blockstun : move.hitstun;
    defender.state = blocked ? 'block' : 'hit';
    defender.stateT = 0;
    defender.stunT = stun;
    defender.stunned = true;
    defender.attack = null;
    defender.blocking = blocked;
    defender.hitFlash = blocked ? 0.08 : 0.18;
    defender.x += dir * (blocked ? move.knockback * 0.25 : move.knockback) * 0.12;
    defender.vy = 0;
    if (!blocked) {
      defender.x += dir * move.knockback * 0.06;
      attacker.meter = Math.min(FIGHTER.meterMax, attacker.meter + 10);
      defender.meter = Math.min(FIGHTER.meterMax, defender.meter + 5);
    } else {
      defender.meter = Math.min(FIGHTER.meterMax, defender.meter + 3);
    }
    // Hit sparks land at the drawn fighter's chest (the art is FIGHTER_SCALE
    // times the simulation body), and they are big: a still screenshot has
    // to show the hit, not just its aftermath.
    const hx = defender.x - dir * 24;
    const hy = defender.feetY - Math.round(105 * FIGHTER_SCALE);
    if (blocked) {
      hitSpark(hx, hy, '#9fd8ff', 16, 300);
      floater(hx, hy - 20, 'BLOCK', '#9fd8ff');
    } else {
      hitSpark(hx, hy, '#ffe066', 30, 540);
      burst(hx, hy, attacker.id === 0 ? '#ff9a2f' : '#3cc8c8', 18);
      floater(hx, hy - 24, `-${dmg}`, '#ff5a4d');
      state.shake = Math.max(state.shake, move.kind === 'kick' ? 9 : 5);
      state.flash = 1;
      state.hitStop = move.kind === 'kick' ? 0.08 : 0.05;
    }
    return dmg;
  }

  /** Resolve one attack's active frames against the other fighter. Returns EVENT bits. */
  function resolveAttack(attacker, defender) {
    const atk = attacker.attack;
    if (!atk || atk.hasHit) return 0;
    const move = atk.move;
    if (atk.t < move.startup || atk.t >= move.startup + move.active) return 0;
    const dir = attacker.facing;
    const front = attacker.x + dir * (FIGHTER.width / 2);
    const reach = front + dir * move.range;
    const dFront = defender.x - dir * (FIGHTER.width / 2);
    const dBack = defender.x + dir * (FIGHTER.width / 2);
    const inRange = dir > 0 ? (reach >= dFront && front <= dBack) : (reach <= dFront && front >= dBack);
    const vertical = Math.abs(attacker.feetY - defender.feetY) < 120;
    if (!inRange || !vertical) return 0;
    atk.hasHit = true;
    const defenderFacesAttacker = Math.sign(attacker.x - defender.x) === defender.facing;
    const blocked = defender.blocking && defender.onGround && defenderFacesAttacker && defender.state !== 'hit';
    applyHit(attacker, defender, move, blocked);
    attacker.x -= dir * move.pushback * 0.12;
    return blocked ? EVENT_BLOCK : EVENT_HIT;
  }

  function checkKo() {
    if (state.status !== 'fight') return 0;
    const [f0, f1] = state.fighters;
    const loser = f0.hp <= 0 ? f0 : f1.hp <= 0 ? f1 : null;
    if (!loser) return 0;
    const winner = loser === f0 ? f1 : f0;
    loser.state = 'ko';
    loser.stateT = 0;
    loser.attack = null;
    winner.state = 'win';
    winner.stateT = 0;
    winner.attack = null;
    state.status = 'ko';
    state.koTimer = KO_SLOWMO;
    state.shake = 14;
    burst(loser.x, loser.feetY - 120, '#ff5a4d', 36);
    hitSpark(loser.x, loser.feetY - 150, '#ffe066', 30, 560);
    // The winner is decided now (rounds counted at round end), but the banner needs it.
    state.winner = winner.id;
    state.roundEndReason = 'ko';
    return EVENT_KO;
  }

  /** The CPU brain for player 2: returns this step's input for fighter 1. */
  function aiInput(me, foe) {
    const input = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
    me.aiT -= STEP;
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const away = foe.x > me.x ? 'left' : 'right';
    if (me.aiT <= 0) {
      const roll = random();
      if (dist > 320) {
        if (roll < 0.18 && me.meter >= FIGHTER.specialCost && me.specialCooldown <= 0) { me.aiAction = 'special'; me.aiHold = 0.1; }
        else if (roll < 0.3) { me.aiAction = 'jumpToward'; me.aiHold = 0.5; }
        else { me.aiAction = 'approach'; me.aiHold = 0.35 + random() * 0.3; }
      } else if (dist > 130) {
        if (roll < 0.2 && me.meter >= FIGHTER.specialCost && me.specialCooldown <= 0) { me.aiAction = 'special'; me.aiHold = 0.1; }
        else if (roll < 0.62) { me.aiAction = 'approach'; me.aiHold = 0.3 + random() * 0.25; }
        else if (roll < 0.78) { me.aiAction = 'block'; me.aiHold = 0.3 + random() * 0.3; }
        else { me.aiAction = 'jumpToward'; me.aiHold = 0.5; }
      } else {
        if (roll < 0.34) { me.aiAction = 'jab'; me.aiHold = 0.1; }
        else if (roll < 0.58) { me.aiAction = 'kick'; me.aiHold = 0.1; }
        else if (roll < 0.72) { me.aiAction = 'block'; me.aiHold = 0.35 + random() * 0.3; }
        else if (roll < 0.82) { me.aiAction = 'retreat'; me.aiHold = 0.3; }
        else if (roll < 0.92 && me.meter >= FIGHTER.specialCost && me.specialCooldown <= 0) { me.aiAction = 'special'; me.aiHold = 0.1; }
        else { me.aiAction = 'approach'; me.aiHold = 0.25; }
      }
      me.aiT = me.aiHold;
      me.aiAttack = null;
      if (me.aiAction === 'jab') me.aiAttack = 'punch';
      else if (me.aiAction === 'kick') me.aiAttack = 'kick';
      else if (me.aiAction === 'special') me.aiAttack = 'special';
    }
    if (me.aiAction === 'approach' || me.aiAction === 'jumpToward') input[toward] = true;
    if (me.aiAction === 'retreat') input[away] = true;
    if (me.aiAction === 'block') input.block = true;
    if (me.aiAction === 'jumpToward') input.jump = me.onGround;
    if (me.aiAttack) {
      input[me.aiAttack] = true;
      me.aiAttack = null;
    }
    return input;
  }

  function stepFighter(fighter, foe, input, dt) {
    const f = fighter;
    if (f.state === 'ko' || f.state === 'win') {
      f.stateT += dt;
      return 0;
    }
    if (f.hitFlash > 0) f.hitFlash -= dt;
    if (f.specialCooldown > 0) f.specialCooldown -= dt;
    f.walkPhase += dt * 6;

    // Attack in progress.
    if (f.state === 'attack' && f.attack) {
      const atk = f.attack;
      atk.t += dt;
      const move = atk.move;
      if (move.kind === 'special' && !atk.fired && atk.t >= move.startup) {
        atk.fired = true;
        spawnProjectile(f);
      }
      if (atk.t >= move.startup + move.active + move.recovery) {
        f.state = 'idle';
        f.stateT = 0;
        f.attack = null;
      }
      return 0;
    }
    // Stun: hit or block recovery. Held block is not a stun — it lasts while held.
    if (f.state === 'hit' || (f.state === 'block' && f.stunned)) {
      f.stateT += dt;
      if (f.stateT >= f.stunT) {
        f.state = 'idle';
        f.stateT = 0;
        f.blocking = false;
        f.stunned = false;
      }
      return 0;
    }

    // Face the opponent while standing.
    if (f.onGround) f.facing = foe.x >= f.x ? 1 : -1;

    // Block: held, on the ground, not attacking.
    f.blocking = Boolean(input.block && f.onGround);
    if (f.blocking) {
      f.state = 'block';
      f.stateT = 0;
      return 0;
    }
    if (f.state === 'block') { f.state = 'idle'; f.stateT = 0; }

    // Jump.
    let events = 0;
    if (input.jump && f.onGround) {
      f.vy = -FIGHTER.jumpVelocity;
      f.onGround = false;
      f.state = 'jump';
      events |= EVENT_JUMP;
    }

    // Walk.
    let vx = 0;
    if (input.left) vx -= FIGHTER.walkSpeed;
    if (input.right) vx += FIGHTER.walkSpeed;
    f.x += vx * dt;
    if (vx !== 0 && f.onGround) f.state = 'walk';
    else if (f.onGround && f.state !== 'jump') f.state = 'idle';

    // Attacks (ground only).
    if (f.onGround) {
      if (input.special) {
        if (startAttack(f, 'special')) events |= EVENT_SPECIAL;
      } else if (input.kick) {
        startAttack(f, 'kick');
      } else if (input.punch) {
        startAttack(f, 'jab');
      }
    }
    return events;
  }

  function stepPhysics(dt) {
    for (const f of state.fighters) {
      if (f.state === 'ko') continue;
      if (!f.onGround) {
        f.vy += FIGHTER.gravity * dt;
        f.feetY += f.vy * dt;
        if (f.feetY >= FIELD.groundY) {
          f.feetY = FIELD.groundY;
          f.vy = 0;
          f.onGround = true;
          if (f.state === 'jump') f.state = 'idle';
          // Landing kicks up a visible dust burst, not a single puff.
          const dust = [];
          for (let i = 0; i < 5; i += 1) {
            dust.push({
              kind: 'dust', x: f.x + (random() - 0.5) * 60, y: FIELD.groundY,
              vx: (random() - 0.5) * 120, vy: -20 - random() * 40,
              life: 0.3 + random() * 0.2, max: 0.5, size: 8 + random() * 6, color: '#c9a98a',
            });
          }
          addParticles(dust);
        }
      }
      f.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, f.x));
    }
    // Bodies cannot pass through each other.
    const [f0, f1] = state.fighters;
    const minGap = FIGHTER.width * 0.9;
    const dx = f1.x - f0.x;
    if (Math.abs(dx) < minGap && Math.abs(f0.feetY - f1.feetY) < 120) {
      const push = (minGap - Math.abs(dx)) / 2;
      const dir = dx >= 0 ? 1 : -1;
      if (f0.state !== 'ko') f0.x = Math.max(STAGE_MIN_X, f0.x - push * dir);
      if (f1.state !== 'ko') f1.x = Math.min(STAGE_MAX_X, f1.x + push * dir);
    }
  }

  function stepProjectiles(dt) {
    let events = 0;
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      const p = state.projectiles[i];
      // A projectile cancelled by another one this same step is already gone.
      if (!p) continue;
      p.x += p.vx * dt;
      p.life -= dt;
      // Fire leaves embers, wind leaves streaks — bigger now, so the
      // projectile's path reads in a still frame.
      addParticles([{
        kind: p.kind === 'fire' ? 'ember' : 'spark',
        x: p.x - Math.sign(p.vx) * 14, y: p.y + (random() - 0.5) * 20,
        vx: -Math.sign(p.vx) * 40, vy: (random() - 0.5) * 40,
        life: 0.3, max: 0.3, size: 6 + random() * 6,
        color: p.kind === 'fire' ? '#ff9a2f' : '#7fe0d4',
      }]);
      const target = state.fighters[p.owner === 0 ? 1 : 0];
      const hitX = Math.abs(p.x - target.x) < FIGHTER.width / 2 + p.radius;
      const hitY = Math.abs(p.y - (target.feetY - 90)) < 90;
      if (target.state !== 'ko' && hitX && hitY) {
        const blocked = target.blocking && target.onGround && Math.sign(p.vx) !== target.facing;
        applyHit(state.fighters[p.owner], target, MOVE_SPECIAL, blocked);
        events |= blocked ? EVENT_BLOCK : EVENT_HIT;
        state.projectiles.splice(i, 1);
        events |= checkKo();
        continue;
      }
      // Projectiles cancel each other out. Splicing both shifts the indices,
      // so the rest of this iteration must not touch the list again.
      let cancelled = false;
      for (let j = state.projectiles.length - 1; j >= 0; j -= 1) {
        if (j === i) continue;
        const q = state.projectiles[j];
        if (!q) continue;
        if (q.owner !== p.owner && Math.abs(q.x - p.x) < 46 && Math.abs(q.y - p.y) < 56) {
          burst((p.x + q.x) / 2, (p.y + q.y) / 2, '#ffe066', 14);
          state.projectiles.splice(Math.max(i, j), 1);
          state.projectiles.splice(Math.min(i, j), 1);
          cancelled = true;
          break;
        }
      }
      if (cancelled) continue;
      if (p.life <= 0 || p.x < 20 || p.x > FIELD.width - 20) {
        if (p.life > 0 && (p.x < 20 || p.x > FIELD.width - 20)) {
          burst(p.x, p.y, p.kind === 'fire' ? '#ff9a2f' : '#7fe0d4', 6);
        }
        state.projectiles.splice(i, 1);
      }
    }
    return events;
  }

  function stepParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'ember' ? 160 : 60) * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const fl = state.floaters[i];
      fl.y -= 55 * dt;
      fl.life -= dt;
      if (fl.life <= 0) state.floaters.splice(i, 1);
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 34);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 3.5);
  }

  /**
   * Advance the world one fixed step. `inputs` is { p1, p2 } per input.js.
   * `attract` runs the scenery with no fight (title screen). `realDt` is the
   * unscaled step for the KO / round-end timers (the main loop slows `dt`
   * during KO slow motion but the timers must still run in real time).
   * Returns a bitmask of EVENT_*.
   */
  function step(dt, inputs, attract, realDt = dt) {
    let events = 0;
    state.time += dt;
    if (attract) {
      for (const f of state.fighters) {
        f.walkPhase += dt * 6;
        f.state = 'idle';
        f.x = f.id === 0 ? 480 : 800;
        f.feetY = FIELD.groundY;
        f.facing = f.id === 0 ? 1 : -1;
      }
      stepParticles(dt);
      return 0;
    }

    if (state.status === 'intro') {
      state.introTimer -= realDt;
      for (const f of state.fighters) f.walkPhase += dt * 6;
      stepParticles(dt);
      if (state.introTimer <= 0) {
        state.status = 'fight';
        events |= EVENT_FIGHT;
      }
      return events;
    }

    if (state.status === 'ko') {
      state.koTimer -= realDt;
      stepParticles(dt);
      for (const f of state.fighters) f.stateT += dt;
      if (state.koTimer <= 0) {
        // Count the round now that the slow motion has played out.
        const winner = state.winner;
        if (winner >= 0) {
          state.fighters[winner].roundsWon += 1;
          if (state.fighters[winner].roundsWon >= ROUNDS_TO_WIN) state.matchWinner = winner;
        }
        state.status = 'roundEnd';
        state.roundEndTimer = ROUND_END_TIME;
        events |= EVENT_ROUND;
      }
      return events;
    }

    if (state.status === 'roundEnd') {
      state.roundEndTimer -= realDt;
      stepParticles(dt);
      for (const f of state.fighters) f.stateT += dt;
      if (state.roundEndTimer <= 0) {
        if (state.matchWinner !== null) {
          state.status = 'matchEnd';
          events |= EVENT_MATCH;
        } else {
          state.round += 1;
          resetRound();
        }
      }
      return events;
    }

    if (state.status === 'matchEnd') {
      stepParticles(dt);
      return 0;
    }

    // status === 'fight'
    if (state.hitStop > 0) {
      state.hitStop -= dt;
      return events;
    }
    state.timer -= dt;
    if (state.timer <= 0) {
      state.timer = 0;
      const [f0, f1] = state.fighters;
      if (f0.hp === f1.hp) {
        state.winner = -1;
        state.roundEndReason = 'draw';
        state.status = 'roundEnd';
        state.roundEndTimer = ROUND_END_TIME;
        events |= EVENT_ROUND;
      } else {
        const winner = f0.hp > f1.hp ? f0 : f1;
        const loser = winner === f0 ? f1 : f0;
        loser.state = 'ko';
        winner.state = 'win';
        state.winner = winner.id;
        state.roundEndReason = 'time';
        if (winner.roundsWon + 1 >= ROUNDS_TO_WIN) state.matchWinner = winner.id;
        winner.roundsWon += 1;
        state.status = 'roundEnd';
        state.roundEndTimer = ROUND_END_TIME;
        events |= EVENT_ROUND;
      }
      return events;
    }

    const in1 = state.cpu ? aiInput(state.fighters[1], state.fighters[0]) : inputs.p2;
    events |= stepFighter(state.fighters[0], state.fighters[1], inputs.p1, dt);
    events |= stepFighter(state.fighters[1], state.fighters[0], in1, dt);
    events |= resolveAttack(state.fighters[0], state.fighters[1]);
    events |= resolveAttack(state.fighters[1], state.fighters[0]);
    stepPhysics(dt);
    events |= stepProjectiles(dt);
    stepParticles(dt);
    events |= checkKo();
    return events;
  }

  reset();
  return { state, reset, resetMatch, resetRound, step, startAttack };
}
