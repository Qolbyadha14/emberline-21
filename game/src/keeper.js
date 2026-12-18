// Emberline 21 — the Ember Keeper, the opponent across the table. His mood
// is printed on the table (Cautious holds at 17, Steady 18, Bold 19) so his
// choices can be read and countered: frost him before his push, hold just
// above his threshold, or trade when he is frozen short. He spends his one
// special the way a person would — scrying a close decision, trading out
// of a bad last card, freezing you when you are about to pass him.

import { TARGET } from './cards.js';
import { bustChance, draw, hold, moodForRound, playSpecial, totalOf } from './rules.js';

/** The mood printed on the table for this round, for the render layer. */
export function keeperMood(state) {
  return moodForRound(state.round);
}

/** Decide and play the Keeper's whole turn. Returns a short event label. */
export function keeperTurn(state) {
  if (state.screen !== 'play' || state.keeper.held) return 'idle';
  if (state.keeper.frozen) {
    hold(state, 'keeper');
    return 'frozen-hold';
  }
  const mood = moodForRound(state.round);
  const mine = totalOf(state, 'keeper');
  const yours = totalOf(state, 'you');
  const chasing = state.you.held && mine <= yours;

  if (!state.keeper.specialUsed) {
    // Freeze you when you sit one good card from passing his held-beating
    // total and he is already strong.
    if (!state.you.held && mine >= 18 && yours >= 16 && yours < mine) {
      if (playSpecial(state, 'keeper', 'frost')) return 'frost';
    }
    // Trade out of a heavy last card when the total is awkwardly high.
    const last = state.keeper.hand[state.keeper.hand.length - 1];
    if (mine >= 19 && last && last.value >= 6 && !chasing) {
      if (playSpecial(state, 'keeper', 'trade')) return 'trade';
    }
    // Scry a genuinely close call, then decide with the knowledge.
    if (mine >= 16 && mine < mood.holdAt && bustChance(state, 'keeper') >= 35) {
      if (playSpecial(state, 'keeper', 'scry')) {
        const top = state.deck[state.deck.length - 1];
        if (top && mine + top.value <= TARGET) {
          draw(state, 'keeper');
          return 'scry-draw';
        }
        hold(state, 'keeper');
        return 'scry-hold';
      }
    }
  }

  if (chasing) {
    // Level with a held player: take the tie only when drawing is likely
    // to bust; otherwise push for the win.
    if (mine === yours && bustChance(state, 'keeper') > 55) {
      hold(state, 'keeper');
      return 'tie-hold';
    }
    draw(state, 'keeper');
    return 'chase-draw';
  }
  if (mine >= mood.holdAt) {
    hold(state, 'keeper');
    return 'hold';
  }
  draw(state, 'keeper');
  return 'draw';
}
