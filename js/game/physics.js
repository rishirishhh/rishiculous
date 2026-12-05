/**
 * Axis-separated AABB movement against the tile grid.
 * Solid tiles block on all sides; ONEWAY tiles only block a body falling
 * onto them from above.
 */
import { TILE, T } from './level.js';

const SOLID = new Uint8Array(16);
[T.FLOOR, T.RACK, T.CONVEYOR, T.BOOST, T.BLOCK, T.USED].forEach((t) => { SOLID[t] = 1; });

export const isSolid = (t) => SOLID[t] === 1;

export function tileAt(level, tx, ty) {
  if (tx < 0 || tx >= level.w) return T.FLOOR;
  if (ty < 0 || ty >= level.h) return T.EMPTY;
  return level.tiles[ty * level.w + tx];
}

/**
 * Move a body {x,y,w,h,vx,vy} by its velocity for dt seconds.
 * extraVx is added for this move only (conveyor belts).
 * onHead(tx, ty) fires when the body bumps a solid tile from below.
 * Sets body.onGround, body.groundTile, body.hitWall.
 */
export function moveBody(body, level, dt, { extraVx = 0, onHead = null } = {}) {
  // ---- X
  body.hitWall = 0;
  const dx = (body.vx + extraVx) * dt;
  body.x += dx;
  {
    const top = Math.floor(body.y / TILE);
    const bottom = Math.floor((body.y + body.h - 0.01) / TILE);
    if (dx > 0) {
      const tx = Math.floor((body.x + body.w - 0.01) / TILE);
      for (let ty = top; ty <= bottom; ty++) {
        if (isSolid(tileAt(level, tx, ty))) { body.x = tx * TILE - body.w; body.vx = Math.min(0, body.vx); body.hitWall = 1; break; }
      }
    } else if (dx < 0) {
      const tx = Math.floor(body.x / TILE);
      for (let ty = top; ty <= bottom; ty++) {
        if (isSolid(tileAt(level, tx, ty))) { body.x = (tx + 1) * TILE; body.vx = Math.max(0, body.vx); body.hitWall = -1; break; }
      }
    }
  }

  // ---- Y
  const prevBottom = body.y + body.h;
  body.y += body.vy * dt;
  body.onGround = false;
  body.groundTile = T.EMPTY;
  const left = Math.floor(body.x / TILE);
  const right = Math.floor((body.x + body.w - 0.01) / TILE);

  if (body.vy >= 0) {
    const ty = Math.floor((body.y + body.h) / TILE);
    const tileTop = ty * TILE;
    for (let tx = left; tx <= right; tx++) {
      const t = tileAt(level, tx, ty);
      if (isSolid(t) || (t === T.ONEWAY && prevBottom <= tileTop + 0.5)) {
        body.y = tileTop - body.h;
        body.vy = 0;
        body.onGround = true;
        // prefer special surfaces when straddling two tiles
        if (body.groundTile === T.EMPTY || t === T.BOOST || t === T.CONVEYOR) body.groundTile = t;
      }
    }
  } else {
    const ty = Math.floor(body.y / TILE);
    let hit = -1;
    let best = Infinity;
    const cx = body.x + body.w / 2;
    for (let tx = left; tx <= right; tx++) {
      if (isSolid(tileAt(level, tx, ty))) {
        const d = Math.abs((tx + 0.5) * TILE - cx);
        if (d < best) { best = d; hit = tx; }
      }
    }
    if (hit >= 0) {
      body.y = (ty + 1) * TILE;
      body.vy = 0;
      onHead?.(hit, ty);
    }
  }
}

/** Overlap test between two {x,y,w,h} boxes. */
export const overlaps = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export const approach = (v, target, delta) =>
  v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);
