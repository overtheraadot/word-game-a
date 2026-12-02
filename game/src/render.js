// The painter: one canvas, four screens. The title screen carries the how-to-play panel so
// the rules, the controls and the chain twist are visible in the first screenshot; the play
// screen shows the grid, the traced word, the timer, the chain and the words already found;
// the end screen shows the final score and the words that earned it.
import { FIELD, GRID, HINT_COST, PALETTE, FONT, ROUND_SECONDS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The grid's tiles, in logical pixels: four tiles of 104 with 12 gaps, centred on the left. */
export const GRID_LAYOUT = { x: 72, y: 150, size: 104, gap: 12 };
/** The three action buttons under the grid. */
export const BUTTONS = {
  submit: { x: 72, y: 620, w: 200, h: 56 },
  clear: { x: 288, y: 620, w: 120, h: 56 },
  hint: { x: 424, y: 620, w: 120, h: 56 },
};

function tileRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  const step = GRID_LAYOUT.size + GRID_LAYOUT.gap;
  return {
    x: GRID_LAYOUT.x + col * step,
    y: GRID_LAYOUT.y + row * step,
    w: GRID_LAYOUT.size,
    h: GRID_LAYOUT.size,
    cx: GRID_LAYOUT.x + col * step + GRID_LAYOUT.size / 2,
    cy: GRID_LAYOUT.y + row * step + GRID_LAYOUT.size / 2,
  };
}

/** Which tile, if any, a logical point falls on; -1 when it falls on none. */
export function tileAt(x, y) {
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
    const r = tileRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

/** Which action button, if any, a logical point falls on. */
export function buttonAt(x, y) {
  for (const [name, b] of Object.entries(BUTTONS)) {
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return name;
  }
  return null;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * (window.devicePixelRatio || 1));
    canvas.height = Math.round(FIELD.height * scale * (window.devicePixelRatio || 1));
    canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  function text(str, x, y, size, color, align = 'left', weight = '400') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function panel(x, y, w, h, fill = PALETTE.panel) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
  }

  function button(name, label, enabled = true) {
    const b = BUTTONS[name];
    ctx.fillStyle = enabled ? (name === 'submit' ? PALETTE.accent : PALETTE.tile) : PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.stroke();
    text(label, b.x + b.w / 2, b.y + 36, 22, name === 'submit' ? '#14101f' : PALETTE.text, 'center', '700');
  }

  function drawTimer(timeLeft) {
    const w = 1160;
    const x = 60;
    const y = 36;
    const frac = Math.max(0, timeLeft / ROUND_SECONDS);
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 14, 7);
    ctx.fill();
    ctx.fillStyle = frac < 0.25 ? PALETTE.timerLow : PALETTE.timer;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(14, w * frac), 14, 7);
    ctx.fill();
    text(`${Math.ceil(timeLeft)}s`, x + w + 14, y + 13, 20, frac < 0.25 ? PALETTE.timerLow : PALETTE.text, 'left', '700');
  }

  function drawGrid(state) {
    // Pass 1: the tile faces.
    for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
      const r = tileRect(i);
      const selected = state.path.indexOf(i);
      const hinted = state.hintPath.includes(i);
      ctx.fillStyle = selected !== -1 ? PALETTE.tileSelected : hinted ? PALETTE.tileHint : PALETTE.tile;
      ctx.strokeStyle = selected !== -1 ? '#fff2c0' : PALETTE.tileEdge;
      ctx.lineWidth = selected !== -1 ? 4 : 2;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 14);
      ctx.fill();
      ctx.stroke();
    }
    // Pass 2: the traced path, under the letters so they stay readable, and stopping
    // short of each tile's centre so it never strikes through a letter.
    if (state.path.length > 1) {
      ctx.strokeStyle = '#14101f';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let n = 0; n < state.path.length - 1; n += 1) {
        const a = tileRect(state.path[n]);
        const b = tileRect(state.path[n + 1]);
        const dx = b.cx - a.cx;
        const dy = b.cy - a.cy;
        const len = Math.hypot(dx, dy);
        const ux = dx / len;
        const uy = dy / len;
        ctx.moveTo(a.cx + ux * 32, a.cy + uy * 32);
        ctx.lineTo(b.cx - ux * 32, b.cy - uy * 32);
      }
      ctx.stroke();
    }
    // Pass 3: the letters, values and selection order, on top.
    for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
      const r = tileRect(i);
      const selected = state.path.indexOf(i);
      text(state.grid[i].letter, r.cx, r.cy + 20, 52, selected !== -1 ? '#14101f' : PALETTE.text, 'center', '800');
      text(String(state.grid[i].value), r.x + r.w - 12, r.y + 24, 16, selected !== -1 ? '#4a3f00' : PALETTE.muted, 'right', '700');
      if (selected !== -1) {
        text(String(selected + 1), r.x + 14, r.y + 24, 16, '#4a3f00', 'left', '700');
      }
    }
  }

  function drawSide(state, best) {
    const x = 600;
    panel(x, 110, 608, 566);
    text('SCORE', x + 28, 152, 18, PALETTE.muted, 'left', '700');
    text(String(state.score), x + 28, 200, 52, PALETTE.text, 'left', '800');
    text(`BEST ${best}`, x + 300, 152, 18, PALETTE.muted, 'left', '700');
    text(state.chain > 0 ? `CHAIN STREAK ${state.chain}` : 'NO CHAIN YET', x + 300, 200, 24, state.chain > 0 ? PALETTE.chain : PALETTE.muted, 'left', '800');
    const word = state.path.map((i) => state.grid[i].letter).join('');
    text('YOUR WORD', x + 28, 252, 18, PALETTE.muted, 'left', '700');
    text(word || '— trace tiles —', x + 28, 296, 40, word ? PALETTE.accent : PALETTE.muted, 'left', '800');
    const chainHint = state.lastLetter
      ? `Chain it: start with ${state.lastLetter} for x2 points!`
      : 'First word sets the chain letter.';
    text(chainHint, x + 28, 330, 19, PALETTE.chain, 'left', '600');
    const color = state.feedbackKind === 'bad' ? PALETTE.bad : state.feedbackKind === 'chain' ? PALETTE.chain : state.feedbackKind === 'good' ? PALETTE.good : PALETTE.muted;
    text(state.feedback, x + 28, 366, 19, color, 'left', '600');
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(x + 28, 392);
    ctx.lineTo(x + 580, 392);
    ctx.stroke();
    text('WORDS FOUND', x + 28, 424, 18, PALETTE.muted, 'left', '700');
    if (state.found.length === 0) {
      text('None yet — your words will list here.', x + 28, 458, 19, PALETTE.muted);
    } else {
      state.found.slice(0, 7).forEach((entry, n) => {
        const y = 458 + n * 30;
        text(`${entry.chained ? 'x2 ' : ''}${entry.word}`, x + 28, y, 21, PALETTE.text, 'left', '700');
        text(`+${entry.points}`, x + 580, y, 21, entry.chained ? PALETTE.chain : PALETTE.good, 'right', '700');
      });
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('CHAINSPELL', 640, 96, 84, PALETTE.accent, 'center', '900');
    text('the word-chain grid game', 640, 132, 26, PALETTE.muted, 'center', '600');
    panel(140, 160, 1000, 300);
    text('HOW TO PLAY', 180, 204, 22, PALETTE.accent, 'left', '800');
    const lines = [
      'Tap tiles next to each other to trace a word of 3+ letters, then SUBMIT (or press Enter).',
      'THE TWIST — the chain: a word that starts with the last letter of your previous',
      'word scores DOUBLE. Keep chaining and your streak grows — every chained word pays double.',
      'Accepted words pop off the grid; fresh letters drop in. Longer words earn bonuses.',
      'One round lasts 90 seconds. Most words wins — best score is saved on this browser.',
    ];
    lines.forEach((line, n) => text(line, 180, 244 + n * 32, 22, PALETTE.text, 'left', '500'));
    text('CONTROLS', 180, 424, 22, PALETTE.accent, 'left', '800');
    text('Mouse: click tiles to trace · Enter: submit · Backspace: undo a tile · H: hint (-5 pts) · P: pause', 180, 452, 20, PALETTE.muted, 'left', '500');
    text('Press SPACE or click anywhere to play', 640, 520, 30, PALETTE.text, 'center', '800');
    if (best > 0) text(`Best score so far: ${best}`, 640, 562, 22, PALETTE.chain, 'center', '700');
    text('A fresh twist on wordplay: every grid is new, every chain is a gamble.', 640, 660, 18, PALETTE.muted, 'center', '500');
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(20,16,31,0.82)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(340, 110, 600, 500);
    text('TIME UP!', 640, 190, 56, PALETTE.accent, 'center', '900');
    text('FINAL SCORE', 640, 244, 20, PALETTE.muted, 'center', '700');
    text(String(state.score), 640, 318, 84, PALETTE.text, 'center', '900');
    if (state.score >= best && state.score > 0) text('NEW BEST!', 640, 360, 26, PALETTE.chain, 'center', '800');
    else text(`Best: ${best}`, 640, 360, 22, PALETTE.muted, 'center', '700');
    text(`Words found: ${state.found.length}  ·  Longest chain streak: ${state.maxChain}`, 640, 404, 20, PALETTE.text, 'center', '600');
    const top = state.found.slice(0, 4);
    top.forEach((entry, n) => {
      text(`${entry.word}  +${entry.points}`, 640, 444 + n * 30, 21, PALETTE.text, 'center', '700');
    });
    text('Press SPACE or click to play again', 640, 576, 24, PALETTE.text, 'center', '800');
  }

  return {
    draw(state, screen, best) {
      ctx.fillStyle = PALETTE.backdrop;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      if (screen === SCREEN_TITLE) {
        drawTitle(state, best);
        return;
      }
      drawTimer(state.timeLeft);
      text('CHAINSPELL', 60, 96, 30, PALETTE.accent, 'left', '900');
      text('trace words · chain them for x2', 290, 94, 18, PALETTE.muted, 'left', '600');
      drawGrid(state);
      button('submit', 'SUBMIT ✓', state.path.length > 0);
      button('clear', 'CLEAR', state.path.length > 0);
      button('hint', `HINT -${HINT_COST}`, state.score >= HINT_COST);
      drawSide(state, best);
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(20,16,31,0.78)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        text('PAUSED', 640, 340, 64, PALETTE.text, 'center', '900');
        text('Press P or SPACE to keep playing', 640, 392, 24, PALETTE.muted, 'center', '600');
      } else if (screen === SCREEN_OVER) {
        drawOver(state, best);
      }
    },
  };
}
