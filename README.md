# Ember & Gale — Rooftop Rumble

[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/onewinut220-afk/ember-gale-rumble/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/onewinut220-afk/ember-gale-rumble/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game for the make.fun bounty
**best-two-player-fighting-game-20261129-1200** ($100 pot, top 50 share it).

Bounty: [https://make.fun/bounty/best-two-player-fighting-game-20261129-1200](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

Submission title: **EMBER & GALE — the ember monk and the storm rogue settle
a ten-year debt on the rooftop dojo at dusk: fire against wind, best of three.**

Ten years ago Gale stole the dojo's storm bell. Tonight, on the rooftop at
dusk, Ember takes it back. Two fighters, one roof, best of 3 rounds on a
60-second clock: Ember the ember monk (fireball special, heavy kicks) against
Gale the storm rogue (wind-slash special, fast jabs). Jabs are fast and short,
kicks hit harder and farther, and a full meter buys a special that crosses
the whole roof. Hits stop the action for a frame, blocks eat only chip
damage, KOs play out in slow motion — and the CPU plays Gale when no second
player is around, so the game plays solo too.

Counts: 2 fighters with distinct silhouettes, moves and specials · 1 rooftop
stage at dusk · best-of-3 rounds, 60 seconds each · hit-stop, screen shake,
KO slow-mo, blockstun/hitstun, projectiles that cancel · synthesized WebAudio
(punch thuds, block clicks, fireball whooshes, round bell, KO boom) · 4
staged screenshots of the game's own code.

## How to play

- **P1 (Ember):** `A` / `D` move, `W` jump, `S` block, `F` punch, `G` kick,
  `H` special (fireball, costs meter).
- **P2 (Gale):** `←` / `→` move, `↑` jump, `↓` block, `K` punch, `L` kick,
  `;` special (wind slash, costs meter).
- **Both:** `P` pause, `M` mute, `R` restart the match, `C` toggle the CPU
  opponent for P2 (title screen), `Space` / `Enter` / click to start.
- **Rules:** 100 HP each, first to 2 rounds takes the match. A KO (or the
  higher HP when the clock hits zero) takes the round. Hits build meter;
  blocking blocks only chip damage. Player 2 is the CPU by default, so the
  game plays solo too.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open `game/index.html` in desktop Chrome. The game is plain static files —
no build step, no network request, no assets: all art is drawn in code
(a rooftop dojo at dusk — lanterns, mountains, a pagoda, drifting clouds)
and all sound is synthesized with WebAudio (punch thuds, block clicks,
fireball whooshes, the round bell, the KO boom).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with `buildDossier` from the
vendored `vendor/makefun-game.ts`. Two runs write identical bytes.

## Screenshots

`screenshots/` holds four real renders of the game's own code, staged by
`game/src/shots.js` through the `?shot=` query parameter, captured in
headless Chrome by `scripts/shots.mjs` (which also play-tests the live
game: start, pause and resume, land hits until HP drops, fight until a
round ends with a winner, restart with R):

| File | Scene |
| --- | --- |
| `1-start.jpg` | Cover: Ember's kick lands on Gale — sparks, a big "-9", Gale's health bar depleted |
| `2-play.jpg` | Mid-round: HUD (health bars, round pips, timer, meters), Ember's jab caught on Gale's guard — blue block sparks, big "BLOCK" |
| `3-special.jpg` | Ember's fireball and Gale's wind slash crossing mid-screen |
| `4-ko.jpg` | K.O.! — Gale down, Ember takes the round |

## Verification

- `node scripts/shots.mjs`: all screenshot and play-test checks pass — no
  console errors, no page exceptions, no non-local network requests; all
  four screenshots are 1280×720 and under the 256 KiB cap.
- The fight engine was tuned in pure Node against the real rules (`/tmp`
  tuning runs, not part of the repo): a jabbing autopilot beats the CPU's
  blocks and the round ends with a winner; specials fire and travel.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/dossier.json` plus
  `out/game/` and `out/screenshots/` with no errors.

## Layout

- `main.ts` — the hand-in program
- `serve.ts` — a tiny static server for local play
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged
- `game/index.html` — the page: one canvas, one module script
- `game/src/config.js` — tuning, palette, moves and frame data
- `game/src/random.js` — the seeded random source
- `game/src/world.js` — the fight: fighters, hit resolution, projectiles, CPU AI
- `game/src/render.js` — all canvas art: rooftop, fighters, HUD, screens
- `game/src/input.js` — keyboard (two players) + mouse
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/shots.js` — the four screenshot scenes
- `game/src/main.js` — boot, the fixed-step loop, the five screens
- `scripts/shots.mjs` — the screenshot + play-test driver
- `shots.json` — the four shots the driver takes
- `screenshots/` — the four renders above
- `transcripts/` — the build log of the session that built this

## License

MIT — see `LICENSE`. An original game: its own idea, art, sounds and names.
`vendor/makefun-game.ts` is the competition kit's file, unchanged.
