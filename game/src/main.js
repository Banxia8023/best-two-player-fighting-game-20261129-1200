// Ember Clash — the game loop and screens. Title -> fight -> rematch.
// `?shot=<name>&seed=<n>` stages a screenshot scene instead of the title.
import { VIEW_W, VIEW_H } from './config.js';
import { mulberry32 } from './random.js';
import { Input, P1_KEYS, P2_KEYS, clickedIn } from './input.js';
import { SoundBank } from './audio.js';
import { Fighter } from './fighter.js';
import { Match } from './combat.js';
import { drawTitle, drawMatch } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1');

const input = new Input();
input.attach(canvas);
const sounds = new SoundBank();
const rng = mulberry32(seed);

const a = new Fighter(0, 'kestrel');
const b = new Fighter(1, 'boulder');
const match = new Match(a, b, rng, sounds);

let screen = 'title';
let t = 0;
let last = 0;

if (shotName && shotName !== 'start') {
  screen = 'shot';
  applyShot(match, shotName, seed);
}

function readFighterInput(keys) {
  return {
    left: input.held(keys, 'left'),
    right: input.held(keys, 'right'),
    jump: input.wasPressed(keys, 'jump'),
    block: input.held(keys, 'block'),
    light: input.wasPressed(keys, 'light'),
    heavy: input.wasPressed(keys, 'heavy'),
    special: input.wasPressed(keys, 'special'),
  };
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = now - last;
  last = now;
  if (dt > 100) { input.endFrame(); return; } // tab was hidden; skip a beat
  t++;

  if (screen === 'title') {
    drawTitle(ctx, input, t);
    const start = input.anyPressed(['Enter', 'Space'])
      || clickedIn(input, VIEW_W / 2 - 150, 360, 300, 64);
    if (start) {
      sounds.resume();
      sounds.select();
      match.startMatch();
      screen = 'fight';
    }
  } else if (screen === 'fight') {
    sounds.resume();
    match.step([readFighterInput(P1_KEYS), readFighterInput(P2_KEYS)]);
    drawMatch(ctx, match, t);
    if (match.phase === 'matchEnd' && match.phaseT > 60) {
      const again = input.anyPressed(['Enter', 'Space'])
        || clickedIn(input, 0, 0, VIEW_W, VIEW_H);
      if (again) { sounds.select(); match.startMatch(); }
    }
  } else {
    // Screenshot scene: draw the staged moment, advancing effects only.
    match.updateFx();
    drawMatch(ctx, match, t);
  }
  input.endFrame();
}

requestAnimationFrame((now) => { last = now; requestAnimationFrame(frame); });
