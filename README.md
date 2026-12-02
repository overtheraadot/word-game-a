# Chainspell — the word-chain grid game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/overtheraadot/word-game-a/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/overtheraadot/word-game-a/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Chainspell** is a fast, replayable word game with one twist that changes every decision: **the chain**. Trace words on a 4×4 letter grid — but a word that starts with the last letter of your previous word scores **double**. Do you take the easy word now, or hunt for one that starts with the letter you need?

## How to play

- Click (or tap) tiles next to each other to trace a word of 3+ letters, then press **SUBMIT** (or Enter). Accepted words pop off the grid and fresh letters drop in.
- **Chain rule:** if your word starts with the previous word's last letter, it scores ×2. The streak tracker shows how long your chain runs.
- Longer words earn length bonuses; every letter carries its Scrabble-style value.
- **HINT** (-5 pts) flashes one word the grid holds. **Backspace** undoes a tile, **Esc** clears the trace, **P** pauses.
- One round lasts **90 seconds**. Your best score is saved in the browser.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network, just static files under `game/`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=overtheraa&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
