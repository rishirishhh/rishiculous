/**
 * Entry point: wires the world, renderer, input, audio and DOM overlays.
 * States: title → playing ⇄ (paused | dialog) → end
 */
import { createLoop } from './engine/loop.js';
import { Input } from './engine/input.js';
import { Sfx } from './engine/audio.js';
import { buildLevel } from './game/level.js';
import { World, VIEW_W, VIEW_H } from './game/world.js';
import { Renderer } from './game/render.js';
import { UI } from './game/ui.js';
import { TERMINALS, SKILLS, ACHIEVEMENTS } from './game/content.js';

const gameEl = document.querySelector('[data-game]');
// UI must be constructed before other keydown listeners so the dialog can consume keys first.
const canvas = document.querySelector('[data-canvas]');
const frame = document.querySelector('[data-frame]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const input = new Input();
const sfx = new Sfx();
let state = 'title';

const HURT_MESSAGES = {
  hazard: 'Touched a live wire',
  fell: 'Fell out of the cluster',
  bug: 'A bug reached production',
};

const world = new World(buildLevel(), (event, data) => {
  switch (event) {
    case 'jump': sfx.play('jump'); break;
    case 'coin': sfx.play('coin'); break;
    case 'money': sfx.play('money'); break;
    case 'allMoney': sfx.play('trophy'); ui.toast('$350K / month saved', 'Charge eligibility and carrier billing improvements at Amazon.', 'gold'); break;
    case 'stomp': sfx.play('stomp'); break;
    case 'bump': sfx.play('bump'); break;
    case 'boost': sfx.play('boost'); break;
    case 'crash': sfx.play('crash'); break;
    case 'checkpoint': sfx.play('checkpoint'); ui.toast('Checkpoint saved', 'You will respawn here.', 'ok'); break;
    case 'hurt': sfx.play('hurt'); break;
    case 'skill': {
      sfx.play('skill');
      const s = SKILLS[data];
      ui.toast(`Skill unlocked: ${s.group}`, s.items.join(' · '), 'info');
      break;
    }
    case 'trophy': {
      sfx.play('trophy');
      const a = ACHIEVEMENTS[data];
      ui.toast(a.title, a.detail, 'gold');
      break;
    }
    case 'terminal': {
      sfx.play('open');
      setState('dialog');
      ui.openDialog(TERMINALS[data]);
      break;
    }
    case 'win': {
      sfx.play('win');
      setTimeout(() => { setState('end'); ui.showEnd(world.stats); }, 900);
      break;
    }
    default: break;
  }
});

const renderer = new Renderer(canvas, world, { reducedMotion });

const ui = new UI(gameEl, {
  start() { startGame(); },
  resume() { setState('playing'); },
  restart() { world.reset(); setState('playing'); },
  playAgain() { world.reset(); setState('playing'); },
  toggleSound() { sfx.setMuted(!sfx.muted); ui.setSound(sfx.muted); if (!sfx.muted) { sfx.unlock(); sfx.play('coin'); } },
  showResume() { if (state === 'playing') setState('paused'); document.getElementById('resume').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' }); },
  dialogClosed() { input.clear(); if (state === 'dialog') setState('playing'); },
});
ui.setSound(sfx.muted);
document.querySelectorAll('[data-sound-toggle]').forEach((btn) => btn.addEventListener('click', () => {
  sfx.setMuted(!sfx.muted); ui.setSound(sfx.muted); if (!sfx.muted) { sfx.unlock(); sfx.play('coin'); }
}));

function setState(next) {
  state = next;
  input.capture = next === 'playing';
  if (next === 'playing') {
    ui.hideScreens();
    input.clear();
    frame.focus({ preventScroll: true });
  } else if (next === 'paused') {
    ui.show('pause');
  } else if (next === 'title') {
    ui.show('title');
  }
  gameEl.dataset.state = next;
}

function startGame() {
  sfx.unlock();
  world.reset();
  setState('playing');
  ui.toast('Welcome to the résumé', 'Read terminals, hit blocks, fix bugs, ship to prod.', 'info');
}

/* ------------------------------------------------------------ loop */
const loop = createLoop(
  (dt) => {
    if (state === 'playing') {
      world.step(dt, input);
      input.endStep();
    } else {
      world.updateAmbient(dt);
      if (state === 'end') world.updateCamera(dt);
    }
  },
  (dt) => {
    renderer.touchMode = input.lastType === 'touch';
    renderer.render(dt, { hud: state !== 'title' });
  },
);

/* ------------------------------------------------------------ pause / visibility */
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' && e.code !== 'KeyP') return;
  if (state === 'playing') { e.preventDefault(); setState('paused'); }
  else if (state === 'paused') { e.preventDefault(); setState('playing'); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'playing') setState('paused');
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && state === 'playing') setState('paused');
  }, { threshold: 0.4 }).observe(gameEl);
}

/* ------------------------------------------------------------ touch + scaling */
input.bindTouch(document.querySelector('[data-touch]'));
window.addEventListener('touchstart', () => document.documentElement.classList.add('is-touch'), { once: true, passive: true });

function fit() {
  const stage = gameEl.querySelector('[data-stage]');
  const availW = stage.clientWidth;
  const availH = stage.clientHeight;
  let scale = Math.min(availW / VIEW_W, availH / VIEW_H);
  if (scale >= 1) scale = Math.floor(scale);
  frame.style.width = `${Math.floor(VIEW_W * scale)}px`;
  frame.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
new ResizeObserver(fit).observe(gameEl.querySelector('[data-stage]'));
fit();

gameEl.classList.add('is-ready');
setState('title');
loop.start();
