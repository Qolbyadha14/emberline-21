// Emberline 21 — entry point and turn flow. Wires mouse and keyboard to
// the pure rules core, gives the Keeper his beat to think, and keeps every
// screen (title, table, round end, match end) one render away.

import { isMuted, playSound, setMuted, unlockAudio } from './audio.js';
import { keeperTurn } from './keeper.js';
import { render } from './render.js';
import { draw, hold, newMatch, nextRound, playSpecial, startRound, totalOf } from './rules.js';
import { stageShot } from './shots.js';

// Query params: ?seed=<n> replays a match, ?shot=cover|title|win|loss
// stages a screenshot scene (see shots.js). Neither is needed to play.
const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
let seed = Number.isFinite(seedParam) ? seedParam : Math.floor(Math.random() * 1e9);
let state = stageShot(params.get('shot')) ?? newMatch(seed);
let keeperTimer = null;

function soundForOutcome() {
  if (state.screen === 'matchEnd') playSound(state.matchWinner === 'you' ? 'win' : 'lose');
  else if (totalOf(state, 'you') === 21 || totalOf(state, 'keeper') === 21) playSound('emberline');
  else if (totalOf(state, 'you') > 21 || totalOf(state, 'keeper') > 21) playSound('bust');
}

function scheduleKeeper() {
  if (keeperTimer) clearTimeout(keeperTimer);
  if (state.screen !== 'play' || state.turn !== 'keeper' || state.keeper.held) return;
  keeperTimer = setTimeout(() => {
    const before = state.keeper.hand.length;
    const event = keeperTurn(state);
    if (event === 'frost') playSound('frost');
    else if (event === 'trade') playSound('trade');
    else if (event.startsWith('scry')) playSound('scry');
    else if (state.keeper.hand.length > before) playSound('draw');
    else playSound('hold');
    soundForOutcome();
    render(state, state.keeper.hand.length > before ? { dealt: 'keeper' } : null);
    scheduleKeeper(); // he keeps drawing while you hold, or after a frost
  }, 900);
}

function afterPlayerMove(fx, sound) {
  if (sound) playSound(sound);
  soundForOutcome();
  render(state, fx);
  scheduleKeeper();
}

function playerAction(action, kind) {
  unlockAudio();
  if (action === 'play') {
    startRound(state);
    afterPlayerMove(null, 'draw');
    return;
  }
  if (action === 'next') {
    nextRound(state);
    afterPlayerMove(null, 'draw');
    return;
  }
  if (action === 'rematch') {
    seed += 1;
    state = newMatch(seed);
    startRound(state);
    afterPlayerMove(null, 'draw');
    return;
  }
  if (state.screen !== 'play' || state.turn !== 'you' || state.you.held) return;
  if (action === 'draw') {
    if (draw(state, 'you')) afterPlayerMove({ dealt: 'you' }, 'draw');
  } else if (action === 'hold') {
    hold(state, 'you');
    afterPlayerMove(null, 'hold');
  } else if (action === 'special' && kind) {
    if (playSpecial(state, 'you', kind)) afterPlayerMove(null, kind);
  }
}

document.getElementById('app').addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (button && !button.disabled) playerAction(button.dataset.action, button.dataset.kind);
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') {
    setMuted(!isMuted());
    return;
  }
  if (state.screen === 'title' && (key === 'enter' || key === ' ')) {
    event.preventDefault();
    playerAction('play');
  } else if (state.screen === 'roundEnd' && (key === 'enter' || key === ' ')) {
    event.preventDefault();
    playerAction('next');
  } else if (state.screen === 'matchEnd' && (key === 'enter' || key === 'r')) {
    playerAction('rematch');
  } else if (key === 'd' || key === ' ') {
    event.preventDefault();
    playerAction('draw');
  } else if (key === 'h') {
    playerAction('hold');
  } else if (key === '1') playerAction('special', 'scry');
  else if (key === '2') playerAction('special', 'trade');
  else if (key === '3') playerAction('special', 'frost');
});

render(state);
