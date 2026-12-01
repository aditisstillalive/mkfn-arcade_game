// Boot and the game loop: input is read every frame, the world advances in fixed 1/60 s steps,
// sounds play from the step's events, and the renderer paints. Screens: title (over a bot demo),
// play, paused, draft (inside play) and game over. R restarts instantly from anywhere.
//
// ?seed=N fixes the run. ?shot=cover|boss|draft|over stages that scene for a screenshot instead
// of running the loop, paints it and sets window.__shotReady.
import { STEP } from './config.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render/renderer.js';
import { draftCardRects } from './render/screens.js';
import { chooseUpgrade } from './director.js';
import { autopilotCommand } from './autopilot.js';
import { loadScores, recordScore } from './highscores.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
let scores = loadScores();

function runShot(name) {
  const world = createWorld(seed);
  const view = stageShot(name, world, scores);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, { ...view, t: world.state.time });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toField);
  const audio = createAudio();
  let world = createWorld(seed);
  const demo = createWorld(seed ^ 0x5bd1e995);
  let screen = 'title';
  let over = null;
  let accumulator = 0;
  let last = performance.now();
  let clock = 0;

  const announce = (message) => { status.textContent = message; };

  function start() {
    world = createWorld((seed + Math.floor(performance.now())) >>> 0);
    over = null;
    screen = 'play';
    accumulator = 0;
    input.clear();
    announce('Wave 1. Catch bullets in your halo, right click to fling them back.');
  }

  function finish() {
    over = recordScore(scores, { name: 'YOU', score: world.state.score, wave: world.state.wave.number });
    scores = over.table;
    screen = 'over';
    announce(`Game over. Final score ${world.state.score}.`);
  }

  function handlePresses() {
    if (input.take('mute')) audio.toggleMute();
    const clicks = input.takeClicks();
    const state = world.state;
    if (screen === 'title') {
      if (input.take('confirm') || clicks.length) start();
      return;
    }
    if (input.take('restart')) { start(); return; }
    if (screen === 'over') {
      if (state.overT > 0.8 && (input.take('confirm') || clicks.length)) start();
      input.take('confirm');
      return;
    }
    if (input.take('pause')) {
      screen = screen === 'paused' ? 'play' : 'paused';
      return;
    }
    if (screen === 'paused') {
      if (input.take('confirm')) screen = 'play';
      return;
    }
    input.take('confirm');
    if (state.mode === 'draft') {
      const rects = draftCardRects(state.draft.cards.length);
      ['pick1', 'pick2', 'pick3'].forEach((key, i) => { if (input.take(key)) chooseUpgrade(state, i); });
      for (const c of clicks) {
        const hit = rects.findIndex((r) => c.x >= r.x && c.x <= r.x + r.w && c.y >= r.y && c.y <= r.y + r.h);
        if (hit >= 0 && state.mode === 'draft') chooseUpgrade(state, hit);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    clock += dt;
    handlePresses();
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (screen === 'title') {
        if (demo.state.mode === 'over') demo.reset();
        if (demo.state.mode === 'draft') chooseUpgrade(demo.state, 0);
        demo.step(STEP, autopilotCommand(demo.state));
      } else if (screen === 'play' || screen === 'over') {
        const wasOver = world.state.mode === 'over';
        world.step(STEP, screen === 'play' ? input.command() : autopilotCommand(world.state));
        audio.playEvents(world.state.events);
        if (!wasOver && world.state.mode === 'over') finish();
      }
    }
    const shown = screen === 'title' ? demo.state : world.state;
    renderer.draw(shown, { screen, scores, over, best: scores[0]?.score ?? 0, t: clock });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') screen = 'paused';
  });
  announce('HALOCLAST. Click or press Enter to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
