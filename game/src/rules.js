// Emberline 21 — pure rules core. A match state plus a move gives the next
// state; no DOM, no timers, no randomness of its own, so the whole duel can
// be simulated headlessly for balance and replayed for screenshots.
//
// The duel: best of five rounds, first to light 3 sky-lanterns. Each round
// both hands start with two cards, then turns alternate. On your turn you
// DRAW toward 21, HOLD to lock your total, or spend your one special for
// the round (Scry / Trade / Frost). Exactly 21 is an EMBERLINE and takes
// the round at once; over 21 busts and loses it at once. When both hold,
// the higher total takes the round and a tie relights it.

import { TARGET, ROUNDS_TO_WIN, buildDeck, handTotal, shuffledDeck } from './cards.js';

export const MOODS = [
  { name: 'Cautious', holdAt: 17, line: 'The Keeper is Cautious — he holds at 17.' },
  { name: 'Bold', holdAt: 19, line: 'The Keeper is Bold — he pushes to 19.' },
  { name: 'Steady', holdAt: 18, line: 'The Keeper is Steady — he holds at 18.' },
  { name: 'Cautious', holdAt: 17, line: 'The Keeper is Cautious — he holds at 17.' },
  { name: 'Bold', holdAt: 19, line: 'The Keeper is Bold — he pushes to 19.' },
];

function freshSide() {
  return { hand: [], held: false, frozen: false, specialUsed: null };
}

export function newMatch(seed) {
  return {
    screen: 'title',
    seed,
    round: 1,
    wins: { you: 0, keeper: 0 },
    deck: [],
    you: freshSide(),
    keeper: freshSide(),
    turn: 'you',
    peeked: null,
    message: '',
    banner: '',
    roundWinner: null,
    matchWinner: null,
    history: [],
  };
}

export function moodForRound(round) {
  return MOODS[Math.min(round - 1, MOODS.length - 1)];
}

/** Start a round: fresh deck (or a staged one), two cards each, you lead. */
export function startRound(state, deck = null) {
  state.deck = deck ?? shuffledDeck(state.seed + state.round * 7919 + state.history.length * 131);
  state.you = freshSide();
  state.keeper = freshSide();
  state.peeked = null;
  state.roundWinner = null;
  state.banner = '';
  state.screen = 'play';
  state.turn = 'you';
  state.you.hand.push(state.deck.pop(), state.deck.pop());
  state.keeper.hand.push(state.deck.pop(), state.deck.pop());
  state.message = moodForRound(state.round).line;
  return state;
}

export function totalOf(state, side) {
  return handTotal(state[side].hand);
}

/** Share of the remaining deck that would bust `side` on the next draw. */
export function bustChance(state, side) {
  if (state.deck.length === 0) return 0;
  const room = TARGET - totalOf(state, side);
  const killers = state.deck.filter((card) => card.value > room).length;
  return Math.round((killers / state.deck.length) * 100);
}

function endRound(state, winner, banner) {
  state.roundWinner = winner;
  state.banner = banner;
  if (winner) state.wins[winner] += 1;
  state.history.push({
    round: state.round,
    you: totalOf(state, 'you'),
    keeper: totalOf(state, 'keeper'),
    winner,
  });
  if (state.wins.you >= ROUNDS_TO_WIN || state.wins.keeper >= ROUNDS_TO_WIN) {
    state.matchWinner = state.wins.you >= ROUNDS_TO_WIN ? 'you' : 'keeper';
    state.screen = 'matchEnd';
  } else {
    state.screen = 'roundEnd';
  }
  return state;
}

function settleIfBothHeld(state) {
  if (!state.you.held || !state.keeper.held) return false;
  const you = totalOf(state, 'you');
  const keeper = totalOf(state, 'keeper');
  if (you > keeper) endRound(state, 'you', `You hold ${you} to ${keeper} — the round is yours.`);
  else if (keeper > you) endRound(state, 'keeper', `The Keeper holds ${keeper} to ${you}.`);
  else endRound(state, null, `Dead level at ${you} — the round relights.`);
  return true;
}

function afterDraw(state, side) {
  const total = totalOf(state, side);
  const other = side === 'you' ? 'keeper' : 'you';
  if (total > TARGET) {
    endRound(state, other, side === 'you'
      ? `You bust at ${total}. The lantern gutters out.`
      : `The Keeper busts at ${total}! The round is yours.`);
    return;
  }
  if (total === TARGET) {
    endRound(state, side, side === 'you'
      ? 'EMBERLINE! Exactly 21 — the sky catches light.'
      : 'The Keeper lands exactly 21. Emberline, his way.');
    return;
  }
  state.turn = state[other].held ? side : other;
}

/** Draw the top card for `side`. Returns the card drawn, or null. */
export function draw(state, side) {
  if (state.screen !== 'play' || state.deck.length === 0) return null;
  const card = state.deck.pop();
  state[side].hand.push(card);
  if (side === 'you') state.peeked = null;
  state.message = side === 'you'
    ? `You draw — ${totalOf(state, 'you')} now.`
    : `The Keeper draws — ${totalOf(state, 'keeper')} now.`;
  afterDraw(state, side);
  return card;
}

/** Lock `side`'s total for the round. */
export function hold(state, side) {
  if (state.screen !== 'play') return state;
  state[side].held = true;
  state[side].frozen = false;
  state.message = side === 'you'
    ? `You hold at ${totalOf(state, 'you')}.`
    : `The Keeper holds at ${totalOf(state, 'keeper')}.`;
  if (!settleIfBothHeld(state)) {
    const other = side === 'you' ? 'keeper' : 'you';
    state.turn = other;
  }
  return state;
}

/**
 * Spend `side`'s one special for the round. Scry peeks (the turn stays),
 * Trade swaps the last card for the top of the deck (the turn stays, and
 * the new total can bust or emberline), Frost forces the opponent to hold
 * on their next turn. Returns true when the special was legal.
 */
export function playSpecial(state, side, kind) {
  if (state.screen !== 'play' || state[side].specialUsed) return false;
  const other = side === 'you' ? 'keeper' : 'you';
  if (kind === 'scry') {
    if (state.deck.length === 0) return false;
    state[side].specialUsed = 'scry';
    if (side === 'you') state.peeked = state.deck[state.deck.length - 1];
    state.message = side === 'you'
      ? 'You scry the top card…'
      : 'The Keeper scries the top card, and smiles thinly.';
    return true;
  }
  if (kind === 'trade') {
    if (state.deck.length === 0 || state[side].hand.length === 0) return false;
    state[side].specialUsed = 'trade';
    const top = state.deck.pop();
    const last = state[side].hand.pop();
    state[side].hand.push(top);
    state.deck.push(last);
    if (side === 'you') state.peeked = null;
    state.message = side === 'you'
      ? `You trade your last card — ${totalOf(state, 'you')} now.`
      : `The Keeper trades his last card — ${totalOf(state, 'keeper')} now.`;
    const total = totalOf(state, side);
    if (total > TARGET || total === TARGET) afterDraw(state, side);
    return true;
  }
  if (kind === 'frost') {
    if (state[other].held || state[other].frozen) return false;
    state[side].specialUsed = 'frost';
    state[other].frozen = true;
    state.message = side === 'you'
      ? 'Frost! The Keeper is frozen — he must hold.'
      : 'Frost! The Keeper freezes you — you must hold.';
    state.turn = other;
    return true;
  }
  return false;
}

/** Advance from a finished round to the next one (ties replay the round). */
export function nextRound(state) {
  if (state.screen !== 'roundEnd') return state;
  if (state.roundWinner) state.round += 1;
  return startRound(state);
}

/** A full 28-card deck in a fixed order, for staged screenshot scenes. */
export function stagedDeck(topCards) {
  const rest = buildDeck();
  for (const card of topCards) {
    const i = rest.findIndex((c) => c.value === card.value && c.suit === card.suit);
    if (i >= 0) rest.splice(i, 1);
  }
  // startRound pops from the end, so the staged cards go last, reversed.
  return [...rest, ...[...topCards].reverse()];
}
