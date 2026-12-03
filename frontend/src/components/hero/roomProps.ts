/* Pixel-art furniture for the room under the sea window: drawn once on a tiny
   canvas and scaled up with `image-rendering: pixelated`. */

type Ctx = CanvasRenderingContext2D;

const INK = '#1E1A2E';
const WOOD = '#7A4A2A';
const WOOD_LIGHT = '#B47A4A';
const WOOD_HI = '#E0AE74';
const WOOD_DARK = '#4E2E16';
const BOX_COLORS = ['#E07A2E', '#3B83C4', '#C8432F', '#3E7A2B', '#F6C445', '#6B4FA0', '#B5643A', '#5DA83A'];
const LABELS = ['#FFF6E0', '#F6C445', '#1E1A2E'];

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rect = (g: Ctx, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};

/** A boardgame box standing up (spine facing out). */
function spine(g: Ctx, x: number, bottom: number, w: number, h: number, col: string, label: string) {
  rect(g, x, bottom - h, w, h, INK);
  rect(g, x + 1, bottom - h + 1, w - 2, h - 1, col);
  rect(g, x + 1, bottom - h + 1, 1, h - 1, 'rgba(255,255,255,.3)');
  rect(g, x + 1, bottom - h + 3, w - 2, 2, label);
}

/** A boardgame box lying flat. */
function flatBox(g: Ctx, x: number, bottom: number, w: number, h: number, col: string, label: string) {
  rect(g, x, bottom - h, w, h, INK);
  rect(g, x + 1, bottom - h + 1, w - 2, h - 1, col);
  rect(g, x + 1, bottom - h + 1, w - 2, 1, 'rgba(255,255,255,.35)');
  rect(g, x + 2 + ((w - 4) >> 2), bottom - h + (h > 4 ? 2 : 1), (w - 4) >> 1, 1, label);
}

function die(g: Ctx, x: number, bottom: number) {
  rect(g, x, bottom - 4, 4, 4, INK);
  rect(g, x, bottom - 4, 3, 3, '#FFF6E0');
  rect(g, x, bottom - 4, 1, 1, '#C8432F');
  rect(g, x + 2, bottom - 2, 1, 1, '#C8432F');
}

function meeple(g: Ctx, x: number, bottom: number, col: string) {
  rect(g, x + 1, bottom - 6, 2, 2, col);
  rect(g, x, bottom - 4, 4, 2, col);
  rect(g, x, bottom - 2, 1, 2, col);
  rect(g, x + 3, bottom - 2, 1, 2, col);
  rect(g, x + 1, bottom - 6, 1, 1, 'rgba(255,255,255,.4)');
}

/** Fill one shelf compartment with a random mix of spines, flat stacks and trinkets. */
function fillShelf(g: Ctx, x0: number, x1: number, bottom: number, maxH: number, R: () => number) {
  let x = x0;
  while (x < x1 - 3) {
    const roll = R();
    const col = BOX_COLORS[(R() * BOX_COLORS.length) | 0];
    const label = LABELS[(R() * LABELS.length) | 0];
    if (roll < 0.62) {
      const w = 3 + ((R() * 3) | 0);
      if (x + w > x1) break;
      spine(g, x, bottom, w, Math.max(8, maxH - ((R() * 6) | 0)), col, label);
      x += w;
    } else if (roll < 0.85 && x1 - x >= 13) {
      const w = Math.min(x1 - x, 12 + ((R() * 6) | 0));
      let b = bottom;
      const n = 2 + ((R() * 2) | 0);
      for (let i = 0; i < n && bottom - b < maxH - 4; i++) {
        const h = 3 + ((R() * 2) | 0);
        const bw = w - ((R() * 3) | 0);
        flatBox(g, x + ((w - bw) >> 1), b, bw, h, BOX_COLORS[(R() * BOX_COLORS.length) | 0], label);
        b -= h;
      }
      if (R() < 0.5) meeple(g, x + (w >> 1) - 2, b, BOX_COLORS[(R() * BOX_COLORS.length) | 0]);
      x += w + 1;
    } else {
      if (R() < 0.5) die(g, x + 1, bottom);
      else meeple(g, x + 1, bottom, col);
      x += 6;
    }
  }
}

/** Tall bookshelf packed with boardgames. 40×100 px. */
export function drawBookshelf(g: Ctx) {
  const W = 40;
  const H = 100;
  const R = rng(42);
  rect(g, 0, 4, W, H - 4, INK);
  rect(g, 1, 5, W - 2, H - 6, WOOD);
  rect(g, 4, 8, W - 8, H - 16, WOOD_DARK);
  // crown
  rect(g, 0, 0, W, 5, INK);
  rect(g, 1, 1, W - 2, 3, WOOD_LIGHT);
  rect(g, 1, 1, W - 2, 1, WOOD_HI);
  const shelves = [27, 47, 67, 87];
  let top = 8;
  for (const s of shelves) {
    fillShelf(g, 4, W - 4, s, s - top - 1, R);
    rect(g, 3, s, W - 6, 3, WOOD_LIGHT);
    rect(g, 3, s, W - 6, 1, WOOD_HI);
    rect(g, 3, s + 2, W - 6, 1, WOOD_DARK);
    top = s + 3;
  }
  // kick plate + feet
  rect(g, 1, H - 6, W - 2, 5, WOOD_LIGHT);
  rect(g, 1, H - 6, W - 2, 1, WOOD_HI);
  rect(g, 3, H - 1, 4, 1, INK);
  rect(g, W - 7, H - 1, 4, 1, INK);
}

/** Side table with a potted plant, a stack of games and a meeple. 40×80 px. */
export function drawSideTable(g: Ctx) {
  const W = 40;
  const top = 44;
  const R = rng(7);
  // plant pot
  rect(g, 2, top - 9, 12, 1, INK);
  rect(g, 2, top - 8, 12, 2, '#D08550');
  rect(g, 3, top - 6, 10, 6, '#B5643A');
  rect(g, 10, top - 6, 2, 6, '#7E4220');
  rect(g, 3, top - 6, 1, 6, INK);
  rect(g, 12, top - 6, 1, 6, INK);
  // monstera-ish leaves
  const leaves: [number, number][] = [
    [7, -10], [6, -12], [8, -13], [5, -15], [9, -16], [7, -18], [4, -19], [10, -20], [7, -22], [3, -14],
    [11, -14], [2, -17], [12, -18], [6, -21], [9, -24], [5, -25], [8, -27], [12, -23], [1, -21], [13, -21],
  ];
  leaves.forEach(([dx, dy], i) => {
    rect(g, dx, top + dy, 2, 2, i % 3 ? '#5DA83A' : '#3E7A2B');
    if (i % 4 === 0) rect(g, dx, top + dy, 1, 1, '#79C24E');
  });
  rect(g, 7, top - 10, 1, 4, '#3E7A2B');
  // stack of games + meeple + die
  let b = top;
  const widths = [20, 18, 21, 16];
  widths.forEach((w, i) => {
    const h = i === 2 ? 5 : 4;
    flatBox(g, 17 + ((21 - w) >> 1), b, w, h, BOX_COLORS[(i * 3 + 1) % BOX_COLORS.length], LABELS[i % 2]);
    b -= h;
  });
  meeple(g, 24, b, '#C8432F');
  die(g, 30, b);
  // table top
  rect(g, 0, top, W, 4, INK);
  rect(g, 1, top, W - 2, 3, WOOD_LIGHT);
  rect(g, 1, top, W - 2, 1, WOOD_HI);
  // drawer + apron
  rect(g, 3, top + 4, W - 6, 7, INK);
  rect(g, 4, top + 4, W - 8, 6, WOOD);
  rect(g, 17, top + 6, 6, 1, '#F6C445');
  // legs
  rect(g, 3, top + 11, 4, 80 - top - 11, INK);
  rect(g, 4, top + 11, 2, 80 - top - 11, WOOD_LIGHT);
  rect(g, W - 7, top + 11, 4, 80 - top - 11, INK);
  rect(g, W - 6, top + 11, 2, 80 - top - 11, WOOD_LIGHT);
  // games stored under the table
  let ub = 80;
  for (let i = 0; i < 3; i++) {
    const w = 22 - i * 3 - ((R() * 2) | 0);
    flatBox(g, 9 + ((22 - w) >> 1), ub, w, 5, BOX_COLORS[(i * 5 + 2) % BOX_COLORS.length], LABELS[(i + 1) % 2]);
    ub -= 5;
  }
}

/** Low wall shelf with a row of games. width×22 px. */
export function drawWallShelf(g: Ctx, width: number) {
  const R = rng(19);
  fillShelf(g, 2, width - 2, 17, 16, R);
  rect(g, 0, 17, width, 4, INK);
  rect(g, 0, 17, width, 3, WOOD_LIGHT);
  rect(g, 0, 17, width, 1, WOOD_HI);
  // brackets
  for (const x of [4, width - 8]) {
    rect(g, x, 21, 4, 1, INK);
    rect(g, x + 1, 21, 2, 1, WOOD_DARK);
  }
}
