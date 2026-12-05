/**
 * The level: one horizontal run through the résumé.
 *
 *   BOOT → SKILL TREE → AMAZON → AESL (content API) → CRYSTAL (signaling)
 *   → KAFKA → EMBERDB → EDUCATION → SHIP IT
 *
 * Geometry is written with small builder helpers so each section reads like
 * a description of the area rather than a wall of map characters.
 */
export const TILE = 16;
export const ROWS = 15;
export const GROUND = 12; // top row of the normal floor

export const T = {
  EMPTY: 0, FLOOR: 1, RACK: 2, ONEWAY: 3, HAZARD: 4, CONVEYOR: 5, BOOST: 6, BLOCK: 7, USED: 8,
};

export function buildLevel() {
  const W = 312;
  const tiles = new Uint8Array(W * ROWS);
  const entities = [];
  const signs = [];
  const zones = [];

  const set = (x, y, t) => { if (x >= 0 && x < W && y >= 0 && y < ROWS) tiles[y * W + x] = t; };
  const fill = (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t); };
  const ground = (x0, x1, top = GROUND) => fill(x0, top, x1, ROWS - 1, T.FLOOR);
  const pillar = (x, top, w = 2) => fill(x, top, x + w - 1, ROWS - 1, T.RACK);
  const ledge = (x, y, len) => fill(x, y, x + len - 1, y, T.ONEWAY);
  const hazardPit = (x0, x1) => fill(x0, ROWS - 1, x1, ROWS - 1, T.HAZARD);
  const add = (type, props) => entities.push({ type, ...props });
  const commits = (x0, x1, y) => { for (let x = x0; x <= x1; x++) add('commit', { tx: x, ty: y }); };
  const sign = (x, y, text) => signs.push({ tx: x, ty: y, text });
  const zone = (x, name) => zones.push({ tx: x, name });

  // ------------------------------------------------------------ BOOT (0–27)
  zone(0, 'BOOT');
  fill(0, 0, 0, ROWS - 1, T.FLOOR);           // left wall
  ground(0, 25);
  add('spawn', { tx: 3, ty: GROUND });
  sign(8, 5, 'KAVYA · BACKEND ENGINEER');
  add('terminal', { tx: 11, id: 'about' });
  sign(18, 7, 'GO · DISTRIBUTED SYSTEMS');
  commits(13, 15, 10);
  pillar(18, 10);
  commits(18, 19, 8);
  // 2-tile gap at 26–27

  // ------------------------------------------------------------ SKILL TREE (28–74)
  zone(28, 'SKILL TREE');
  ground(28, 74);
  sign(33, 5, 'SKILL TREE · HIT THE BLOCKS');
  [38, 42, 46, 50, 54].forEach((x, i) => { set(x, 8, T.BLOCK); add('skillblock', { tx: x, ty: 8, id: i }); });
  add('bug', { tx: 44, ty: GROUND });
  ledge(58, 10, 4);
  ledge(63, 8, 5);
  commits(63, 67, 7);
  add('bug', { tx: 69, ty: GROUND });
  // 3-tile pit at 75–77

  // ------------------------------------------------------------ AMAZON (78–109)
  zone(78, 'AMAZON · 2023');
  ground(78, 84);
  sign(81, 4, 'AMAZON · SDE INTERN · 2023');
  add('terminal', { tx: 82, id: 'amazon' });
  hazardPit(85, 106);
  pillar(87, 10); pillar(91, 9); pillar(95, 10); pillar(99, 8); pillar(103, 10);
  [[86, 9], [88, 8], [90, 7], [92, 7], [94, 8], [96, 8], [98, 7], [100, 6], [102, 7], [104, 8]]
    .forEach(([x, y]) => add('money', { tx: x, ty: y, value: 35 }));
  sign(95, 4, 'COLLECT $350K / MONTH');

  // ------------------------------------------------------------ AESL · CONTENT API (107–146)
  zone(107, 'AESL · 2024-NOW');
  ground(107, 138);
  add('checkpoint', { tx: 109 });
  sign(115, 4, 'AESL · SOFTWARE ENGINEER');
  add('terminal', { tx: 114, id: 'aesl' });
  add('terminal', { tx: 123, id: 'content' });
  sign(127, 6, 'CONTENT API · REDIS CACHE');
  add('bug', { tx: 129, ty: GROUND });
  fill(132, GROUND, 137, GROUND, T.BOOST);
  sign(135, 8, 'CACHE HIT > -55% LATENCY');
  hazardPit(139, 146);
  commits(140, 145, 9);
  ground(147, 152);

  // ------------------------------------------------------------ CRYSTAL · SIGNALING (147–178)
  zone(147, 'CRYSTAL · WEBRTC');
  sign(150, 4, 'CRYSTAL · WEBRTC SIGNALING');
  add('terminal', { tx: 149, id: 'crystal' });
  hazardPit(153, 176);
  // Opposite-phase relays: when one reaches the middle, so does the other
  add('mover', { tx0: 153, tx1: 159, ty: 10, w: 4, period: 4.2, phase: 0, label: 'NODE A' });
  add('mover', { tx0: 164, tx1: 170, ty: 9, w: 4, period: 4.2, phase: Math.PI, label: 'NODE B' });
  sign(165, 4, 'PUB/SUB · 500+ SESSIONS/DAY');
  commits(162, 164, 6);
  ground(177, 222);

  // ------------------------------------------------------------ KAFKA (177–216)
  zone(177, 'KAFKA PIPELINE');
  add('checkpoint', { tx: 179 });
  sign(185, 4, 'KAFKA · 250K EVENTS/DAY');
  add('terminal', { tx: 183, id: 'kafka' });
  fill(188, GROUND, 199, GROUND, T.CONVEYOR);
  add('emitter', { tx0: 188, tx1: 200, ty: GROUND, start: 1042 });
  // elevated belts over a pit
  fill(201, GROUND, 216, ROWS - 1, T.EMPTY);
  hazardPit(201, 216);
  fill(203, 10, 208, 10, T.CONVEYOR);
  add('emitter', { tx0: 203, tx1: 209, ty: 10, start: 2210 });
  fill(211, 9, 216, 9, T.CONVEYOR);
  add('emitter', { tx0: 211, tx1: 217, ty: 9, start: 3307 });
  sign(209, 5, 'ORDERED · AT-LEAST-ONCE');
  add('bug', { tx: 220, ty: GROUND });

  // ------------------------------------------------------------ EMBERDB (217–250)
  zone(222, 'EMBERDB · RAFT');
  fill(223, GROUND, 248, ROWS - 1, T.EMPTY);
  sign(219, 5, 'EMBERDB · RAFT KV STORE');
  add('terminal', { tx: 221, id: 'ember' });
  hazardPit(223, 248);
  add('node', { tx: 224, ty: 10, w: 4, label: 'NODE 1' });
  add('node', { tx: 231, ty: 10, w: 4, label: 'LEADER', fails: true });
  add('node', { tx: 238, ty: 10, w: 4, label: 'NODE 3' });
  add('node', { tx: 245, ty: 10, w: 3, label: 'REPLICA' });
  sign(236, 5, 'QUORUM 2/3 · SURVIVES 1 FAILURE');
  commits(229, 230, 8);
  commits(236, 237, 8);
  ground(249, 311);

  // ------------------------------------------------------------ EDUCATION + ACHIEVEMENTS (249–289)
  zone(249, 'PEC · B.TECH CSE');
  add('checkpoint', { tx: 251 });
  sign(258, 4, 'PEC CHANDIGARH · B.TECH CSE');
  add('terminal', { tx: 256, id: 'education' });
  ledge(264, 10, 3);
  add('trophy', { tx: 265, ty: 9, id: 0 });
  ledge(269, 8, 3);
  add('trophy', { tx: 270, ty: 7, id: 1 });
  ledge(274, 6, 3);
  add('trophy', { tx: 275, ty: 5, id: 2 });
  sign(270, 3, 'ACHIEVEMENTS');
  add('bug', { tx: 283, ty: GROUND });

  // ------------------------------------------------------------ SHIP IT (290–311)
  zone(290, 'SHIP IT');
  sign(294, 6, 'DEPLOY TO PRODUCTION >');
  add('goal', { tx: 302 });
  fill(W - 1, 0, W - 1, ROWS - 1, T.FLOOR); // right wall

  return { w: W, h: ROWS, tiles, entities, signs, zones };
}
