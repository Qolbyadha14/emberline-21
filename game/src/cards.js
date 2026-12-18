// Emberline 21 — the cards themselves: four original suits told apart by
// colour AND shape (flame, wave, leaf, star), values 1-7, and the three
// one-per-round specials both duelists may spend. Pure data, no DOM.

export const TARGET = 21;
export const ROUNDS_TO_WIN = 3;

export const SUITS = {
  ember: { name: 'Ember', color: '#e4572e', soft: '#fdeee6' },
  tide: { name: 'Tide', color: '#0e7c86', soft: '#e2f4f5' },
  leaf: { name: 'Leaf', color: '#3d8b37', soft: '#e9f5e4' },
  star: { name: 'Star', color: '#6c4ab6', soft: '#efe9fb' },
};

export const SPECIALS = {
  scry: {
    name: 'SCRY',
    key: '1',
    blurb: 'Peek at the top card',
    color: '#6c4ab6',
  },
  trade: {
    name: 'TRADE',
    key: '2',
    blurb: 'Swap your last card for the top card',
    color: '#0e7c86',
  },
  frost: {
    name: 'FROST',
    key: '3',
    blurb: 'Freeze the Keeper: he must hold',
    color: '#2e6fd8',
  },
};

/** One fresh 28-card deck: every suit, values 1 through 7. */
export function buildDeck() {
  const deck = [];
  for (const suit of Object.keys(SUITS)) {
    for (let value = 1; value <= 7; value += 1) deck.push({ value, suit });
  }
  return deck;
}

/** Deterministic shuffle from a seeded generator (mulberry32). */
export function shuffledDeck(seed) {
  const deck = buildDeck();
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function handTotal(hand) {
  return hand.reduce((sum, card) => sum + card.value, 0);
}

export function cardLabel(card) {
  return `${card.value} of ${SUITS[card.suit].name}`;
}

export const SPECIAL_KINDS = Object.keys(SPECIALS);
