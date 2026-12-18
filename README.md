# Emberline 21

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/qolbyadha14/emberline-21/rank.svg)](https://make.fun/c/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/qolbyadha14/emberline-21/reward.svg)](https://make.fun/c/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entry for [make.fun](https://make.fun/c/best-card-game-20261218-0000) — a
lantern card duel against the Ember Keeper at a night market that only
opens for people who can count to 21 without flinching.

## How to play

Open `game/index.html` in a desktop browser. No build step, no network.

- Best of five rounds: first to light **3 sky-lanterns** wins the duel.
- Each round you both start with two cards from a 28-card deck — four
  original suits (Ember, Tide, Leaf, Star), values 1–7. Turns alternate:
  **DRAW** toward 21 or **HOLD** to lock your total. Exactly 21 is an
  *Emberline* and takes the round at once; over 21 busts.
- Once per round, spend one special instead: **SCRY** (peek at the top
  card), **TRADE** (swap your last card for the top card), or **FROST**
  (freeze the Keeper so he must hold). He has one too.
- The Keeper's mood is printed on the table — Cautious holds at 17+,
  Steady at 18+, Bold pushes to 19+ — so read him, bait him, freeze him
  short. The bust-risk meter shows what the remaining deck can do to you.
- Keys: **D**/Space draw, **H** hold, **1/2/3** specials, **M** mute.
  Mouse works everywhere too.

## Layout

- `game/` — the playable static game (`index.html`, `style.css`, `src/`
  split by job: `cards.js` data, `rules.js` pure rules core, `keeper.js`
  opponent, `render.js` table, `audio.js` synth sounds, `shots.js`
  screenshot scenes, `main.js` turn flow).
- `screenshots/` — cover (a live 19-vs-20 decision), title, win, loss.
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- Any static file server pointed at `game/` works for play-testing.

MIT licensed (see `LICENSE`). Original idea, art, names and sounds —
no commercial game's cards, characters or music anywhere near the table.
