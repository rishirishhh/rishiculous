/**
 * Pixel art, generated at load time from character maps and small drawing
 * routines. No image files.
 */
import { drawText } from './font.js';

export const PAL = {
  k: '#0B0E14', // outline
  h: '#2A2238', // hair
  s: '#F1C6A5', // skin
  S: '#D9A584', // skin shade
  e: '#0B0E14', // eye
  b: '#3B82F6', // hoodie
  B: '#2563EB', // hoodie shade
  w: '#F8FAFC', // white
  p: '#334155', // pants
  y: '#FACC15', // gold
  o: '#F59E0B', // amber
  g: '#4ADE80', // green
  G: '#16A34A', // green dark
  r: '#EF4444', // red
  R: '#B91C1C', // red dark
  c: '#22D3EE', // cyan
  l: '#93C5FD', // light blue
};

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Build a sprite from rows of palette characters ('.' = transparent). */
export function fromMap(rows, pal = PAL) {
  const w = rows[0].length;
  rows.forEach((r, i) => {
    if (r.length !== w) throw new Error(`sprite row ${i} has width ${r.length}, expected ${w}: "${r}"`);
  });
  const c = canvas(w, rows.length);
  const g = c.getContext('2d');
  rows.forEach((row, y) => {
    for (let x = 0; x < w; x++) {
      const col = pal[row[x]];
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  });
  return c;
}

/* ---------------------------------------------------------------- player */
const BODY = [
  '...kkkkkk...',
  '..khhhhhhk..',
  '.khhhhhhhhk.',
  '.khhssssshk.',
  '.khsessesSk.',
  '.kssssssssk.',
  '..kssSSssk..',
  '..kbbbbbbk..',
  '.kbbbwwbbbk.',
  'kbbBbwwbBbbk',
  'ksbBbbbbbBsk',
  '.kkbbbbbbkk.',
];
const LEGS = {
  idle: ['..kppkkppk..', '..kpk..kpk..', '..kwk..kwk..', '..kkk..kkk..'],
  run1: ['..kppkkppk..', '.kppk..kppk.', '.kwwk...kwk.', '.kkkk...kkk.'],
  run2: ['..kppkkppk..', '...kppkpk...', '...kwwkwk...', '...kkkkkk...'],
  run3: ['..kppkkppk..', '.kpk...kppk.', '.kwk...kwwk.', '.kkk...kkkk.'],
  jump: ['..kppkkppk..', '.kppk..kppk.', 'kwwk....kwwk', 'kkkk....kkkk'],
};
const BLINK = BODY.map((r, i) => (i === 4 ? '.khsSssSsSk.' : r));

/* ---------------------------------------------------------------- bug */
const BUG_TOP = [
  '..k......k..',
  '...k....k...',
  '...kkkkkk...',
  '..krrrrrrk..',
  '.krrwrrwrrk.',
  '.krRrrrrRrk.',
];
const BUG_LEGS = [
  ['.kkrkkkkrkk.', '..k.k..k.k..'],
  ['.kkkrkkrkkk.', '.k.k....k.k.'],
];

/* ---------------------------------------------------------------- items */
const COMMIT = [
  '..kkkk..',
  '.kggggk.',
  'kggkkggk',
  'kgkwwkgk',
  'kgkwwkgk',
  'kggkkggk',
  '.kggggk.',
  '..kkkk..',
];
const TROPHY = [
  'kkkkkkkkkkkk',
  'kyyyyyyyyyyk',
  'kykyywyyykyk',
  'kykyywyyykyk',
  '.kkyywyyykk.',
  '..kyyyyyyk..',
  '...kyyyyk...',
  '....kyyk....',
  '....kyyk....',
  '...kkyykk...',
  '..kooooook..',
  '..kkkkkkkk..',
];

function moneySprite() {
  const c = canvas(10, 10);
  const g = c.getContext('2d');
  g.fillStyle = PAL.k;
  g.fillRect(2, 0, 6, 10); g.fillRect(0, 2, 10, 6); g.fillRect(1, 1, 8, 8);
  g.fillStyle = PAL.y;
  g.fillRect(3, 1, 4, 8); g.fillRect(1, 3, 8, 4); g.fillRect(2, 2, 6, 6);
  g.fillStyle = '#FDE68A';
  g.fillRect(3, 2, 2, 1);
  drawText(g, '$', 3, 1, '#92400E', { shadow: null });
  return c;
}

/* ---------------------------------------------------------------- tiles */
function tile(draw) {
  const c = canvas(16, 16);
  draw(c.getContext('2d'));
  return c;
}
const rect = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

function buildTiles() {
  const floorInner = tile((g) => {
    rect(g, '#141A26', 0, 0, 16, 16);
    rect(g, '#1A2232', 1, 1, 14, 14);
    rect(g, '#0F141D', 0, 15, 16, 1);
    rect(g, '#0F141D', 15, 0, 1, 16);
    rect(g, '#222C3F', 2, 2, 1, 1); rect(g, '#222C3F', 13, 2, 1, 1);
    rect(g, '#222C3F', 2, 13, 1, 1); rect(g, '#222C3F', 13, 13, 1, 1);
  });
  const floorTop = tile((g) => {
    g.drawImage(floorInner, 0, 0);
    rect(g, '#3B4A63', 0, 0, 16, 3);
    rect(g, '#5B6E8C', 0, 0, 16, 1);
    rect(g, '#1E293B', 0, 3, 16, 1);
    // hazard-free walkway stripe
    rect(g, '#2B3A55', 3, 1, 3, 1); rect(g, '#2B3A55', 10, 1, 3, 1);
  });
  const rackInner = tile((g) => {
    rect(g, '#0E1320', 0, 0, 16, 16);
    rect(g, '#1F2A3D', 0, 0, 1, 16); rect(g, '#1F2A3D', 15, 0, 1, 16);
    for (let y = 1; y < 16; y += 5) {
      rect(g, '#182134', 2, y, 12, 4);
      rect(g, '#0A0F19', 3, y + 1, 7, 1);
      rect(g, '#0A0F19', 3, y + 2, 7, 1);
      rect(g, '#14532D', 12, y + 1, 1, 1);
    }
  });
  const rackTop = tile((g) => {
    g.drawImage(rackInner, 0, 0);
    rect(g, '#475569', 0, 0, 16, 2);
    rect(g, '#64748B', 0, 0, 16, 1);
  });
  const oneway = tile((g) => {
    rect(g, '#64748B', 0, 0, 16, 1);
    rect(g, '#475569', 0, 1, 16, 3);
    for (let x = 1; x < 16; x += 4) rect(g, '#1E293B', x, 2, 2, 1);
    rect(g, '#334155', 2, 4, 1, 3); rect(g, '#334155', 13, 4, 1, 3);
  });
  const hazard = tile((g) => {
    for (let x = 0; x < 16; x++) rect(g, ((x >> 1) & 1) ? '#FACC15' : '#111827', x, 13, 1, 3);
    rect(g, '#1F2937', 0, 9, 16, 2);
    rect(g, '#1F2937', 0, 5, 16, 1);
    rect(g, '#F97316', 4, 9, 3, 2); rect(g, '#F97316', 11, 5, 2, 1);
  });
  const conveyor = tile((g) => {
    rect(g, '#1E293B', 0, 0, 16, 16);
    rect(g, '#0F172A', 0, 5, 16, 11);
    rect(g, '#334155', 0, 0, 16, 5);
    rect(g, '#64748B', 0, 0, 16, 1);
    for (let x = 2; x < 16; x += 6) { rect(g, '#475569', x, 8, 3, 3); rect(g, '#0B0E14', x + 1, 9, 1, 1); }
  });
  const boost = tile((g) => {
    rect(g, '#0B1222', 0, 0, 16, 16);
    rect(g, '#1E3A8A', 0, 0, 16, 5);
    rect(g, '#60A5FA', 0, 0, 16, 1);
    rect(g, '#141A26', 0, 5, 16, 11);
    rect(g, '#1D4ED8', 1, 6, 14, 1);
  });
  const block = tile((g) => {
    rect(g, '#0B0E14', 0, 0, 16, 16);
    rect(g, '#2563EB', 1, 1, 14, 14);
    rect(g, '#3B82F6', 1, 1, 14, 2);
    rect(g, '#93C5FD', 1, 1, 14, 1);
    rect(g, '#1E40AF', 1, 13, 14, 2);
    // "</>"
    const px = [[4, 5], [3, 6], [3, 7], [4, 8], [11, 5], [12, 6], [12, 7], [11, 8], [9, 4], [9, 5], [8, 6], [8, 7], [7, 8], [7, 9]];
    px.forEach(([x, y]) => rect(g, '#F8FAFC', x, y + 1, 1, 1));
    [[2, 2], [13, 2], [2, 12], [13, 12]].forEach(([x, y]) => rect(g, '#93C5FD', x, y, 1, 1));
  });
  const used = tile((g) => {
    rect(g, '#0B0E14', 0, 0, 16, 16);
    rect(g, '#1E293B', 1, 1, 14, 14);
    rect(g, '#334155', 1, 1, 14, 1);
    [[3, 3], [12, 3], [3, 12], [12, 12]].forEach(([x, y]) => rect(g, '#475569', x, y, 1, 1));
  });
  return { floorInner, floorTop, rackInner, rackTop, oneway, hazard, conveyor, boost, block, used };
}

export function buildSprites() {
  const player = {
    idle: fromMap([...BODY, ...LEGS.idle]),
    blink: fromMap([...BLINK, ...LEGS.idle]),
    run: [fromMap([...BODY, ...LEGS.run1]), fromMap([...BODY, ...LEGS.run2]), fromMap([...BODY, ...LEGS.run3]), fromMap([...BODY, ...LEGS.run2])],
    jump: fromMap([...BODY, ...LEGS.jump]),
  };
  const bug = BUG_LEGS.map((legs) => fromMap([...BUG_TOP, ...legs]));
  return {
    player,
    bug,
    commit: fromMap(COMMIT),
    trophy: fromMap(TROPHY),
    money: moneySprite(),
    tiles: buildTiles(),
  };
}
