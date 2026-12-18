// Emberline 21 — rendering. Builds the whole table as DOM from the rules
// state: title screen, the duel table (Keeper's hand above, yours below,
// totals and lanterns always visible), and the win / loss screens. Cards
// are big cream slabs with a huge numeral and a suit told apart by colour
// and shape, legible at thumbnail size.

import { SPECIALS, SUITS, TARGET } from './cards.js';
import { bustChance, moodForRound, totalOf } from './rules.js';

export function suitIcon(suit, size = 54) {
  const c = SUITS[suit].color;
  const paths = {
    ember: `<path d="M50 4 C63 27 84 42 84 66 A34 34 0 1 1 16 66 C16 42 37 27 50 4 Z" fill="${c}"/><path d="M50 38 C58 50 66 57 66 68 A16 16 0 1 1 34 68 C34 57 42 50 50 38 Z" fill="#ffb347"/>`,
    tide: `<path d="M6 38 Q24 16 42 38 T78 38 T114 38" transform="translate(-7 0)" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round"/><path d="M6 68 Q24 46 42 68 T78 68 T114 68" transform="translate(-7 0)" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round" opacity="0.55"/>`,
    leaf: `<path d="M82 12 C40 16 16 40 14 84 C58 82 84 56 82 12 Z" fill="${c}"/><path d="M20 80 C38 56 58 36 78 20" fill="none" stroke="#e9f5e4" stroke-width="6" stroke-linecap="round"/>`,
    star: `<path d="M50 6 L61 38 L95 38 L67 58 L78 92 L50 71 L22 92 L33 58 L5 38 L39 38 Z" fill="${c}"/>`,
  };
  return `<svg class="suit-icon" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">${paths[suit]}</svg>`;
}

function cardHtml(card, extraClass = '') {
  const suit = SUITS[card.suit];
  return `<div class="card ${extraClass}" style="--suit:${suit.color};--soft:${suit.soft}"
      role="img" aria-label="${card.value} of ${suit.name}">
    <div class="card-corner">${card.value}${suitIcon(card.suit, 20)}</div>
    <div class="card-center">${suitIcon(card.suit, 52)}<div class="card-value">${card.value}</div></div>
    <div class="card-suit-name">${suit.name.toUpperCase()}</div>
  </div>`;
}

function cardBackHtml() {
  return `<div class="card card-back" aria-hidden="true"><div class="back-lantern">✦</div></div>`;
}

function lanternPips(wins) {
  let pips = '';
  for (let i = 0; i < 3; i += 1) {
    pips += `<span class="lantern ${i < wins ? 'lit' : ''}" aria-hidden="true">🏮</span>`;
  }
  return `<span class="lanterns" title="${wins} of 3 lanterns lit">${pips}</span>`;
}

function handHtml(state, side, fx) {
  const cards = state[side].hand.map((card, i) => {
    const isLast = i === state[side].hand.length - 1;
    const dealt = fx && fx.dealt === side && isLast ? 'deal-in' : '';
    const tilt = (i - (state[side].hand.length - 1) / 2) * 3;
    return `<div class="card-slot" style="transform:rotate(${tilt}deg)">${cardHtml(card, dealt)}</div>`;
  }).join('');
  const stamp = state[side].held
    ? '<div class="stamp held-stamp">HELD</div>'
    : state[side].frozen
      ? '<div class="stamp frost-stamp">FROZEN ❄</div>'
      : '';
  return `<div class="hand ${side}-hand">${cards}${stamp}</div>`;
}

function totalBadge(state, side) {
  const total = totalOf(state, side);
  const cls = total > TARGET ? 'bust' : total === TARGET ? 'emberline' : '';
  const label = total > TARGET ? 'BUST' : total === TARGET ? 'EMBERLINE!' : `of ${TARGET}`;
  return `<div class="total-badge ${cls}"><span class="total-num">${total}</span><span class="total-label">${label}</span></div>`;
}

function keeperAvatar() {
  return `<svg class="keeper-face" viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 4 C80 4 92 28 92 58 L92 97 L8 97 L8 58 C8 28 20 4 50 4 Z" fill="#4a3a8a" stroke="#ffb347" stroke-width="3"/>
    <ellipse cx="50" cy="54" rx="26" ry="29" fill="#f2c894"/>
    <path d="M24 48 C28 22 72 22 76 48 C63 34 37 34 24 48 Z" fill="#2b2350"/>
    <circle cx="41" cy="54" r="3.4" fill="#241d3a"/><circle cx="59" cy="54" r="3.4" fill="#241d3a"/>
    <path d="M40 70 Q50 76 60 70" fill="none" stroke="#8a5a33" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="82" cy="80" r="10" fill="#ffb347"/><circle cx="82" cy="80" r="16" fill="#ffb347" opacity="0.25"/>
  </svg>`;
}

function specialChips(state) {
  const used = state.you.specialUsed;
  const yourTurn = state.screen === 'play' && state.turn === 'you' && !state.you.held;
  return Object.entries(SPECIALS).map(([kind, spec]) => {
    const spent = used !== null;
    const active = used === kind;
    const disabled = spent || !yourTurn || (kind === 'frost' && state.keeper.held);
    return `<button class="special ${active ? 'spent-active' : ''}" data-action="special" data-kind="${kind}"
      style="--spec:${spec.color}" ${disabled ? 'disabled' : ''}
      title="${spec.blurb} (key ${spec.key})">
      <span class="special-name">${spec.name}</span>
      <span class="special-blurb">${active ? 'spent this round' : spec.blurb}</span>
      <span class="special-key">${spec.key}</span>
    </button>`;
  }).join('');
}

function tableHtml(state, fx) {
  const mood = moodForRound(state.round);
  const yourTurn = state.screen === 'play' && state.turn === 'you' && !state.you.held;
  const risk = bustChance(state, 'you');
  const peek = state.peeked
    ? `<div class="peek">NEXT CARD ${cardHtml(state.peeked, 'peek-card')}</div>`
    : '';
  const keeperSpecial = state.keeper.specialUsed
    ? `<span class="keeper-special">Keeper spent ${SPECIALS[state.keeper.specialUsed].name}</span>`
    : '<span class="keeper-special ready">Keeper special ready</span>';
  return `
  <header class="goal-banner">
    <div class="goal-title">EMBERLINE <span>21</span></div>
    <div class="goal-text">First to light <b>3 lanterns</b> wins the duel · closest to <b>21</b>, never over</div>
    <div class="goal-round">ROUND ${state.round}</div>
  </header>

  <section class="side keeper-side ${state.turn === 'keeper' && state.screen === 'play' ? 'active-turn' : ''}">
    <div class="side-id">${keeperAvatar()}
      <div><div class="side-name">THE EMBER KEEPER</div>
      <div class="mood-chip">${mood.name.toUpperCase()} · holds ${mood.holdAt}+</div>
      ${keeperSpecial}</div>
    </div>
    ${handHtml(state, 'keeper', fx)}
    <div class="side-score">${lanternPips(state.wins.keeper)}${totalBadge(state, 'keeper')}</div>
  </section>

  <section class="table-centre">
    <div class="deck-wrap" title="Cards left in the deck">${cardBackHtml()}<div class="deck-count">${state.deck.length} left</div></div>
    <div class="centre-msg">
      <div class="message" role="status">${state.message}</div>
      <div class="risk-meter" title="Chance the next card busts you">
        <span>BUST RISK ON DRAW</span>
        <div class="risk-bar"><div class="risk-fill" style="width:${risk}%"></div></div>
        <b class="${risk >= 50 ? 'risk-high' : ''}">${risk}%</b>
      </div>
    </div>
    ${peek}
  </section>

  <section class="side you-side ${yourTurn ? 'active-turn' : ''}">
    <div class="side-id"><div class="you-avatar">YOU</div>
      <div><div class="side-name">YOUR HAND</div>
      <div class="mood-chip you-chip">${yourTurn ? 'YOUR TURN — draw, hold, or spend a special' : state.you.held ? 'You are holding' : 'The Keeper is thinking…'}</div></div>
    </div>
    ${handHtml(state, 'you', fx)}
    <div class="side-score">${lanternPips(state.wins.you)}${totalBadge(state, 'you')}</div>
  </section>

  <nav class="controls">
    <button class="btn draw-btn" data-action="draw" ${yourTurn ? '' : 'disabled'}>DRAW <kbd>D</kbd></button>
    <button class="btn hold-btn" data-action="hold" ${yourTurn ? '' : 'disabled'}>HOLD <kbd>H</kbd></button>
    <div class="specials">${specialChips(state)}</div>
  </nav>`;
}

function titleHtml() {
  const fan = [
    { value: 7, suit: 'ember' }, { value: 6, suit: 'tide' },
    { value: 5, suit: 'leaf' }, { value: 3, suit: 'star' },
  ].map((card, i) => `<div class="card-slot fan-${i}">${cardHtml(card)}</div>`).join('');
  return `<div class="overlay title-screen">
    <div class="title-lanterns" aria-hidden="true">🏮 ✦ 🏮 ✦ 🏮</div>
    <h1 class="game-title">EMBERLINE <span>21</span></h1>
    <p class="tagline">A lantern duel against the Ember Keeper.<br>
      Draw toward <b>21</b> — one card too many and your lantern goes out.</p>
    <div class="title-fan">${fan}</div>
    <div class="title-rules">
      <div class="rule-chip"><b>DRAW or HOLD</b><span>Closest to 21 takes the round. Exactly 21 is an Emberline.</span></div>
      <div class="rule-chip"><b>ONE SPECIAL</b><span>Scry the next card, Trade your last, or Frost the Keeper.</span></div>
      <div class="rule-chip"><b>READ HIS MOOD</b><span>Cautious holds 17+, Bold pushes to 19. First to 3 lanterns wins.</span></div>
    </div>
    <button class="btn play-btn" data-action="play">LIGHT THE FIRST LANTERN ▸</button>
    <p class="title-keys">Mouse or keys: <kbd>D</kbd> draw · <kbd>H</kbd> hold · <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> specials · <kbd>M</kbd> mute</p>
  </div>`;
}

function endHtml(state) {
  if (state.screen === 'roundEnd') {
    const won = state.roundWinner === 'you';
    const tied = state.roundWinner === null;
    return `<div class="overlay end-screen round-end">
      <div class="end-emoji" aria-hidden="true">${tied ? '✦' : won ? '🏮' : '🌑'}</div>
      <h2 class="end-title">${tied ? 'DEAD LEVEL' : won ? 'ROUND YOURS' : 'KEEPER TAKES IT'}</h2>
      <p class="end-line">${state.banner}</p>
      <p class="end-score">Lanterns — You ${state.wins.you} · Keeper ${state.wins.keeper} <span>(first to 3)</span></p>
      <button class="btn play-btn" data-action="next">${tied ? 'RELIGHT THE ROUND ▸' : 'NEXT ROUND ▸'}</button>
    </div>`;
  }
  if (state.screen === 'matchEnd') {
    const won = state.matchWinner === 'you';
    const rows = state.history.map((h) =>
      `<div class="history-row"><span>Round ${h.round}</span><b>${h.you} — ${h.keeper}</b><span>${h.winner === 'you' ? '🏮 yours' : h.winner === 'keeper' ? '🌙 his' : '✦ level'}</span></div>`).join('');
    return `<div class="overlay end-screen match-end ${won ? 'won' : 'lost'}">
      <div class="end-emoji" aria-hidden="true">${won ? '🏮🏮🏮' : '🌙🌙🌙'}</div>
      <h2 class="end-title">${won ? 'YOU LIGHT THE SKY' : 'THE KEEPER KEEPS THE DARK'}</h2>
      <p class="end-line">${state.banner}</p>
      <p class="end-score">Final lanterns — You ${state.wins.you} · Keeper ${state.wins.keeper}</p>
      <div class="history">${rows}</div>
      <button class="btn play-btn" data-action="rematch">DUEL AGAIN ▸</button>
    </div>`;
  }
  return '';
}

/** Render the full game into #app. fx.dealt names the side that just drew. */
export function render(state, fx = null) {
  const app = document.getElementById('app');
  const status = document.getElementById('status');
  if (state.screen === 'title') {
    app.innerHTML = titleHtml();
  } else {
    app.innerHTML = tableHtml(state, fx) + endHtml(state);
  }
  if (status) {
    status.textContent = state.screen === 'title'
      ? 'Emberline 21 title screen. Press play to start the lantern duel.'
      : `${state.message} You ${totalOf(state, 'you')}, Keeper ${totalOf(state, 'keeper')}. Lanterns you ${state.wins.you}, Keeper ${state.wins.keeper}.`;
  }
}
