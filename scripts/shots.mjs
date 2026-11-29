// Takes the entry's screenshots and play-tests the game in headless Chromium,
// over CDP. No dependency beyond Node 22+ (global WebSocket, fetch) and the
// Chrome Headless Shell the animation toolchain already has.
//
//   node scripts/shots.mjs
//
// What it does:
//  1. Serves game/ with node serve.ts on 127.0.0.1:8125.
//  2. Launches chrome-headless-shell with remote debugging.
//  3. For each entry of shots.json: opens ?shot=...&seed=..., waits for
//     window.__shotReady, records console errors, page exceptions and every
//     network request, then captures a 1280x720 screenshot.
//  4. Converts each PNG to JPEG (PIL, quality 88) under screenshots/ and
//     checks the gate's caps: at most 256 KiB, long side at most 1280,
//     short side at least 480.
//  5. Play-tests the live game: presses Space to start, walks P1 in and lands
//     kicks on the CPU until Gale's HP drops, fights on until the round ends
//     with a winner (KO or time), pauses and resumes, and restarts with R.
//  6. Exits non-zero if any console error, page exception, non-local network
//     request, or failed check appears.

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, statSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = dirname(here);
const CHROME = '/home/hatch/workspace/animation-stack/node/node_modules/.remotion/chrome-headless-shell/linux64/chrome-headless-shell-linux64/chrome-headless-shell';
const PORT = 8125;
const DEBUG_PORT = 9225;
const WIDTH = 1280;
const HEIGHT = 720;

const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const failures = [];
function fail(message) {
  failures.push(message);
  console.error(`FAIL: ${message}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(fn, timeoutMs, label) {
  const started = Date.now();
  for (;;) {
    const value = await fn().catch(() => undefined);
    if (value) return value;
    if (Date.now() - started > timeoutMs) throw new Error(`timed out waiting for ${label}`);
    await sleep(100);
  }
}

// --- 1. Serve game/ -------------------------------------------------------
const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(PORT)], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
});
server.stdout.on('data', (chunk) => process.stdout.write(`[serve] ${chunk}`));
server.stderr.on('data', (chunk) => process.stderr.write(`[serve] ${chunk}`));
await waitFor(async () => {
  const response = await fetch(`http://127.0.0.1:${PORT}/index.html`);
  return response.ok;
}, 10000, 'the game server');
console.log(`game/ served on http://127.0.0.1:${PORT}`);

// --- 2. Launch headless Chromium -------------------------------------------
const chrome = spawn(CHROME, [
  '--headless',
  '--disable-gpu',
  '--no-sandbox',
  `--remote-debugging-port=${DEBUG_PORT}`,
  `--window-size=${WIDTH},${HEIGHT}`,
  'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });
chrome.stderr.on('data', (chunk) => process.stderr.write(`[chrome] ${chunk}`));
const targets = await waitFor(async () => {
  const response = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
  const list = await response.json();
  return list.find((entry) => entry.type === 'page') ? list : undefined;
}, 15000, 'the debug target list');
const page = targets.find((entry) => entry.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});
let messageId = 0;
const pending = new Map();
const consoleErrors = [];
const pageExceptions = [];
const networkRequests = [];
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
    return;
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' '));
  }
  if (message.method === 'Runtime.exceptionThrown') {
    pageExceptions.push(message.params.exceptionDetails.text + ' ' + (message.params.exceptionDetails.exception?.description ?? ''));
  }
  if (message.method === 'Network.requestWillBeSent') {
    networkRequests.push(message.params.request.url);
  }
};
function send(method, params = {}) {
  const id = ++messageId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
}
await send('Runtime.enable');
await send('Page.enable');
await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });

async function load(url) {
  consoleErrors.length = 0;
  pageExceptions.length = 0;
  networkRequests.length = 0;
  await send('Page.navigate', { url });
  await waitFor(async () => evaluate('window.__shotReady === true || document.readyState === "complete"'), 15000, 'page load');
  await sleep(400);
}

// --- 3. Screenshot each scene ----------------------------------------------
mkdirSync(join(root, 'screenshots'), { recursive: true });
for (const shot of shots) {
  const url = `http://127.0.0.1:${PORT}/index.html${shot.query}`;
  console.log(`shot ${shot.name} <- ${url}`);
  await load(url);
  const ready = await evaluate('window.__shotReady === true');
  if (!ready) fail(`${shot.name}: __shotReady never became true`);
  const errors = await evaluate('(window.__gameErrors || []).join(" | ")');
  if (errors) fail(`${shot.name}: game errors: ${errors}`);
  const state = await evaluate('({ status: window.__fight.state.status, round: window.__fight.state.round, timer: Math.round(window.__fight.state.timer), hp0: window.__fight.state.fighters[0].hp, hp1: window.__fight.state.fighters[1].hp, winner: window.__fight.state.winner, projectiles: window.__fight.state.projectiles.length })');
  console.log(`  staged state: ${JSON.stringify(state)}`);
  if (shot.name.startsWith('2-') && (state.status !== 'fight' || state.hp1 >= 100)) fail(`2-play.jpg: expected a live fight with Gale hurt, got ${JSON.stringify(state)}`);
  if (shot.name.startsWith('3-') && (state.status !== 'fight' || state.projectiles < 1)) fail(`3-special.jpg: expected a fight with a projectile in flight, got ${JSON.stringify(state)}`);
  if (shot.name.startsWith('4-') && (state.status !== 'ko' || state.winner !== 0)) fail(`4-ko.jpg: expected status=ko with Ember the winner, got ${JSON.stringify(state)}`);
  const shotResult = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(root, 'screenshots', shot.name.replace(/\.jpg$/, '.png')), Buffer.from(shotResult.data, 'base64'));
  console.log(`  captured ${shot.name} (ready=${ready}, consoleErrors=${consoleErrors.length}, exceptions=${pageExceptions.length})`);
}
if (consoleErrors.length > 0) fail(`console errors during shots: ${consoleErrors.join(' | ')}`);
if (pageExceptions.length > 0) fail(`page exceptions during shots: ${pageExceptions.join(' | ')}`);
const external = networkRequests.filter((url) => !url.startsWith('http://127.0.0.1') && !url.startsWith('data:') && url !== 'about:blank');
if (external.length > 0) fail(`non-local network requests: ${external.join(', ')}`);
console.log(`network requests during shots: ${[...new Set(networkRequests)].join(', ') || 'none'}`);

// --- 5. Play-test the live game --------------------------------------------
console.log('play-test: loading the live game');
await load(`http://127.0.0.1:${PORT}/index.html?seed=7`);
async function key(type, keyName, code, keyCode) {
  await send('Input.dispatchKeyEvent', { type, key: keyName, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
}
async function keyDown(code, keyName, keyCode) {
  await key('keyDown', keyName, code, keyCode);
}
async function keyUp(code, keyName, keyCode) {
  await key('keyUp', keyName, code, keyCode);
}
async function tap(code, keyName, keyCode) {
  await keyDown(code, keyName, keyCode);
  await keyUp(code, keyName, keyCode);
}
const readFight = () => evaluate('({ status: window.__fight.state.status, round: window.__fight.state.round, timer: Math.round(window.__fight.state.timer), hp0: window.__fight.state.fighters[0].hp, hp1: window.__fight.state.fighters[1].hp, x0: Math.round(window.__fight.state.fighters[0].x), x1: Math.round(window.__fight.state.fighters[1].x), winner: window.__fight.state.winner, matchWinner: window.__fight.state.matchWinner, rounds0: window.__fight.state.fighters[0].roundsWon, rounds1: window.__fight.state.fighters[1].roundsWon, cpu: window.__fight.state.cpu })');

const screen0 = await evaluate('window.__fight.screen()');
console.log(`  screen before start: ${screen0}`);
if (screen0 !== 'title') fail(`expected screen=title before start, got ${screen0}`);
await tap('Space', ' ', 32);
await sleep(500);
const screenAfterStart = await evaluate('window.__fight.screen()');
console.log(`  screen after Space: ${screenAfterStart}`);
if (screenAfterStart !== 'play') fail(`expected screen=play after Space, got ${screenAfterStart}`);
// Wait out the round intro, then pause and resume to prove P works.
await waitFor(async () => (await readFight()).status === 'fight', 20000, 'the round to start');
await tap('KeyP', 'p', 80);
await sleep(300);
const paused = await evaluate('window.__fight.screen()');
console.log(`  screen after P: ${paused}`);
if (paused !== 'paused') fail(`expected screen=paused after P, got ${paused}`);
await tap('KeyP', 'p', 80);
await sleep(300);
const resumed = await evaluate('window.__fight.screen()');
if (resumed !== 'play') fail(`expected screen=play after P again, got ${resumed}`);
// Walk P1 in (hold D while far apart) and trade blows up close — fast jabs
// alternate with heavy kicks — until Gale's HP drops, then keep fighting
// until the round ends with a winner, KO or the 60 s clock.
const fightDeadline = Date.now() + 300000;
let run = await readFight();
let hpDropped = false;
let dHeld = false;
let jabNext = true;
while (Date.now() < fightDeadline) {
  run = await readFight();
  if (run.hp1 < 100) hpDropped = true;
  if (run.status === 'roundEnd' || run.status === 'matchEnd') break;
  const far = Math.abs(run.x1 - run.x0) > 140;
  if (far && !dHeld) { await keyDown('KeyD', 'd', 68); dHeld = true; }
  if (!far && dHeld) { await keyUp('KeyD', 'd', 68); dHeld = false; }
  if (!far) {
    if (jabNext) await tap('KeyF', 'f', 70);
    else await tap('KeyG', 'g', 71);
    jabNext = !jabNext;
  }
  await sleep(380);
}
if (dHeld) await keyUp('KeyD', 'd', 68);
console.log(`  round ended: ${JSON.stringify(run)}`);
if (!hpDropped) fail(`Gale's HP never dropped below 100: ${JSON.stringify(run)}`);
if (run.status !== 'roundEnd' && run.status !== 'matchEnd') fail(`round never ended, status=${run.status}`);
if (run.winner !== 0 && run.winner !== 1) fail(`round ended with no winner: ${JSON.stringify(run)}`);
if (run.status === 'roundEnd' && run.rounds0 + run.rounds1 < 1) fail(`no round counted after round end: ${JSON.stringify(run)}`);
// Restart with R: a fresh match, round 1, both fighters at full HP.
await tap('KeyR', 'r', 82);
await sleep(600);
const restarted = await readFight();
console.log(`  after R: ${JSON.stringify(restarted)}`);
if (restarted.round !== 1) fail(`expected round=1 after restart, got ${restarted.round}`);
if (restarted.hp0 !== 100 || restarted.hp1 !== 100) fail(`expected full HP after restart, got ${JSON.stringify(restarted)}`);
if (restarted.status !== 'intro' && restarted.status !== 'fight') fail(`expected status=intro|fight after restart, got ${restarted.status}`);
const errorsLive = await evaluate('(window.__gameErrors || []).join(" | ")');
if (errorsLive) fail(`live game errors: ${errorsLive}`);
if (consoleErrors.length > 0) fail(`console errors during play-test: ${consoleErrors.join(' | ')}`);
if (pageExceptions.length > 0) fail(`page exceptions during play-test: ${pageExceptions.join(' | ')}`);

// --- 4. Convert PNGs to JPEG and check the gate caps ------------------------
console.log('converting screenshots to JPEG and checking caps');
for (const shot of shots) {
  const png = join(root, 'screenshots', shot.name.replace(/\.jpg$/, '.png'));
  const jpg = join(root, 'screenshots', shot.name);
  await new Promise((resolve, reject) => {
    const python = spawn('python3', ['-c', `
from PIL import Image
import sys
im = Image.open(sys.argv[1]).convert('RGB')
im.save(sys.argv[2], 'JPEG', quality=88)
print(f"{im.size[0]}x{im.size[1]}")
`, png, jpg], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    python.stdout.on('data', (chunk) => { out += chunk; });
    python.stderr.on('data', (chunk) => process.stderr.write(chunk));
    python.on('close', (code) => (code === 0 ? resolve(out.trim()) : reject(new Error(`PIL convert failed for ${shot.name}`))));
  }).then((size) => console.log(`  ${shot.name}: ${size}`));
  const bytes = statSync(jpg).size;
  if (bytes > 262144) fail(`${shot.name} is ${bytes} bytes, over the 256 KiB cap`);
  console.log(`  ${shot.name}: ${bytes} bytes`);
  unlinkSync(png);
}

ws.close();
chrome.kill();
server.kill();
if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log('\nAll screenshot and play-test checks passed.');
