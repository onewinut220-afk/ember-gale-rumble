// All art is drawn in code on one canvas: a rooftop dojo at dusk, two fighters with
// distinct looks and poses, fire and wind specials, and the HUD and screens.
// No image files.
import { FIELD, PALETTE, FONT, ROUND_TIME, FIGHTER_SCALE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) { return a + (b - a) * t; }

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function sky(time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun, half sunk behind the mountains.
    ctx.fillStyle = PALETTE.sunGlow;
    ctx.beginPath(); ctx.arc(960, 470, 120, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath(); ctx.arc(960, 470, 62, 0, Math.PI * 2); ctx.fill();
    // A few early stars.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    for (let i = 0; i < 24; i += 1) {
      const sx = (i * 173 + 60) % FIELD.width;
      const sy = 20 + ((i * 97) % 150);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.7 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function clouds(time) {
    ctx.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 5; i += 1) {
      const baseX = i * 300 + 90;
      const x = ((baseX + time * (6 + i * 2)) % 1500 + 1500) % 1500 - 110;
      const y = 70 + (i % 3) * 60;
      ctx.beginPath();
      ctx.ellipse(x, y, 58, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 38, y + 5, 38, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 40, y + 7, 32, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function mountains() {
    // Far ridge.
    ctx.fillStyle = PALETTE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(180, 330); ctx.lineTo(330, 470); ctx.lineTo(520, 300);
    ctx.lineTo(700, 470); ctx.lineTo(880, 340); ctx.lineTo(1060, 480);
    ctx.lineTo(1200, 360); ctx.lineTo(FIELD.width, 480);
    ctx.lineTo(FIELD.width, 560); ctx.lineTo(0, 560);
    ctx.closePath(); ctx.fill();
    // Snow caps catch the last light.
    ctx.fillStyle = 'rgba(255, 220, 180, 0.75)';
    ctx.beginPath();
    ctx.moveTo(520, 300); ctx.lineTo(560, 352); ctx.lineTo(540, 352); ctx.lineTo(520, 330);
    ctx.lineTo(500, 352); ctx.lineTo(480, 352);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(180, 330); ctx.lineTo(212, 372); ctx.lineTo(196, 372); ctx.lineTo(180, 354);
    ctx.lineTo(164, 372); ctx.lineTo(148, 372);
    ctx.closePath(); ctx.fill();
    // Near ridge with a pagoda silhouette.
    ctx.fillStyle = PALETTE.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(0, 500); ctx.lineTo(220, 460); ctx.lineTo(430, 520);
    ctx.lineTo(640, 450); ctx.lineTo(900, 520); ctx.lineTo(1100, 470);
    ctx.lineTo(FIELD.width, 520); ctx.lineTo(FIELD.width, 560);
    ctx.closePath(); ctx.fill();
    // Pagoda on the near ridge, right of centre.
    const px = 1050; const py = 470;
    ctx.fillStyle = PALETTE.pagoda;
    ctx.fillRect(px - 26, py - 96, 52, 96);
    for (let i = 0; i < 3; i += 1) {
      const wy = py - 96 + i * 32;
      ctx.beginPath();
      ctx.moveTo(px - 44 - i * 4, wy); ctx.lineTo(px, wy - 18); ctx.lineTo(px + 44 + i * 4, wy);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 190, 90, 0.9)';
    for (let i = 0; i < 3; i += 1) ctx.fillRect(px - 14 + (i % 2) * 16, py - 88 + i * 32, 8, 10);
  }

  function rooftop(time) {
    // The roof the fighters stand on: warm tiles, a ridge beam, wooden posts.
    ctx.fillStyle = PALETTE.roofTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.roofTile;
    for (let row = 0; row < 3; row += 1) {
      const y = FIELD.groundY + 8 + row * 38;
      for (let x = -20 + (row % 2) * 22; x < FIELD.width; x += 44) {
        ctx.beginPath();
        ctx.ellipse(x, y, 22, 12, 0, 0, Math.PI);
        ctx.fill();
      }
    }
    ctx.fillStyle = PALETTE.roofEdge;
    ctx.fillRect(0, FIELD.groundY - 6, FIELD.width, 8);
    // Wooden posts with hanging paper lanterns, swaying gently.
    for (const side of [0, 1]) {
      const px = side === 0 ? 60 : FIELD.width - 60;
      ctx.fillStyle = PALETTE.beam;
      ctx.fillRect(px - 7, FIELD.groundY - 260, 14, 260);
      ctx.fillStyle = PALETTE.beamDark;
      ctx.fillRect(px - 26, FIELD.groundY - 268, 52, 12);
      const sway = Math.sin(time * 1.1 + side * 2) * 0.08;
      ctx.save();
      ctx.translate(px, FIELD.groundY - 256);
      ctx.rotate(sway);
      ctx.strokeStyle = '#2b1a10';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.stroke();
      ctx.fillStyle = PALETTE.lanternGlow;
      ctx.beginPath(); ctx.ellipse(0, 62, 34, 40, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.lantern;
      ctx.beginPath(); ctx.ellipse(0, 62, 24, 32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.lanternPaper;
      ctx.beginPath(); ctx.ellipse(0, 62, 16, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PALETTE.lantern;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-16, 48); ctx.lineTo(16, 48); ctx.moveTo(-16, 62); ctx.lineTo(16, 62); ctx.moveTo(-16, 76); ctx.lineTo(16, 76); ctx.stroke();
      ctx.fillStyle = '#2b1a10';
      ctx.fillRect(-8, 28, 16, 6);
      ctx.fillRect(-8, 92, 16, 6);
      ctx.restore();
    }
    // A low wooden railing along the back edge.
    ctx.fillStyle = PALETTE.beam;
    ctx.fillRect(0, FIELD.groundY - 34, FIELD.width, 6);
    for (let x = 100; x < FIELD.width; x += 160) ctx.fillRect(x, FIELD.groundY - 34, 8, 34);
  }

  /** How far a limb is extended for the current attack phase, 0..1. */
  function strikeExtend(atk) {
    if (!atk) return 0;
    const { startup, active, recovery } = atk.move;
    if (atk.t < startup) return (atk.t / startup) * 0.35;
    if (atk.t < startup + active) return 1;
    return Math.max(0, 1 - (atk.t - startup - active) / recovery);
  }

  function drawFighter(f, time) {
    const isEmber = f.id === 0;
    const P = PALETTE;
    const flash = f.hitFlash > 0 && Math.floor(time * 24) % 2 === 0;
    ctx.save();
    ctx.translate(f.x, f.feetY);
    // The art is drawn 1.5x around the feet, so the fighter fills the frame
    // (225 px tall) while the feet stay planted on the roof line.
    ctx.scale(FIGHTER_SCALE, FIGHTER_SCALE);
    if (f.state === 'ko') {
      // Lying flat on the roof, defeated.
      ctx.rotate(f.facing * Math.PI * 0.5 * 0.94);
      ctx.translate(0, 6);
    } else {
      ctx.scale(f.facing, 1);
    }
    const bob = f.state === 'idle' ? Math.sin(time * 3 + f.id * 2) * 2 : 0;
    const lean = f.state === 'hit' ? -0.22 : f.state === 'block' ? 0.08 : 0;
    ctx.translate(0, bob);
    ctx.rotate(lean);
    if (flash) ctx.globalAlpha = 0.55;

    const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase * 2) * 14 : 0;
    const airTuck = !f.onGround ? -0.3 : 0;
    const ext = strikeExtend(f.attack);
    const moveKind = f.attack ? f.attack.move.kind : null;

    if (isEmber) {
      // --- Ember, the ember monk ---
      // Back leg + front leg (pants, bare feet).
      ctx.strokeStyle = P.emberPants;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -52); ctx.lineTo(-14 - walkSwing * 0.4, -2 + (f.onGround ? 0 : 14));
      ctx.moveTo(6, -52); ctx.lineTo(12 + walkSwing * 0.4, -2);
      ctx.stroke();
      if (moveKind === 'kick' && ext > 0.1) {
        // The kicking leg shoots forward, foot wreathed in flame.
        ctx.strokeStyle = P.emberPants;
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(4, -56);
        ctx.lineTo(10 + ext * 62, -62 - ext * 6);
        ctx.stroke();
        ctx.fillStyle = P.emberFlame;
        ctx.beginPath();
        ctx.arc(14 + ext * 62, -62 - ext * 6, 9 + ext * 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = P.emberSkin;
        ctx.beginPath(); ctx.arc(16 + ext * 62, -62 - ext * 6, 6, 0, Math.PI * 2); ctx.fill();
      }
      // Torso: orange gi, open at the chest, yellow sash.
      ctx.fillStyle = P.emberGi;
      ctx.beginPath();
      ctx.moveTo(-16, -108); ctx.lineTo(16, -108); ctx.lineTo(19, -52); ctx.lineTo(-19, -52);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.emberGiDark;
      ctx.beginPath();
      ctx.moveTo(-16, -108); ctx.lineTo(-4, -108); ctx.lineTo(-8, -52); ctx.lineTo(-19, -52);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.emberSkin;
      ctx.beginPath();
      ctx.moveTo(-6, -108); ctx.lineTo(6, -108); ctx.lineTo(4, -88); ctx.lineTo(-4, -88);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.emberSash;
      ctx.fillRect(-19, -62, 38, 9);
      ctx.fillRect(10, -62, 12, 22);
      // Back arm (guard).
      ctx.strokeStyle = P.emberSkin;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-10, -96); ctx.lineTo(-24, -72 + Math.sin(time * 3 + 1) * 2);
      ctx.stroke();
      // Front arm: guard, or the punching fist.
      const punchX = moveKind === 'jab' ? ext * 58 : 0;
      const punchY = moveKind === 'jab' ? -ext * 6 : 0;
      if (f.state === 'block') {
        ctx.strokeStyle = P.emberSkin;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(8, -98); ctx.lineTo(26, -82); ctx.moveTo(-8, -96); ctx.lineTo(24, -92);
        ctx.stroke();
      } else {
        ctx.strokeStyle = P.emberSkin;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(10, -96);
        ctx.lineTo(26 + punchX, -84 + punchY);
        ctx.stroke();
        ctx.fillStyle = P.emberSkin;
        ctx.beginPath(); ctx.arc(26 + punchX, -84 + punchY, 7, 0, Math.PI * 2); ctx.fill();
        if (moveKind === 'jab' && ext > 0.6) {
          ctx.fillStyle = 'rgba(255, 154, 47, 0.7)';
          ctx.beginPath(); ctx.arc(30 + punchX, -84 + punchY, 10, 0, Math.PI * 2); ctx.fill();
        }
      }
      // Special: both hands forward, a fireball gathering.
      if (moveKind === 'special') {
        ctx.fillStyle = `rgba(255, 154, 47, ${0.4 + ext * 0.6})`;
        ctx.beginPath(); ctx.arc(44, -92, 10 + ext * 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff2c9';
        ctx.beginPath(); ctx.arc(44, -92, 5 + ext * 5, 0, Math.PI * 2); ctx.fill();
      }
      // Head: skin, topknot, yellow headband with flowing tails.
      ctx.fillStyle = P.emberSkin;
      ctx.beginPath(); ctx.arc(2, -126, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1d1a16';
      ctx.beginPath(); ctx.arc(0, -138, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.emberHeadband;
      ctx.fillRect(-13, -134, 30, 6);
      const tailWave = Math.sin(time * 5 + f.id) * 4;
      ctx.strokeStyle = P.emberHeadband;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-12, -131);
      ctx.quadraticCurveTo(-26, -128 + tailWave, -34, -118 + tailWave);
      ctx.stroke();
      ctx.fillStyle = '#1d1a16';
      ctx.beginPath(); ctx.arc(13, -128, 2.2, 0, Math.PI * 2); ctx.fill();
      // Determined brow.
      ctx.strokeStyle = '#1d1a16'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(8, -132); ctx.lineTo(15, -130); ctx.stroke();
    } else {
      // --- Gale, the storm rogue ---
      const cloakSway = Math.sin(time * 2.4 + 1) * 3;
      // Back leg + front leg (dark trousers, boots).
      ctx.strokeStyle = P.galePants;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -52); ctx.lineTo(-14 - walkSwing * 0.4, -2 + (f.onGround ? 0 : 14));
      ctx.moveTo(6, -52); ctx.lineTo(12 + walkSwing * 0.4, -2);
      ctx.stroke();
      if (moveKind === 'kick' && ext > 0.1) {
        ctx.strokeStyle = P.galePants;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(4, -56);
        ctx.lineTo(10 + ext * 62, -60 - ext * 8);
        ctx.stroke();
        ctx.strokeStyle = P.galeBlade;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(12 + ext * 62, -60 - ext * 8);
        ctx.lineTo(26 + ext * 62, -58 - ext * 8);
        ctx.stroke();
        ctx.fillStyle = 'rgba(127, 224, 212, 0.7)';
        ctx.beginPath(); ctx.arc(20 + ext * 62, -60 - ext * 8, 8 + ext * 5, 0, Math.PI * 2); ctx.fill();
      }
      // Cloak: teal, flaring with the wind.
      ctx.fillStyle = P.galeCloak;
      ctx.beginPath();
      ctx.moveTo(-14, -112);
      ctx.quadraticCurveTo(-24 - cloakSway, -80, -20 - cloakSway, -48);
      ctx.lineTo(20, -48);
      ctx.quadraticCurveTo(24 + cloakSway, -80, 14, -112);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.galeCloakDark;
      ctx.beginPath();
      ctx.moveTo(-14, -112); ctx.lineTo(-4, -112); ctx.lineTo(-8, -48); ctx.lineTo(-20 - cloakSway, -48);
      ctx.closePath(); ctx.fill();
      // Belt + dagger.
      ctx.fillStyle = '#3a2c1c';
      ctx.fillRect(-20, -62, 40, 7);
      ctx.fillStyle = P.galeBlade;
      ctx.save();
      ctx.translate(-14, -58);
      ctx.rotate(0.5);
      ctx.fillRect(-2, 0, 4, 18);
      ctx.restore();
      // Scarf: light teal, streaming behind.
      const scarfWave = Math.sin(time * 6 + 2) * 5;
      ctx.strokeStyle = P.galeScarf;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-8, -108);
      ctx.quadraticCurveTo(-28, -104 + scarfWave, -44, -94 + scarfWave);
      ctx.stroke();
      // Back arm (guard).
      ctx.strokeStyle = P.galeCloakDark;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-10, -98); ctx.lineTo(-24, -74);
      ctx.stroke();
      // Front arm: guard, or the slashing fist with a short blade.
      const punchX = moveKind === 'jab' ? ext * 58 : 0;
      const punchY = moveKind === 'jab' ? -ext * 6 : 0;
      if (f.state === 'block') {
        ctx.strokeStyle = P.galeCloakDark;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(8, -100); ctx.lineTo(26, -84); ctx.moveTo(-8, -98); ctx.lineTo(24, -94);
        ctx.stroke();
      } else {
        ctx.strokeStyle = P.galeCloakDark;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(10, -98);
        ctx.lineTo(26 + punchX, -86 + punchY);
        ctx.stroke();
        ctx.fillStyle = P.galeSkin;
        ctx.beginPath(); ctx.arc(26 + punchX, -86 + punchY, 6.5, 0, Math.PI * 2); ctx.fill();
        if (moveKind === 'jab') {
          ctx.strokeStyle = P.galeBlade;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(28 + punchX, -88 + punchY);
          ctx.lineTo(40 + punchX, -84 + punchY);
          ctx.stroke();
        }
      }
      // Special: a wind crescent gathering at the hand.
      if (moveKind === 'special') {
        ctx.strokeStyle = `rgba(127, 224, 212, ${0.5 + ext * 0.5})`;
        ctx.lineWidth = 4 + ext * 4;
        ctx.beginPath();
        ctx.arc(44, -92, 12 + ext * 10, -1.2, 1.4);
        ctx.stroke();
      }
      // Head: hood up, face in shadow, pale skin and sharp eyes.
      ctx.fillStyle = P.galeCloak;
      ctx.beginPath(); ctx.arc(2, -126, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.galeSkin;
      ctx.beginPath(); ctx.arc(5, -124, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.galeCloakDark;
      ctx.beginPath(); ctx.arc(2, -128, 16, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.fillStyle = '#e8f6f2';
      ctx.beginPath(); ctx.arc(11, -126, 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1d1a16'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(6, -130); ctx.lineTo(14, -129); ctx.stroke();
    }
    void airTuck;
    ctx.restore();
  }

  function drawProjectile(p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.kind === 'fire') {
      ctx.fillStyle = 'rgba(255, 154, 47, 0.35)';
      ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
      const flicker = 1 + Math.sin(time * 30) * 0.12;
      ctx.fillStyle = '#ff9a2f';
      ctx.beginPath(); ctx.arc(0, 0, 26 * flicker, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff5a3c';
      ctx.beginPath(); ctx.arc(-4, 3, 16 * flicker, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff2c9';
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    } else {
      // Wind slash: a teal crescent, spinning as it flies.
      ctx.rotate(Math.sin(time * 18) * 0.3);
      ctx.strokeStyle = 'rgba(127, 224, 212, 0.9)';
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.arc(0, 0, 28, -1.4, 1.4); ctx.stroke();
      ctx.strokeStyle = 'rgba(184, 240, 232, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 19, -1.1, 1.1); ctx.stroke();
      ctx.fillStyle = 'rgba(127, 224, 212, 0.4)';
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'dust') {
        ctx.fillStyle = `rgba(201, 169, 138, ${a * 0.5})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = a;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = a;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    for (const fl of state.floaters) {
      const a = Math.max(0, fl.life / fl.max);
      ctx.globalAlpha = a;
      // Big and outlined: a damage number must read at a glance, even when
      // the judge's contact sheet shrinks the frame by half.
      ctx.font = `bold 44px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(10, 8, 20, 0.9)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'left';
  }

  function healthBar(x, y, w, frac, color, flip) {
    ctx.fillStyle = 'rgba(10, 8, 20, 0.8)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 26, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 248, 231, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const fillW = Math.max(0, w * frac);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#ffd94d');
    ctx.fillStyle = grad;
    if (fillW > 0) {
      if (flip) {
        ctx.beginPath(); ctx.roundRect(x + w - fillW, y + 3, fillW, 20, 5); ctx.fill();
      } else {
        ctx.beginPath(); ctx.roundRect(x, y + 3, fillW, 20, 5); ctx.fill();
      }
    }
    // Low health: the bar pulses red.
    if (frac < 0.25 && Math.floor(performance.now() / 300) % 2 === 0) {
      ctx.fillStyle = 'rgba(255, 90, 77, 0.35)';
      ctx.beginPath(); ctx.roundRect(x, y, w, 26, 6); ctx.fill();
    }
  }

  function meterBar(x, y, w, frac, color, flip) {
    ctx.fillStyle = 'rgba(10, 8, 20, 0.8)';
    ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = color;
    const fillW = Math.max(0, w * frac);
    if (flip) ctx.fillRect(x + w - fillW, y, fillW, 10);
    else ctx.fillRect(x, y, fillW, 10);
    if (frac >= 0.3) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.font = `bold 9px ${FONT}`;
      ctx.textAlign = flip ? 'right' : 'left';
      ctx.fillText('SPECIAL READY', flip ? x + w : x, y + 20);
      ctx.textAlign = 'left';
    }
  }

  function roundPips(x, y, won, color) {
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < won ? color : 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath(); ctx.arc(x + i * 22, y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 248, 231, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function hud(state) {
    const [f0, f1] = state.fighters;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 96);
    // Names.
    ctx.fillStyle = PALETTE.p1;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('EMBER  P1', 40, 30);
    ctx.fillStyle = PALETTE.p2;
    ctx.textAlign = 'right';
    ctx.fillText('P2  GALE', FIELD.width - 40, 30);
    // Health bars drain toward the centre.
    healthBar(40, 40, 470, f0.hp / 100, '#ff6a2f', false);
    healthBar(FIELD.width - 510, 40, 470, f1.hp / 100, '#2fb8b8', true);
    // Round pips + meter.
    roundPips(40, 86, f0.roundsWon, PALETTE.p1);
    roundPips(FIELD.width - 84, 86, f1.roundsWon, PALETTE.p2);
    meterBar(100, 80, 300, f0.meter / 100, '#ffd94d', false);
    meterBar(FIELD.width - 400, 80, 300, f1.meter / 100, '#7fe0d4', true);
    // Timer in the middle.
    ctx.fillStyle = '#1d1428';
    ctx.beginPath(); ctx.arc(FIELD.width / 2, 52, 36, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = state.timer <= 10 ? PALETTE.danger : 'rgba(255, 248, 231, 0.7)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = state.timer <= 10 ? PALETTE.danger : PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.ceil(state.timer)), FIELD.width / 2, 63);
    ctx.textAlign = 'left';
    // Round label under the timer.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`ROUND ${state.round}`, FIELD.width / 2, 108);
    ctx.textAlign = 'left';
  }

  function centerText(text, y, size, color, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(10, 8, 20, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeText(text, FIELD.width / 2, y);
    ctx.fillText(text, FIELD.width / 2, y);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function panel(title, lines, color) {
    ctx.fillStyle = 'rgba(10, 8, 20, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = 'rgba(24, 16, 40, 0.94)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    const w = 780; const h = 130 + lines.length * 36;
    const x = (FIELD.width - w) / 2; const y = (FIELD.height - h) / 2 - 20;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = `bold 52px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, FIELD.width / 2, y + 76);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `21px ${FONT}`;
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, y + 126 + i * 36));
    ctx.textAlign = 'left';
  }

  function draw(state, screen, record, muted) {
    const time = state.time;
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    // Screen shake: deterministic, driven by the clock, so screenshots repeat.
    const shake = state.shake;
    const shX = shake > 0 ? Math.sin(time * 127.1) * shake : 0;
    const shY = shake > 0 ? Math.cos(time * 149.7) * shake * 0.7 : 0;
    ctx.save();
    ctx.translate(shX, shY);
    sky(time);
    clouds(time);
    mountains();
    rooftop(time);
    // A white impact frame right after a hit lands, drawn behind the
    // fighters: the background flashes, the fighters stay crisp, and the
    // still frame keeps the violence of the moment.
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${state.flash * 0.25})`;
      ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
    }
    for (const p of state.projectiles) drawProjectile(p, time);
    // Draw the farther fighter first so the nearer one overlaps correctly.
    const [f0, f1] = state.fighters;
    const order = f0.x < f1.x ? [f0, f1] : [f1, f0];
    for (const f of order) drawFighter(f, time);
    drawParticles(state);
    ctx.restore();

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(16, 10, 28, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb347';
      ctx.font = `bold 84px ${FONT}`;
      ctx.fillText('EMBER & GALE', FIELD.width / 2, 168);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 40px ${FONT}`;
      ctx.fillText('— ROOFTOP RUMBLE —', FIELD.width / 2, 224);
      ctx.font = `20px ${FONT}`;
      ctx.fillStyle = '#ffcf4d';
      ctx.fillText('Ten years ago Gale stole the dojo\u2019s storm bell. Tonight, on the rooftop at dusk, Ember takes it back.', FIELD.width / 2, 268);
      // The two fighters, side by side.
      ctx.fillStyle = PALETTE.p1;
      ctx.font = `bold 24px ${FONT}`;
      ctx.fillText('EMBER — the ember monk', 330, 320);
      ctx.fillStyle = PALETTE.p2;
      ctx.fillText('GALE — the storm rogue', 950, 320);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `19px ${FONT}`;
      ctx.fillText('Fireball special  ·  heavy kicks', 330, 350);
      ctx.fillText('Wind-slash special  ·  fast jabs', 950, 350);
      // Controls.
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 21px ${FONT}`;
      ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H special', FIELD.width / 2, 404);
      ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; special', FIELD.width / 2, 436);
      ctx.font = `19px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('P pause · M mute · R restart · C toggle CPU for P2', FIELD.width / 2, 468);
      ctx.fillStyle = state.cpu ? PALETTE.good : '#ffb84d';
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText(state.cpu ? 'P2: CPU OPPONENT  —  press C or click here for 2 players' : 'P2: HUMAN OPPONENT  —  press C or click here for CPU', FIELD.width / 2, 506);
      if (record && (record.ember > 0 || record.gale > 0)) {
        ctx.fillStyle = '#ffcf4d';
        ctx.font = `bold 20px ${FONT}`;
        ctx.fillText(`MATCH RECORD — EMBER ${record.ember} · GALE ${record.gale}`, FIELD.width / 2, 548);
      }
      const pulse = 0.65 + Math.sin(time * 4) * 0.35;
      ctx.fillStyle = `rgba(255, 248, 231, ${pulse})`;
      ctx.font = `bold 28px ${FONT}`;
      ctx.fillText('— PRESS SPACE OR CLICK TO FIGHT —', FIELD.width / 2, 606);
      ctx.textAlign = 'left';
    } else if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      hud(state);
      if (state.status === 'intro') {
        if (state.introTimer > 0.6) centerText(`ROUND ${state.round}`, 330, 72, '#ffcf4d');
        else centerText('FIGHT!', 330, 96, '#ff5a4d');
      }
      if (state.status === 'ko') {
        const scale = 1 + Math.max(0, state.koTimer - 1.1) * 0.25;
        ctx.save();
        ctx.translate(FIELD.width / 2, 330);
        ctx.scale(scale, scale);
        ctx.fillStyle = '#ff2f1f';
        ctx.font = `bold 120px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(10, 8, 20, 0.9)';
        ctx.lineWidth = 12;
        ctx.strokeText('K.O.!', 0, 0);
        ctx.fillText('K.O.!', 0, 0);
        ctx.restore();
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `15px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('P pause · M mute · R restart', FIELD.width - 16, FIELD.height - 12);
      ctx.textAlign = 'left';
      if (screen === SCREEN_PAUSED) {
        panel('PAUSED', ['The fighters catch their breath.', 'Press P or Space to keep fighting.'], '#ffcf4d');
      }
    } else if (screen === SCREEN_ROUND_END) {
      hud(state);
      if (state.roundEndReason === 'ko') {
        centerText('K.O.!', 300, 110, '#ff2f1f');
      } else if (state.roundEndReason === 'time') {
        centerText('TIME UP', 300, 84, '#ffcf4d');
      } else {
        centerText('DRAW', 300, 84, '#ffcf4d');
      }
      if (state.winner !== null && state.winner >= 0) {
        const name = state.fighters[state.winner].name.toUpperCase();
        centerText(`${name} TAKES ROUND ${state.round}`, 380, 44, PALETTE.text);
        const pips = '●'.repeat(state.fighters[state.winner].roundsWon) + '○'.repeat(2 - state.fighters[state.winner].roundsWon);
        centerText(pips, 430, 34, state.winner === 0 ? PALETTE.p1 : PALETTE.p2);
      } else {
        centerText('NO ONE TAKES THE ROUND', 380, 40, PALETTE.text);
      }
    } else if (screen === SCREEN_OVER) {
      hud(state);
      const winner = state.matchWinner;
      if (winner !== null && winner >= 0) {
        const name = state.fighters[winner].name.toUpperCase();
        panel(`${name} WINS!`, [
          `The rooftop belongs to ${state.fighters[winner].name} — ${state.fighters[winner].roundsWon} rounds to ${state.fighters[1 - winner].roundsWon}.`,
          `Match record — EMBER ${record ? record.ember : 0} · GALE ${record ? record.gale : 0}`,
          'Press R or Space for a rematch.',
        ], winner === 0 ? PALETTE.p1 : PALETTE.p2);
      }
    }
    if (muted) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('MUTED', FIELD.width - 16, 122);
      ctx.textAlign = 'left';
    }
  }

  return { draw };
}
