# Ember & Gale — Rooftop Rumble: polish plan

Written 2026-11-29 ~22:00, after hetian said "先不交了吧，等你沉淀沉淀，好好打磨一下作品".
Status: repo https://github.com/onewinut220-afk/ember-gale-rumble exists (HEAD
21cbbdc2), NOT submitted yet. No transcripts bundle yet — bundle needs hetian's
"可以跑" confirmation, and submission needs his wallet signature.

Deadlines (verify on the submission page before acting):
- Round 1 closes **2026-11-30 02:00 Beijing** (per the submission page; the
  bounty page text itself only states the final deadline).
- Final deadline **2026-11-30 20:00 Beijing** (2026-11-30T12:00:00Z).
- Last submission before the deadline is the final entry (max 10/day, 20 total),
  so we CAN submit a polished v1 early and a better v2 later.

## Why we rank low — the evidence

- Gobble Dash: rank 1260/2015, judge value 443360 (44.3% win rate). Not dead
  last — middle-lower. Skyline Courier: 6817/8877, 36.6% — bottom quartile.
- The judge never plays the game. It sees a contact sheet (cover large on top,
  the other 3 small beneath) plus a ~1,536-token source outline; the sheet
  takes most of the tokens. Criteria, most important first (competition.yaml):
  1) a complete 2P fighting game visible in screenshots, 2) fun/depth,
  3) feel/polish, 4) look/originality, 5) source structure.
- What the winners do (turkey top 10 + flight top 10, from the API):
  - **A story in the title itself**: "DINNER AT FOUR — Pecan the turkey flees
    Thistledown Farm before the 4 o'clock roast: a farmer whose mood you can
    read, Molasses the bloodhound on your scent…". Named characters with
    personality, stakes, a world. Our titles sell mechanics ("best of 3,
    60 seconds").
  - **Breadth the judge can count**: 5 stages, 9–15 dangers, 3 pursuers,
    hiding/decoys/perks, 3 modes, achievements; flight winners: 7–25
    sorties, 3–4 aircraft, upgrades/refits, career/season, damage systems.
    Our games are one mode, one stage, minimal counts.
  - **Same handles recur at the top** (quick-lark-12, gentle-badger-68,
    pantaran, irvan-motion): experienced entrants reusing rich templates.
    We rebuild from the starter each time — that is the structural gap.
- What is wrong with OUR screenshots (looked at all four):
  - Fighters are ~150 px tall in a 1280×720 frame; ~60% of every frame is
    empty purple sky + flat triangle mountains + grey blob clouds. On the
    judge's small contact-sheet cells the fighters shrink to ~30 px.
  - The cover (1-start.jpg, the biggest image the judge sees) is mostly
    text; the two fighters are tiny and half-hidden behind the text block.
  - 2-play.jpg: fighters far apart, one faint "BLOCK -5" floater; the
    health bars read fine but nothing else shouts "fight".
  - 3-special.jpg: projectiles are small dots; fighters stand at opposite
    ends of an empty roof. 4-ko.jpg is the best of the four (big K.O.!),
    but the fallen fighter is a small flat shape.
  - Silhouettes are weak: both fighters are the same stick-ish body with
    different colours; at small size they are hard to tell apart.
- What is already good (keep, don't rebuild):
  - The engine is real and complete: hit-stop, screen shake, KO slow-mo,
    blockstun/hitstun, projectiles that cancel, CPU AI, pause/mute/restart,
    W/L record. Feel (criterion 3) is implemented — it just doesn't show
    in still screenshots.
  - Source structure (criterion 5) is good: config/world/render/input/
    audio/shots/main each do one job, well named. New work must stay in
    new well-named files, not bloat world.js.
  - Do NOT chase 3D: several winners are 2D. Density, not dimension, wins.

## The plan — ordered by impact per hour

### 1. Reframe the screenshots: make the fighters fill the frame (HIGH, ~1 h)
- The single biggest win, because the judge mostly sees screenshots.
- `config.js`: raise fighter height 150 → ~230 px (scale width/height,
  walk speed and jump to match), or add a camera zoom in `render.js` that
  frames the midpoint of the two fighters at ~70% of frame height.
- `shots.js`: restage all four shots close together — fighters 150–250 px
  apart, mid-hit: attacker in attack pose, defender in hit pose, sparks +
  big damage floater visible, one health bar clearly depleted, timer low.
- Cover: replace the text-heavy title shot with the best action frame, or
  restage the title so the fighters stand large in the foreground and the
  text sits in the top third only, never covering them.
- Re-capture with `node scripts/shots.mjs`; check each shot at 50% size —
  if you can't tell what's happening at half size, the judge can't either.

### 2. Make hits look violent in stills (HIGH, ~1 h)
- `render.js` / `world.js`: bigger hit sparks (2–3× particle count/size),
  larger damage floaters ("-9" → big bold red), a white impact flash frame,
  dust burst on landing, embers trailing the fireball, glow on both
  projectiles (radius 16 → ~26 with halo). The KO shot already works;
  make the play/special shots equally loud.
- Add a visible combo counter to the HUD (needs item 4's combo logic, or
  a simple "HIT ×2" floater first).

### 3. Add countable depth: character select + 3 stages (HIGH, ~2–3 h)
- The judge counts breadth. Cheapest breadth that reads in screenshots:
  - 4 fighters instead of 2 (add e.g. a heavy brawler + a fast kunoichi
    with distinct silhouettes/weapons, not just recolours), picked on a
    new character-select screen — that screen alone is a new, dense
    screenshot. New file `game/src/fighters.js` (roster, stats, palettes).
  - 3 stages (rooftop dusk / rainy night / dawn temple), selectable or
    rotating per round, different palettes in `config.js` + a `stages.js`.
- If time is short, do stages first (palette swap is cheap) and 2 extra
  fighters second. Either way the source outline gains named files and the
  title screen gains visible choices.

### 4. Combos + meter depth (MEDIUM, ~1–1.5 h)
- `world.js` (+ new `game/src/combos.js`): 2–3 hit combos with a combo
  counter in the HUD, juggle on launch, meter builds faster on hits,
  super at full meter (bigger projectile + screen flash). Gives criterion 2
  something concrete to quote and gives screenshot 2 a "×3 COMBO" element.
- Keep frame data honest: distinct reach/recovery per move is already
  there — surface it (move list on the pause screen).

### 5. Sell the world in the title, README and entry title (HIGH, ~30 min)
- Rewrite the submission title story-style, like the winners:
  "EMBER & GALE — the ember monk and the storm rogue settle a ten-year
  debt on the rooftop dojo at dusk: fire against wind, best of three."
- Title screen: one story line under the title ("Ten years ago Gale stole
  the dojo's storm bell…"), fighters named with epithets everywhere.
- README: lead with the story + the counts (4 fighters, 3 stages, combos,
  arcade ladder), not with the build instructions.

### 6. Add an arcade ladder mode (MEDIUM, ~2 h, only after 1–3)
- Title screen: Arcade (beat 3 CPU opponents in a row, difficulty rises)
  + Versus. New file `game/src/arcade.js`; record wins per fighter.
  Shows as a mode list on the title screen and in the outline. Do this
  only if 1–3 are done and time remains before 20:00.

### 7. Protect the structure score (LOW effort, do throughout)
- Every new system gets its own file with a clear name (fighters.js,
  combos.js, stages.js, arcade.js). Never paste a library in as source.
- Keep the gate happy: screenshots 1280×720, ≤256 KiB each; game/ stays
  static files, no network; re-run `node scripts/shots.mjs` and
  `MAKEFUN_OUTPUT_DIR=out node main.ts` after every change and confirm
  the dossier regenerates identically on two runs.

## Timing — what fits where (honest)

- Now is ~22:00 Nov 29. Round 1 closes 02:00 (~4 h), final deadline 20:00
  (~22 h).
- Before 02:00, items 1 + 2 + 5 fit (~2.5 h) + re-capture + bundle +
  hetian's signature. That is the realistic "polished v1".
- Items 3 + 4 + 6 need ~5–6 h together and do NOT fit before 02:00.
- Recommendation (for hetian to decide): submit the polished v1 before
  02:00 as insurance — a dev rating decides the top-200 final seats, and
  an unrated/late entry is at a disadvantage — then keep polishing and
  resubmit v2 before the 20:00 deadline (last submission is final).
  If hetian prefers one single submission, do 1 + 2 + 5 tonight, 3 + 4
  tomorrow, and submit once before 20:00, accepting the Round 1 miss.
- Do not start 3D, music, or any new engine: none of it pays back in the
  judge's 1,536-token view.

## After polishing — verification checklist

- [ ] `node scripts/shots.mjs` passes; all 4 shots 1280×720, ≤256 KiB
- [ ] Every shot readable at 50% zoom; cover is action, fighters large
- [ ] `MAKEFUN_OUTPUT_DIR=out node main.ts` runs twice, identical bytes
- [ ] README badges + bounty link intact; About Website + `makefun` topic set
- [ ] `node cli/makefun.mjs bundle` (hetian confirms first) — record sha256
- [ ] Hetian submits in Phantom App browser before the deadline he chooses
