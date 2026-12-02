// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds in one round of Chainspell. */
export const ROUND_SECONDS = 90;

/** The grid is always this many columns by this many rows. */
export const GRID = { cols: 4, rows: 4 };

/** A word must be at least this long to count. */
export const MIN_WORD = 3;

/** Longest word the grid search and the hint look for. */
export const MAX_WORD = 7;

/** Chain bonus: a word that starts with the previous word's last letter scores double. */
export const CHAIN_MULTIPLIER = 2;

/** Hint cost, in points; the hint flashes one word the grid holds. */
export const HINT_COST = 5;

/** Length bonuses, added to the letters' values. */
export const LENGTH_BONUS = { 5: 5, 6: 10, 7: 15, 8: 20 };

/** Scrabble-style letter values. */
export const LETTER_VALUE = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** How often each letter is dealt, Scrabble-bag style: vowels stay plentiful. */
export const LETTER_BAG =
  'AAAAAAAAA' + 'BB' + 'CC' + 'DDDD' + 'EEEEEEEEEEEE' + 'FF' + 'GGG' + 'HH' +
  'IIIIIIIII' + 'J' + 'K' + 'LLLL' + 'MM' + 'NNNNNN' + 'OOOOOOOO' + 'PP' + 'Q' +
  'RRRRRR' + 'SSSS' + 'TTTTTT' + 'UUUU' + 'VV' + 'WW' + 'X' + 'YY' + 'Z';

export const PALETTE = {
  backdrop: '#14101f',
  panel: '#221c33',
  panelEdge: '#3a2f55',
  tile: '#2e2745',
  tileEdge: '#4a3f6e',
  tileSelected: '#f2c94c',
  tileHint: '#7ee081',
  text: '#f4f1ea',
  muted: '#a89ec4',
  accent: '#f2c94c',
  chain: '#ff7ab8',
  good: '#7ee081',
  bad: '#ff6b6b',
  timer: '#7ee081',
  timerLow: '#ff6b6b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'chainspell.best';
