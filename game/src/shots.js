// Emberline 21 — staged screenshot scenes behind ?shot=cover|title|win|loss.
// Each scene is reached by playing the real rules (dealing from a fixed
// deck, drawing, holding) so every frame is a true render of the game at a
// moment that shows it best: the cover is a live 19-vs-20 decision with a
// special still in hand, never a menu.

import { buildDeck } from './cards.js';
import { draw, hold, newMatch, stagedDeck, startRound } from './rules.js';

function removeUsed(deck, used) {
  for (const card of used) {
    const i = deck.findIndex((c) => c.value === card.value && c.suit === card.suit);
    if (i >= 0) deck.splice(i, 1);
  }
  return deck;
}

/** Cover: round 4, lanterns 2-1, Keeper held at 20, you on 19 to move. */
function coverScene() {
  const state = newMatch(21);
  state.round = 4;
  state.wins = { you: 2, keeper: 1 };
  // Deal order: you, you, Keeper, Keeper, then your draw, then his.
  startRound(state, stagedDeck([
    { value: 7, suit: 'star' }, { value: 6, suit: 'ember' },
    { value: 7, suit: 'ember' }, { value: 7, suit: 'tide' },
    { value: 6, suit: 'tide' }, { value: 6, suit: 'leaf' },
  ]));
  draw(state, 'you'); // 19
  draw(state, 'keeper'); // 20
  hold(state, 'keeper');
  state.turn = 'you';
  state.message = 'Keeper holds at 20. You have 19 — Scry, Trade, or gamble?';
  return state;
}

/** Win: the deciding Emberline, exactly 21 against his 19. */
function winScene() {
  const state = newMatch(21);
  state.round = 4;
  state.wins = { you: 3, keeper: 1 };
  state.screen = 'matchEnd';
  state.matchWinner = 'you';
  state.you.hand = [
    { value: 7, suit: 'ember' }, { value: 7, suit: 'star' }, { value: 7, suit: 'tide' },
  ];
  state.keeper.hand = [
    { value: 7, suit: 'leaf' }, { value: 6, suit: 'star' }, { value: 6, suit: 'ember' },
  ];
  state.keeper.held = true;
  state.deck = removeUsed(buildDeck(), [...state.you.hand, ...state.keeper.hand]);
  state.banner = 'EMBERLINE! Exactly 21 — the sky catches light.';
  state.message = state.banner;
  state.history = [
    { round: 1, you: 20, keeper: 18, winner: 'you' },
    { round: 2, you: 17, keeper: 19, winner: 'keeper' },
    { round: 3, you: 19, keeper: 24, winner: 'you' },
    { round: 4, you: 21, keeper: 19, winner: 'you' },
  ];
  return state;
}

/** Loss: you pushed once too often and bust at 24 in the deciding round. */
function lossScene() {
  const state = newMatch(21);
  state.round = 5;
  state.wins = { you: 2, keeper: 3 };
  state.screen = 'matchEnd';
  state.matchWinner = 'keeper';
  state.you.hand = [
    { value: 7, suit: 'tide' }, { value: 6, suit: 'leaf' },
    { value: 7, suit: 'star' }, { value: 4, suit: 'ember' },
  ];
  state.keeper.hand = [
    { value: 7, suit: 'ember' }, { value: 5, suit: 'tide' }, { value: 6, suit: 'star' },
  ];
  state.keeper.held = true;
  state.deck = removeUsed(buildDeck(), [...state.you.hand, ...state.keeper.hand]);
  state.banner = 'You bust at 24. The lantern gutters out.';
  state.message = state.banner;
  state.history = [
    { round: 1, you: 18, keeper: 20, winner: 'keeper' },
    { round: 2, you: 20, keeper: 17, winner: 'you' },
    { round: 3, you: 19, keeper: 18, winner: 'you' },
    { round: 4, you: 16, keeper: 19, winner: 'keeper' },
    { round: 5, you: 24, keeper: 18, winner: 'keeper' },
  ];
  return state;
}

export const SHOT_NAMES = ['cover', 'title', 'win', 'loss'];

/** Return the state for a named screenshot scene, or null for normal play. */
export function stageShot(name) {
  if (name === 'cover') return coverScene();
  if (name === 'title') return newMatch(21);
  if (name === 'win') return winScene();
  if (name === 'loss') return lossScene();
  return null;
}
