/**
 * Draws the world at a fixed 384×216 internal resolution; CSS scales the
 * canvas up with nearest-neighbour filtering for crisp pixels.
 */
import { TILE, ROWS, T } from './level.js';
import { VIEW_W, VIEW_H } from './world.js';
import { drawText, textCanvas, textWidth } from './font.js';
import { buildSprites } from './sprites.js';
import { tileAt, isSolid } from './physics.js';

const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

function layer(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}

export class Renderer {
  constructor(canvas, world, { reducedMotion = false } = {}) {
    this.canvas = canvas;
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.world = world;
    this.reducedMotion = reducedMotion;
    this.sprites = buildSprites();
    this.touchMode = false;
    this.buildBackground();
    this.signGeometry = world.level.signs.map((s) => {
      const text = textCanvas(s.text, '#BFDBFE');
      const w = text.width + 9;
      const x = Math.round(s.tx * TILE + 8 - w / 2);
      const y = s.ty * TILE;
      const postL = x + 4;
      const postR = x + w - 6;
      const ground = (px) => world.surfaceY(Math.floor(px / TILE), s.ty + 1);
      return { text, x, y, w, h: 13, postL, postR, gL: ground(postL), gR: ground(postR) };
    });
  }

  /* ------------------------------------------------------------ background */

  buildBackground() {
    this.sky = layer(VIEW_W, VIEW_H, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#04060C');
      grad.addColorStop(0.6, '#0A1020');
      grad.addColorStop(1, '#101A33');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      const glow = g.createRadialGradient(w * 0.5, h * 1.05, 10, w * 0.5, h * 1.05, w * 0.7);
      glow.addColorStop(0, 'rgba(59,130,246,0.18)');
      glow.addColorStop(1, 'rgba(59,130,246,0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, w, h);
    });

    this.stars = Array.from({ length: 80 }, (_, i) => ({
      x: hash(i, 1) * VIEW_W * 2, y: hash(i, 2) * 120, b: 0.3 + hash(i, 3) * 0.7, s: hash(i, 4) * 6,
    }));

    // Far skyline: data-center blocks with lit windows
    this.far = layer(768, VIEW_H, (g, w, h) => {
      let x = 0;
      let i = 0;
      while (x < w) {
        const bw = 30 + Math.floor(hash(i, 7) * 50);
        const bh = 50 + Math.floor(hash(i, 8) * 80);
        g.fillStyle = '#0A1122';
        g.fillRect(x, h - bh, bw, bh);
        for (let wy = h - bh + 6; wy < h - 6; wy += 6) {
          for (let wx = x + 4; wx < x + bw - 4; wx += 5) {
            const r = hash(wx, wy);
            if (r > 0.7) { g.fillStyle = r > 0.95 ? '#3B82F6' : '#16244A'; g.fillRect(wx, wy, 2, 2); }
          }
        }
        if (hash(i, 9) > 0.5) { g.fillStyle = '#16244A'; g.fillRect(x + bw / 2, h - bh - 10, 1, 10); g.fillStyle = '#EF4444'; g.fillRect(x + bw / 2, h - bh - 11, 1, 1); }
        x += bw + 6 + Math.floor(hash(i, 10) * 20);
        i++;
      }
    });

    // Mid layer: rack rows and hanging cables
    this.mid = layer(768, VIEW_H, (g, w, h) => {
      for (let x = 0; x < w; x += 44) {
        const rh = 70 + Math.floor(hash(x, 3) * 40);
        g.fillStyle = '#0C1428';
        g.fillRect(x, h - rh, 34, rh);
        g.fillStyle = '#111C36';
        for (let y = h - rh + 4; y < h - 4; y += 5) g.fillRect(x + 3, y, 28, 3);
        for (let y = h - rh + 5; y < h - 4; y += 5) {
          if (hash(x, y) > 0.55) { g.fillStyle = hash(y, x) > 0.8 ? '#1D4ED8' : '#14532D'; g.fillRect(x + 28, y, 1, 1); }
        }
      }
      g.strokeStyle = '#0E1830';
      g.lineWidth = 1;
      for (let x = 0; x < w; x += 96) {
        g.beginPath();
        g.moveTo(x, 0);
        g.quadraticCurveTo(x + 48, 34 + hash(x, 1) * 20, x + 96, 0);
        g.stroke();
      }
    });
  }

  drawBackground(ctx, cam) {
    ctx.drawImage(this.sky, 0, 0);
    const t = this.world.time;
    for (const s of this.stars) {
      const x = ((s.x - cam.x * 0.04) % (VIEW_W * 2) + VIEW_W * 2) % (VIEW_W * 2);
      if (x > VIEW_W) continue;
      const tw = this.reducedMotion ? 1 : 0.6 + 0.4 * Math.sin(t * 2 + s.s);
      ctx.globalAlpha = s.b * tw;
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(Math.round(x), Math.round(s.y), 1, 1);
    }
    ctx.globalAlpha = 1;
    const par = (img, f, yOff) => {
      const off = -((cam.x * f) % img.width) - (cam.x * f < 0 ? img.width : 0);
      const y = Math.round(yOff - cam.y * f * 0.5);
      for (let x = Math.floor(off); x < VIEW_W; x += img.width) ctx.drawImage(img, x, y);
    };
    par(this.far, 0.15, 10);
    par(this.mid, 0.4, 24);
  }

  /* ------------------------------------------------------------ tiles */

  drawTiles(ctx, cam) {
    const L = this.world.level;
    const tiles = this.sprites.tiles;
    const t = this.world.time;
    const x0 = Math.max(0, Math.floor(cam.x / TILE));
    const x1 = Math.min(L.w - 1, Math.floor((cam.x + VIEW_W) / TILE));
    const y0 = Math.max(0, Math.floor(cam.y / TILE));
    const y1 = Math.min(ROWS - 1, Math.floor((cam.y + VIEW_H) / TILE));

    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const id = L.tiles[ty * L.w + tx];
        if (id === T.EMPTY) continue;
        const sx = tx * TILE - cam.x;
        const sy = ty * TILE - cam.y;
        const above = tileAt(L, tx, ty - 1);
        switch (id) {
          case T.FLOOR: ctx.drawImage(isSolid(above) ? tiles.floorInner : tiles.floorTop, sx, sy); break;
          case T.RACK: {
            ctx.drawImage(above === T.RACK ? tiles.rackInner : tiles.rackTop, sx, sy);
            // blinking status LEDs
            for (let k = 0; k < 3; k++) {
              const ph = hash(tx * 3 + k, ty);
              if (Math.sin(t * (2 + ph * 3) + ph * 20) > 0.2) {
                ctx.fillStyle = ph > 0.85 ? '#F59E0B' : '#4ADE80';
                ctx.fillRect(sx + 12, sy + 2 + k * 5, 1, 1);
              }
            }
            break;
          }
          case T.ONEWAY: ctx.drawImage(tiles.oneway, sx, sy); break;
          case T.HAZARD: {
            ctx.drawImage(tiles.hazard, sx, sy);
            if (!this.reducedMotion && hash(tx, Math.floor(t * 12)) > 0.7) {
              ctx.fillStyle = hash(tx, Math.floor(t * 30)) > 0.5 ? '#FDE68A' : '#F97316';
              const px = Math.floor(hash(tx, Math.floor(t * 20)) * 14);
              ctx.fillRect(sx + px, sy + 6 + Math.floor(hash(px, tx) * 4), 2, 1);
              ctx.fillRect(sx + px + 1, sy + 4 + Math.floor(hash(tx, px) * 4), 1, 1);
            }
            break;
          }
          case T.CONVEYOR: {
            ctx.drawImage(tiles.conveyor, sx, sy);
            const off = Math.floor((t * 55) % 6);
            ctx.fillStyle = '#94A3B8';
            for (let cx = -6 + off; cx < 16; cx += 6) {
              if (cx >= 0 && cx < 15) { ctx.fillRect(sx + cx, sy + 1, 1, 1); ctx.fillRect(sx + cx + 1, sy + 2, 1, 1); ctx.fillRect(sx + cx, sy + 3, 1, 1); }
            }
            break;
          }
          case T.BOOST: {
            ctx.drawImage(tiles.boost, sx, sy);
            const pulse = (Math.sin(t * 8 - tx) + 1) / 2;
            ctx.globalAlpha = 0.4 + pulse * 0.6;
            ctx.fillStyle = '#BFDBFE';
            for (const ax of [3, 9]) { ctx.fillRect(sx + ax, sy + 1, 1, 1); ctx.fillRect(sx + ax + 1, sy + 2, 1, 1); ctx.fillRect(sx + ax, sy + 3, 1, 1); }
            ctx.globalAlpha = 1;
            break;
          }
          case T.BLOCK:
          case T.USED: {
            const b = this.world.blocks.get(ty * L.w + tx);
            const bump = b && b.bump > 0 ? -Math.round(Math.sin((b.bump / 0.2) * Math.PI) * 4) : 0;
            ctx.drawImage(id === T.BLOCK ? tiles.block : tiles.used, sx, sy + bump);
            if (id === T.BLOCK && !this.reducedMotion) {
              const gl = (Math.sin(t * 3 + tx) + 1) / 2;
              ctx.globalAlpha = gl * 0.35;
              ctx.fillStyle = '#BFDBFE';
              ctx.fillRect(sx + 1, sy + 1 + bump, 14, 1);
              ctx.globalAlpha = 1;
            }
            break;
          }
          default: break;
        }
      }
    }
  }

  /* ------------------------------------------------------------ world objects */

  drawSigns(ctx, cam) {
    for (const s of this.signGeometry) {
      const x = s.x - cam.x;
      if (x > VIEW_W || x + s.w < 0) continue;
      const y = s.y - cam.y;
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(s.postL - cam.x, y + s.h, 2, s.gL - s.y - s.h);
      ctx.fillRect(s.postR - cam.x, y + s.h, 2, s.gR - s.y - s.h);
      ctx.fillStyle = '#0B0E14';
      ctx.fillRect(x - 1, y - 1, s.w + 2, s.h + 2);
      ctx.fillStyle = '#0D1A33';
      ctx.fillRect(x, y, s.w, s.h);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(x, y, s.w, 1);
      ctx.fillRect(x, y + s.h - 1, s.w, 1);
      ctx.drawImage(s.text, x + 4, y + 3);
    }
  }

  drawTerminal(ctx, term, cam, near) {
    const x = Math.round(term.x - cam.x);
    const y = Math.round(term.y - cam.y);
    const t = this.world.time;
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(x, y, 14, 24);
    ctx.fillStyle = near ? '#334155' : '#1F2937';
    ctx.fillRect(x + 1, y + 1, 12, 14);
    ctx.fillStyle = '#052E16';
    ctx.fillRect(x + 2, y + 2, 10, 9);
    ctx.fillStyle = term.read ? '#22C55E' : '#4ADE80';
    for (let r = 0; r < 3; r++) ctx.fillRect(x + 3, y + 3 + r * 2, 3 + Math.floor(hash(r, term.x) * 5), 1);
    if (Math.floor(t * 2) % 2 === 0) ctx.fillRect(x + 9, y + 7, 2, 1);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 2, y + 12, 10, 2);
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(x + 5, y + 15, 4, 8);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 2, y + 22, 10, 2);
    if (!term.read) {
      ctx.fillStyle = Math.floor(t * 3) % 2 ? '#FACC15' : '#F59E0B';
      ctx.fillRect(x + 12, y - 2, 2, 2);
    }
    if (near) {
      const label = this.touchMode ? 'TAP READ' : 'PRESS E';
      const bob = this.reducedMotion ? 0 : Math.round(Math.sin(t * 5) * 1.5);
      const w = textWidth(label) + 6;
      const bx = x + 7 - Math.round(w / 2);
      const by = y - 16 + bob;
      ctx.fillStyle = '#0B0E14';
      ctx.fillRect(bx - 1, by - 1, w + 2, 11);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(bx, by, w, 9);
      ctx.fillRect(x + 6, by + 9, 2, 2);
      drawText(ctx, label, bx + 3, by + 1, '#0B0E14', { shadow: null });
    }
  }

  drawCheckpoint(ctx, cp, cam) {
    const x = Math.round(cp.x - cam.x);
    const y = Math.round(cp.y - cam.y);
    const t = this.world.time;
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(x + 2, y + 5, 4, 23);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 3, y + 5, 2, 23);
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(x, y, 8, 6);
    const on = cp.active && (this.reducedMotion || Math.floor(t * 3) % 3 !== 0);
    ctx.fillStyle = cp.active ? (on ? '#4ADE80' : '#16A34A') : '#7F1D1D';
    ctx.fillRect(x + 1, y + 1, 6, 4);
    if (cp.active && !this.reducedMotion) {
      const r = (t * 20) % 16;
      ctx.globalAlpha = 1 - r / 16;
      ctx.strokeStyle = '#4ADE80';
      ctx.strokeRect(x + 4 - r, y + 3 - r / 2, r * 2, r);
      ctx.globalAlpha = 1;
    }
  }

  drawGoal(ctx, goal, cam) {
    const x = Math.round(goal.x - cam.x);
    const y = Math.round(goal.y - cam.y);
    const t = this.world.time;
    // portal glow
    ctx.fillStyle = '#0B1A3A';
    ctx.fillRect(x + 6, y + 6, 20, 34);
    for (let i = 0; i < 18; i++) {
      const a = t * 2 + i * 0.7;
      const px = x + 16 + Math.cos(a) * (6 + (i % 3) * 2);
      const py = y + 22 + Math.sin(a * 1.3) * 12;
      ctx.fillStyle = i % 4 === 0 ? '#F8FAFC' : '#60A5FA';
      ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
    }
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(x, y, 6, 40); ctx.fillRect(x + 26, y, 6, 40); ctx.fillRect(x, y, 32, 6);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 1, y + 1, 4, 39); ctx.fillRect(x + 27, y + 1, 4, 39); ctx.fillRect(x + 1, y + 1, 30, 4);
    ctx.fillStyle = Math.floor(t * 2) % 2 ? '#4ADE80' : '#22C55E';
    ctx.fillRect(x + 2, y + 8, 2, 2); ctx.fillRect(x + 28, y + 8, 2, 2);
    drawText(ctx, 'PROD', x + 16, y - 10, '#93C5FD', { align: 'center' });
  }

  drawMover(ctx, m, cam) {
    const x = Math.round(m.x - cam.x);
    const y = Math.round(m.y - cam.y);
    const t = this.world.time;
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(x, y, m.w, m.h + 1);
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(x + 1, y + 1, m.w - 2, m.h - 1);
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(x + 1, y, m.w - 2, 1);
    // thrusters
    const flick = Math.floor(t * 20) % 2;
    ctx.fillStyle = flick ? '#60A5FA' : '#BFDBFE';
    ctx.fillRect(x + 4, y + m.h + 1, 3, 1 + flick);
    ctx.fillRect(x + m.w - 7, y + m.h + 1, 3, 1 + flick);
    drawText(ctx, m.label, x + m.w / 2, y - 10, '#60A5FA', { align: 'center' });
  }

  drawPubSubLink(ctx, cam) {
    const [a, b] = this.world.movers;
    if (!a || !b) return;
    const ax = a.x + a.w / 2 - cam.x;
    const ay = a.y - cam.y + 3;
    const bx = b.x + b.w / 2 - cam.x;
    const by = b.y - cam.y + 3;
    if (Math.max(ax, bx) < 0 || Math.min(ax, bx) > VIEW_W) return;
    // dashed "channel" between the relays, with a message travelling along it
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
    ctx.fillStyle = '#1D4ED8';
    for (let i = 0; i < steps; i += 2) {
      const f = i / steps;
      ctx.fillRect(Math.round(ax + (bx - ax) * f), Math.round(ay + (by - ay) * f), 1, 1);
    }
    const m = (this.world.time * 0.8) % 1;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(Math.round(ax + (bx - ax) * m) - 1, Math.round(ay + (by - ay) * m) - 1, 2, 2);
  }

  drawNode(ctx, n, cam) {
    const t = this.world.time;
    if (n.state === 'down') {
      const x = Math.round(n.x - cam.x);
      const y = Math.round(n.baseY - cam.y);
      ctx.fillStyle = '#7F1D1D';
      for (let i = 0; i < n.w; i += 3) { ctx.fillRect(x + i, y, 1, 1); ctx.fillRect(x + i, y + n.h - 1, 1, 1); }
      drawText(ctx, 'DOWN', x + n.w / 2, y - 10, '#F87171', { align: 'center' });
      return;
    }
    const shake = n.state === 'shaking' ? Math.round((Math.random() - 0.5) * 2) : 0;
    const x = Math.round(n.x - cam.x) + shake;
    const y = Math.round(n.y - cam.y);
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(x, y, n.w, n.h + 1);
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(x + 1, y + 1, n.w - 2, n.h - 1);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(x + 1, y, n.w - 2, 1);
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(x + 3, y + 3, n.w - 14, 2);
    const failing = n.state !== 'up';
    for (let k = 0; k < 3; k++) {
      const on = Math.sin(t * 6 + k * 2 + n.x) > -0.2;
      ctx.fillStyle = failing ? (on ? '#EF4444' : '#7F1D1D') : (on ? '#4ADE80' : '#14532D');
      ctx.fillRect(x + n.w - 9 + k * 3, y + 3, 2, 2);
    }
    const color = n.fails ? '#FBBF24' : '#93C5FD';
    if (n.state !== 'falling') drawText(ctx, n.label, x + n.w / 2, y - 10, color, { align: 'center' });
  }

  drawPacket(ctx, p, cam) {
    const x = Math.round(p.x - cam.x);
    const y = Math.round(p.y - cam.y);
    if (x > VIEW_W || x + p.w < 0) return;
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(x, y, p.w, p.h);
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(x + 1, y + 1, p.w - 2, p.h - 2);
    drawText(ctx, p.label, x + 1, y + 1, '#DBEAFE', { shadow: null });
  }

  drawSpin(ctx, img, x, y, phase, size) {
    const t = this.world.time;
    const s = this.reducedMotion ? 1 : Math.abs(Math.cos(t * 2.5 + phase));
    const w = Math.max(1, Math.round(size * s));
    const bob = this.reducedMotion ? 0 : Math.round(Math.sin(t * 3 + phase) * 1.5);
    ctx.drawImage(img, Math.round(x + (size - w) / 2), Math.round(y + bob), w, img.height);
  }

  drawPlayer(ctx, cam, dt) {
    const p = this.world.player;
    if (p.dead) return;
    const img = p.frame(this.sprites.player, dt);
    if (p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0) return;
    const x = Math.round(p.x - cam.x) - 1;
    const y = Math.round(p.y - cam.y) - 2;
    if (p.facing < 0) {
      ctx.save();
      ctx.translate(x + 12, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, y);
    }
  }

  drawBug(ctx, b, cam) {
    if (b.gone) return;
    const x = Math.round(b.x - cam.x);
    const y = Math.round(b.y - cam.y);
    if (x > VIEW_W || x < -16) return;
    const img = this.sprites.bug[Math.floor(b.anim * 8) % 2];
    if (b.dead) {
      ctx.globalAlpha = Math.min(1, b.squash * 3);
      ctx.drawImage(img, x, y + 5, 12, 3);
      ctx.globalAlpha = 1;
      return;
    }
    if (b.vx > 0) {
      ctx.save();
      ctx.translate(x + 12, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, y);
    }
  }

  /* ------------------------------------------------------------ HUD */

  drawHud(ctx) {
    const w = this.world;
    const s = w.stats;
    const sp = this.sprites;
    ctx.fillStyle = 'rgba(4,6,12,0.72)';
    ctx.fillRect(0, 0, VIEW_W, 13);
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(0, 13, VIEW_W, 1);

    let x = 4;
    ctx.drawImage(sp.commit, x, 3);
    x += 11;
    x += drawText(ctx, `${s.commits}/${s.commitsTotal}`, x, 3, '#4ADE80') + 8;
    ctx.drawImage(sp.bug[0], x, 3, 9, 6);
    x += 12;
    x += drawText(ctx, `${s.bugsFixed}`, x, 3, '#F87171') + 8;
    ctx.drawImage(sp.tiles.block, x, 2, 9, 9);
    x += 12;
    x += drawText(ctx, `${s.skills.size}/${s.skillsTotal}`, x, 3, '#93C5FD') + 8;
    ctx.drawImage(sp.trophy, x, 2, 9, 9);
    x += 12;
    x += drawText(ctx, `${s.trophies.size}/${s.trophiesTotal}`, x, 3, '#FACC15') + 8;
    if (s.money > 0 || w.zoneName().startsWith('AMAZON')) {
      ctx.drawImage(sp.money, x, 2, 9, 9);
      x += 12;
      drawText(ctx, `${s.money}K`, x, 3, '#FACC15');
    }

    const secs = Math.floor(s.time);
    const clock = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
    const zx = VIEW_W - 4;
    const cw = drawText(ctx, clock, zx, 3, '#64748B', { align: 'right' });
    drawText(ctx, w.zoneName(), zx - cw - 8, 3, '#BFDBFE', { align: 'right' });
  }

  /* ------------------------------------------------------------ frame */

  render(dt, { hud = true } = {}) {
    const ctx = this.ctx;
    const w = this.world;
    const shake = !this.reducedMotion && w.shake > 0 ? w.shake * 10 : 0;
    const cam = {
      x: Math.round(w.camera.x + (shake ? (Math.random() - 0.5) * shake : 0)),
      y: Math.round(w.camera.y + (shake ? (Math.random() - 0.5) * shake : 0)),
    };

    this.drawBackground(ctx, cam);
    this.drawSigns(ctx, cam);
    for (const cp of w.checkpoints) this.drawCheckpoint(ctx, cp, cam);
    if (w.goal) this.drawGoal(ctx, w.goal, cam);
    this.drawTiles(ctx, cam);
    for (const term of w.terminals) this.drawTerminal(ctx, term, cam, term === w.nearTerminal);
    for (const p of w.packets) this.drawPacket(ctx, p, cam);
    this.drawPubSubLink(ctx, cam);
    for (const m of w.movers) this.drawMover(ctx, m, cam);
    for (const n of w.nodes) this.drawNode(ctx, n, cam);

    for (const c of w.commits) if (!c.taken) this.drawSpin(ctx, this.sprites.commit, c.x - cam.x, c.y - cam.y, c.phase, 8);
    for (const m of w.money) if (!m.taken) this.drawSpin(ctx, this.sprites.money, m.x - cam.x, m.y - cam.y, m.phase, 10);
    for (const t of w.trophies) {
      if (t.taken) continue;
      const bob = this.reducedMotion ? 0 : Math.round(Math.sin(w.time * 3 + t.id) * 2);
      ctx.drawImage(this.sprites.trophy, Math.round(t.x - cam.x), Math.round(t.y - cam.y) + bob);
      if (!this.reducedMotion && Math.floor(w.time * 4 + t.id) % 4 === 0) {
        ctx.fillStyle = '#FEF9C3';
        ctx.fillRect(Math.round(t.x - cam.x) + 10, Math.round(t.y - cam.y) + bob, 1, 1);
      }
    }
    for (const b of w.bugs) this.drawBug(ctx, b, cam);
    this.drawPlayer(ctx, cam, dt);

    for (const p of w.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - cam.x), Math.round(p.y - cam.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const f of w.floaters) {
      ctx.globalAlpha = Math.min(1, f.life * 2);
      drawText(ctx, f.text, f.x - cam.x, f.y - cam.y, f.color, { align: 'center' });
    }
    ctx.globalAlpha = 1;

    if (hud) this.drawHud(ctx);
  }
}
