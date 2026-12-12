// Boot and game loop for Lentera Bandengan: wires input, simulation,
// rendering and sound together, and routes button / keyboard actions.

import { LEVELS } from './config.js';
import { createInput, pointInRect } from './input.js';
import { LAYOUT, drawScene, mazeGeometry } from './render.js';
import { applyShot } from './shots.js';
import { createRun, setClickTarget, startLevel, updateRun } from './world.js';
import { isMuted, playEvent, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = shotName ? 20261212 : Math.floor(Math.random() * 1000000000);
const run = createRun(seed);
startLevel(run, 0);
run.phase = 'title';
run.message = '';

const ui = { hoverId: null, muted: false };
let buttons = [];
const frozen = shotName ? applyShot(run, shotName) : false;

function freshRun() {
  run.seedBase = Math.floor(Math.random() * 1000000000);
  run.score = 0;
  run.totalElapsed = 0;
  run.totalSteps = 0;
  run.levelResults = [];
  startLevel(run, 0);
}

function act(id) {
  playEvent('click');
  if (id === 'start' || id === 'again') freshRun();
  else if (id === 'next') startLevel(run, Math.min(LEVELS.length - 1, run.levelIndex + 1));
  else if (id === 'retry' || id === 'restart') startLevel(run, run.levelIndex);
  else if (id === 'menu') {
    startLevel(run, 0);
    run.phase = 'title';
    run.message = '';
  } else if (id === 'mute') {
    setMuted(!isMuted());
    ui.muted = isMuted();
  }
}

const input = createInput(canvas, {
  onKey(key) {
    if (frozen) return;
    if (key === 'enter' || key === ' ') {
      if (run.phase === 'title') act('start');
      else if (run.phase === 'levelDone') act('next');
      else if (run.phase === 'gameOver') act('retry');
      else if (run.phase === 'victory') act('again');
    } else if (key === 'r' && run.phase === 'playing') act('restart');
    else if (key === 'm') act('mute');
    else if (key === 'escape') act('menu');
  },
  onPointer(x, y) {
    if (frozen) return;
    for (const button of buttons) {
      if (pointInRect(x, y, button)) {
        act(button.id);
        return;
      }
    }
    if (run.phase !== 'playing') return;
    const area = LAYOUT.mazeArea;
    if (x < area.x || x > area.x + area.w || y < area.y || y > area.y + area.h) return;
    const geo = mazeGeometry(run.maze);
    const tileX = Math.floor((x - geo.ox) / geo.tile);
    const tileY = Math.floor((y - geo.oy) / geo.tile);
    setClickTarget(run, tileX, tileY);
  },
  onHover(x, y) {
    ui.hoverId = null;
    for (const button of buttons) {
      if (pointInRect(x, y, button)) ui.hoverId = button.id;
    }
    canvas.style.cursor = ui.hoverId ? 'pointer' : 'default';
  },
});

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!frozen) {
    const events = updateRun(run, input, dt);
    for (const event of events) playEvent(event);
  }
  buttons = drawScene(ctx, run, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
