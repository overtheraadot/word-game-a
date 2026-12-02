// Chainspell's world: a 4x4 grid of letters, a path the player traces through it, and the
// chain rule that makes it a game instead of a word search. A word that starts with the
// previous accepted word's last letter is a CHAIN and scores double. Accepted words pop
// their tiles; the letters above fall and fresh ones drop in from the top.
import {
  CHAIN_MULTIPLIER, GRID, HINT_COST, LENGTH_BONUS, LETTER_BAG, LETTER_VALUE,
  MAX_WORD, MIN_WORD, ROUND_SECONDS, STEP,
} from './config.js';
import { DICTIONARY } from './words.js';

export const EVENT_WORD = 1;
export const EVENT_BAD = 2;
export const EVENT_OVER = 4;

const CELLS = GRID.cols * GRID.rows;

/** Letters dealt so far this game, so the grid never repeats a wordless deal twice in a row. */
function dealLetter(random) {
  return LETTER_BAG[Math.floor(random() * LETTER_BAG.length)];
}

function neighbours(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const c = col + dc;
      const r = row + dr;
      if (c >= 0 && c < GRID.cols && r >= 0 && r < GRID.rows) out.push(r * GRID.cols + c);
    }
  }
  return out;
}

/**
 * Depth-first search for any dictionary word the grid holds, longest first. Used by the
 * hint and by the screenshot autopilot, so a staged scene always shows a real word.
 */
export function findWordPath(grid, random) {
  const letters = grid.map((tile) => tile.letter);
  const order = [...Array(CELLS).keys()];
  // Shuffle the starts so the same grid can surface different words.
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const prefixes = new Set();
  for (const word of DICTIONARY) {
    for (let n = 1; n < word.length; n += 1) prefixes.add(word.slice(0, n));
  }
  for (let want = MAX_WORD; want >= MIN_WORD; want -= 1) {
    for (const start of order) {
      const path = [start];
      const word = letters[start];
      const found = search(path, word);
      if (found) return found;
    }
    function search(path, word) {
      if (word.length === want) return DICTIONARY.has(word) ? [...path] : null;
      if (word.length >= want || !prefixes.has(word)) return null;
      for (const next of neighbours(path[path.length - 1])) {
        if (path.includes(next)) continue;
        const grown = search([...path, next], word + letters[next]);
        if (grown) return grown;
      }
      return null;
    }
  }
  return null;
}

export function createWorld(random) {
  const state = {
    grid: [],
    path: [],
    score: 0,
    chain: 0,
    maxChain: 0,
    lastLetter: '',
    found: [],
    timeLeft: ROUND_SECONDS,
    feedback: '',
    feedbackKind: '',
    hintPath: [],
    hintTimer: 0,
    over: false,
  };

  /** Re-deal tiles until the grid holds at least one word, so a player never gets stuck. */
  function ensurePlayable() {
    for (let round = 0; round < 12; round += 1) {
      if (findWordPath(state.grid, random)) return;
      for (let n = 0; n < 4; n += 1) {
        const index = Math.floor(random() * CELLS);
        const letter = dealLetter(random);
        state.grid[index] = { letter, value: LETTER_VALUE[letter] };
      }
    }
  }

  function fillGrid() {
    state.grid = [];
    for (let i = 0; i < CELLS; i += 1) {
      const letter = dealLetter(random);
      state.grid.push({ letter, value: LETTER_VALUE[letter] });
    }
    ensurePlayable();
  }

  /** Drop fresh letters into the holes left by an accepted word, column by column. */
  function refill(used) {
    const usedSet = new Set(used);
    for (let col = 0; col < GRID.cols; col += 1) {
      const kept = [];
      for (let row = GRID.rows - 1; row >= 0; row -= 1) {
        const index = row * GRID.cols + col;
        if (!usedSet.has(index)) kept.push(state.grid[index]);
      }
      for (let row = GRID.rows - 1; row >= 0; row -= 1) {
        const index = row * GRID.cols + col;
        const fromKept = kept[GRID.rows - 1 - row];
        if (fromKept) state.grid[index] = fromKept;
        else {
          const letter = dealLetter(random);
          state.grid[index] = { letter, value: LETTER_VALUE[letter] };
        }
      }
    }
  }

  function currentWord() {
    return state.path.map((i) => state.grid[i].letter).join('');
  }

  function wordScore(word) {
    let points = state.path.reduce((sum, i) => sum + state.grid[i].value, 0);
    points += LENGTH_BONUS[word.length] ?? 0;
    return points;
  }

  const world = {
    state,
    random,

    reset() {
      fillGrid();
      state.path = [];
      state.score = 0;
      state.chain = 0;
      state.maxChain = 0;
      state.lastLetter = '';
      state.found = [];
      state.timeLeft = ROUND_SECONDS;
      state.feedback = 'Trace a word — tap tiles, then SUBMIT.';
      state.feedbackKind = '';
      state.hintPath = [];
      state.hintTimer = 0;
      state.over = false;
    },

    /** Tap a tile: extend the path, rewind it to that tile, or start a fresh path there. */
    select(index) {
      if (state.over) return;
      const at = state.path.indexOf(index);
      if (at !== -1) {
        state.path = state.path.slice(0, at + 1);
        return;
      }
      const last = state.path[state.path.length - 1];
      if (last === undefined || neighbours(last).includes(index)) {
        state.path.push(index);
      } else {
        state.path = [index];
      }
      state.hintPath = [];
    },

    backspace() {
      state.path.pop();
    },

    clearPath() {
      state.path = [];
    },

    currentWord,

    /** Score the traced word, or say why it does not count. */
    submit() {
      if (state.over || state.path.length === 0) return 0;
      const word = currentWord();
      if (word.length < MIN_WORD) {
        state.feedback = `"${word}" is too short — words need ${MIN_WORD}+ letters.`;
        state.feedbackKind = 'bad';
        return EVENT_BAD;
      }
      if (!DICTIONARY.has(word)) {
        state.feedback = `"${word}" is not in the wordbook. Try another.`;
        state.feedbackKind = 'bad';
        return EVENT_BAD;
      }
      const chained = state.lastLetter !== '' && word[0] === state.lastLetter;
      let points = wordScore(word);
      if (chained) {
        points *= CHAIN_MULTIPLIER;
        state.chain += 1;
        state.maxChain = Math.max(state.maxChain, state.chain);
      } else {
        state.chain = 0;
      }
      state.score += points;
      state.lastLetter = word[word.length - 1];
      state.found.unshift({ word, points, chained });
      if (state.found.length > 8) state.found.pop();
      state.feedback = chained
        ? `CHAIN x${CHAIN_MULTIPLIER}! "${word}" +${points} — next word must start with ${state.lastLetter}.`
        : `"${word}" +${points}. Start the next word with ${state.lastLetter} to chain it!`;
      state.feedbackKind = chained ? 'chain' : 'good';
      const used = [...state.path];
      state.path = [];
      refill(used);
      ensurePlayable();
      return EVENT_WORD;
    },

    /** Flash one word the grid holds, for a few points. */
    hint() {
      if (state.over) return 0;
      if (state.score < HINT_COST) {
        state.feedback = `A hint costs ${HINT_COST} points — earn some first.`;
        state.feedbackKind = 'bad';
        return EVENT_BAD;
      }
      const path = findWordPath(state.grid, random);
      if (!path) {
        state.feedback = 'No word found on this grid — submit anything to shuffle it.';
        state.feedbackKind = 'bad';
        return EVENT_BAD;
      }
      state.score -= HINT_COST;
      state.hintPath = path;
      state.hintTimer = 2.5;
      state.feedback = `Hint: ${path.map((i) => state.grid[i].letter).join('')} — trace it, fast!`;
      state.feedbackKind = 'good';
      return EVENT_WORD;
    },

    /** One fixed step of the clock; the round ends when the timer hits zero. */
    step(dt) {
      if (state.over) return 0;
      state.timeLeft -= dt;
      if (state.hintTimer > 0) {
        state.hintTimer -= dt;
        if (state.hintTimer <= 0) state.hintPath = [];
      }
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.over = true;
        state.path = [];
        return EVENT_OVER;
      }
      return 0;
    },
  };

  world.reset();
  return world;
}

export { STEP };
