/**
 * Game world: entities, rules and events. Rendering lives in render.js;
 * the world only reports what happened via emit(name, data).
 */
import { TILE, ROWS, T, GROUND } from './level.js';
import { moveBody, overlaps, tileAt, isSolid } from './physics.js';
import { Player } from './player.js';

export const VIEW_W = 384;
export const VIEW_H = 216;
const BELT_SPEED = 55;
const MAX_PARTICLES = 180;

export class World {
  constructor(level, emit) {
    this.level = level;
    this.pristine = level.tiles.slice();
    this.emit = emit;
    this.player = new Player();
    this.reset();
  }

  /** Ground surface (px) of the first solid/one-way tile at or below row `fromRow` in a column. */
  surfaceY(tx, fromRow = 0) {
    for (let ty = fromRow; ty < ROWS; ty++) {
      const t = tileAt(this.level, tx, ty);
      if (isSolid(t) || t === T.ONEWAY) return ty * TILE;
    }
    return ROWS * TILE;
  }

  reset() {
    const L = this.level;
    L.tiles.set(this.pristine);
    this.commits = [];
    this.money = [];
    this.trophies = [];
    this.bugs = [];
    this.terminals = [];
    this.checkpoints = [];
    this.movers = [];
    this.nodes = [];
    this.emitters = [];
    this.packets = [];
    this.blocks = new Map();
    this.particles = [];
    this.floaters = [];
    this.goal = null;
    let spawn = { x: 48, y: GROUND * TILE - 14 };

    for (const e of L.entities) {
      switch (e.type) {
        case 'spawn': spawn = { x: e.tx * TILE + 3, y: e.ty * TILE - this.player.h }; break;
        case 'commit': this.commits.push({ x: e.tx * TILE + 4, y: e.ty * TILE + 4, w: 8, h: 8, taken: false, phase: Math.random() * 6 }); break;
        case 'money': this.money.push({ x: e.tx * TILE + 3, y: e.ty * TILE + 3, w: 10, h: 10, value: e.value, taken: false, phase: Math.random() * 6 }); break;
        case 'trophy': this.trophies.push({ x: e.tx * TILE + 2, y: e.ty * TILE + 4, w: 12, h: 12, id: e.id, taken: false }); break;
        case 'bug': this.bugs.push({ x: e.tx * TILE + 2, y: e.ty * TILE - 8, w: 12, h: 8, vx: -28, vy: 0, dead: false, gone: false, squash: 0, anim: Math.random() }); break;
        case 'terminal': { const sy = this.surfaceY(e.tx); this.terminals.push({ x: e.tx * TILE + 1, y: sy - 24, w: 14, h: 24, id: e.id, read: false }); break; }
        case 'checkpoint': { const sy = this.surfaceY(e.tx); this.checkpoints.push({ x: e.tx * TILE + 4, y: sy - 28, w: 8, h: 28, active: false }); break; }
        case 'goal': { const sy = this.surfaceY(e.tx); this.goal = { x: e.tx * TILE - 8, y: sy - 40, w: 32, h: 40 }; break; }
        case 'mover': this.movers.push({ x0: e.tx0 * TILE, x1: e.tx1 * TILE, x: e.tx0 * TILE, y: e.ty * TILE, prevY: e.ty * TILE, w: e.w * TILE, h: 6, period: e.period, phase: e.phase, t: 0, dx: 0, label: e.label, kind: 'mover' }); break;
        case 'node': this.nodes.push({ x: e.tx * TILE, y: e.ty * TILE, baseY: e.ty * TILE, prevY: e.ty * TILE, w: e.w * TILE, h: 8, label: e.label, fails: !!e.fails, state: 'up', timer: 0, vy: 0, dx: 0, kind: 'node' }); break;
        case 'emitter': this.emitters.push({ x0: e.tx0 * TILE, x1: e.tx1 * TILE, y: e.ty * TILE, timer: Math.random(), next: e.start }); break;
        case 'skillblock': this.blocks.set(e.ty * L.w + e.tx, { tx: e.tx, ty: e.ty, id: e.id, used: false, bump: 0 }); break;
        default: break;
      }
    }
    // Pre-age the conveyors so packets are already flowing
    for (let i = 0; i < 360; i++) this.updateEmitters(1 / 60);

    this.spawn = spawn;
    this.checkpoint = { ...spawn };
    this.player.reset(spawn.x, spawn.y);
    this.stats = {
      commits: 0, commitsTotal: this.commits.length,
      money: 0, moneyTotal: this.money.reduce((s, m) => s + m.value, 0),
      bugsFixed: 0, bugsTotal: this.bugs.length,
      incidents: 0,
      skills: new Set(), skillsTotal: this.blocks.size,
      trophies: new Set(), trophiesTotal: this.trophies.length,
      terminalsRead: new Set(), terminalsTotal: this.terminals.length,
      time: 0,
    };
    this.won = false;
    this.nearTerminal = null;
    this.time = 0;
    this.shake = 0;
    this.look = 0;
    this.camera = { x: 0, y: ROWS * TILE - VIEW_H };
    this.snapCamera();
  }

  /* ------------------------------------------------------------ helpers */

  addParticles(x, y, n, { color = '#93C5FD', speed = 80, life = 0.5, grav = 300, size = 1, up = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, life, max: life, color, size, grav });
    }
  }

  floater(x, y, text, color = '#F8FAFC') {
    if (this.floaters.length > 12) this.floaters.shift();
    this.floaters.push({ x, y, text, color, life: 1.1 });
  }

  zoneName() {
    const x = (this.player.x + this.player.w / 2) / TILE;
    let name = this.level.zones[0].name;
    for (const z of this.level.zones) if (x >= z.tx) name = z.name;
    return name;
  }

  /* ------------------------------------------------------------ ambient (also runs on the title screen) */

  updateAmbient(dt) {
    this.time += dt;
    for (const m of this.movers) {
      m.t += dt;
      const prev = m.x;
      m.x = m.x0 + (m.x1 - m.x0) * (0.5 - 0.5 * Math.cos((m.t / m.period) * Math.PI * 2 + m.phase));
      m.dx = m.x - prev;
    }
    this.updateNodes(dt);
    this.updateEmitters(dt);
    for (const b of this.blocks.values()) if (b.bump > 0) b.bump = Math.max(0, b.bump - dt);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      f.y -= 22 * dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
  }

  updateNodes(dt) {
    for (const n of this.nodes) {
      n.prevY = n.y;
      if (n.state === 'shaking') {
        n.timer -= dt;
        if (n.timer <= 0) { n.state = 'falling'; n.vy = 0; this.emit('crash'); this.floater(n.x + n.w / 2, n.y - 12, 'NODE DOWN', '#F87171'); }
      } else if (n.state === 'falling') {
        n.vy += 900 * dt;
        n.y += n.vy * dt;
        if (n.y > ROWS * TILE + 40) { n.state = 'down'; n.timer = 3; }
      } else if (n.state === 'down') {
        n.timer -= dt;
        if (n.timer <= 0) {
          n.state = 'up';
          n.y = n.baseY;
          this.addParticles(n.x + n.w / 2, n.y, 14, { color: '#4ADE80', speed: 60, grav: 0, life: 0.5 });
          this.floater(n.x + n.w / 2, n.y - 12, 'RE-ELECTED', '#4ADE80');
        }
      }
    }
  }

  updateEmitters(dt) {
    for (const em of this.emitters) {
      em.timer -= dt;
      if (em.timer <= 0) {
        em.timer = 1.2;
        if (this.packets.length < 40) {
          this.packets.push({ x: em.x0 + 1, y: em.y - 9, w: 19, h: 9, vy: 0, end: em.x1, label: String(em.next).slice(-3), falling: false });
        }
        em.next++;
      }
    }
    for (let i = this.packets.length - 1; i >= 0; i--) {
      const p = this.packets[i];
      if (!p.falling) {
        p.x += BELT_SPEED * dt;
        if (p.x + p.w / 2 > p.end) p.falling = true;
      } else {
        p.vy += 900 * dt;
        p.y += p.vy * dt;
        p.x += BELT_SPEED * 0.6 * dt;
        if (p.y > ROWS * TILE + 20) this.packets.splice(i, 1);
      }
    }
  }

  /* ------------------------------------------------------------ main step */

  step(dt, input) {
    this.updateAmbient(dt);
    const p = this.player;
    if (!this.won) this.stats.time += dt;
    this.updateBugs(dt);

    if (p.dead) {
      p.deadTimer -= dt;
      if (p.deadTimer <= 0) this.respawn();
      this.updateCamera(dt);
      return;
    }
    if (this.won) {
      p.vx *= 0.85;
      this.updateCamera(dt);
      return;
    }

    // Ride moving platforms
    if (p.groundEnt) {
      p.x += p.groundEnt.dx;
      p.y = p.groundEnt.y - p.h;
    }

    const wasGrounded = p.onGround || !!p.groundEnt;
    const fallSpeed = p.vy;
    if (p.control(input, dt)) {
      this.emit('jump');
      this.addParticles(p.x + p.w / 2, p.y + p.h, 5, { color: '#64748B', speed: 40, life: 0.3, grav: 100 });
    }

    const prevBottom = p.y + p.h;
    const belt = p.onGround && p.groundTile === T.CONVEYOR ? BELT_SPEED : 0;
    moveBody(p, this.level, dt, { extraVx: belt, onHead: (tx, ty) => this.bumpTile(tx, ty) });

    // Entity platforms (one-way from above)
    p.groundEnt = null;
    if (p.vy >= 0) {
      const plats = [...this.movers, ...this.nodes];
      for (const pl of plats) {
        if (pl.kind === 'node' && (pl.state === 'falling' || pl.state === 'down')) continue;
        if (p.x + p.w <= pl.x || p.x >= pl.x + pl.w) continue;
        if (prevBottom <= pl.prevY + 1.5 && p.y + p.h >= pl.y) {
          p.y = pl.y - p.h;
          p.vy = 0;
          p.groundEnt = pl;
          break;
        }
      }
    }
    for (const m of this.movers) m.prevY = m.y;

    const grounded = p.onGround || !!p.groundEnt;
    if (grounded && !wasGrounded && fallSpeed > 200) {
      this.addParticles(p.x + p.w / 2, p.y + p.h, 6, { color: '#64748B', speed: 50, life: 0.3, grav: 120 });
    }

    // Surface effects
    if (p.onGround && p.groundTile === T.BOOST) {
      if (p.boost < 0.2) { this.emit('boost'); this.floater(p.x + 5, p.y - 6, 'CACHE HIT', '#93C5FD'); }
      p.boost = 0.9;
    }
    if (p.boost > 0 && Math.random() < 0.6) {
      this.particles.push({ x: p.x + (p.facing > 0 ? 0 : p.w), y: p.y + 4 + Math.random() * 8, vx: -p.facing * 30, vy: 0, life: 0.25, max: 0.25, color: '#60A5FA', size: 1, grav: 0 });
    }
    if (p.groundEnt?.kind === 'node' && p.groundEnt.fails && p.groundEnt.state === 'up') {
      p.groundEnt.state = 'shaking';
      p.groundEnt.timer = 0.6;
    }

    // Hazards and falling out of the world
    if (this.touchesHazard(p)) { this.kill('hazard'); this.updateCamera(dt); return; }
    if (p.y > ROWS * TILE + 24) { this.kill('fell'); this.updateCamera(dt); return; }

    this.collect(p);
    this.handleBugs(p, prevBottom, input);
    if (p.dead) { this.updateCamera(dt); return; }

    // Checkpoints
    for (const cp of this.checkpoints) {
      if (!cp.active && overlaps(p, cp)) {
        this.checkpoints.forEach((c) => { c.active = false; });
        cp.active = true;
        this.checkpoint = { x: cp.x - 1, y: cp.y + cp.h - p.h };
        this.addParticles(cp.x + 4, cp.y + 2, 16, { color: '#4ADE80', speed: 70, life: 0.6, grav: 60 });
        this.emit('checkpoint');
      }
    }

    // Terminals
    this.nearTerminal = null;
    for (const t of this.terminals) {
      if (p.x + p.w > t.x - 6 && p.x < t.x + t.w + 6 && p.y + p.h > t.y && p.y < t.y + t.h + 2) { this.nearTerminal = t; break; }
    }
    if (this.nearTerminal && input.pressed.interact) {
      this.nearTerminal.read = true;
      this.stats.terminalsRead.add(this.nearTerminal.id);
      this.emit('terminal', this.nearTerminal.id);
    }

    // Goal
    if (this.goal && overlaps(p, { x: this.goal.x + 10, y: this.goal.y + 6, w: 12, h: 34 })) {
      this.won = true;
      this.addParticles(this.goal.x + 16, this.goal.y + 20, 40, { color: '#93C5FD', speed: 120, life: 1, grav: 60 });
      this.emit('win', this.stats);
    }

    this.updateCamera(dt);
  }

  touchesHazard(p) {
    const x0 = Math.floor((p.x + 2) / TILE);
    const x1 = Math.floor((p.x + p.w - 2) / TILE);
    const y0 = Math.floor((p.y + 2) / TILE);
    const y1 = Math.floor((p.y + p.h - 1) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (tileAt(this.level, tx, ty) === T.HAZARD && p.y + p.h > ty * TILE + 6) return true;
      }
    }
    return false;
  }

  collect(p) {
    for (const c of this.commits) {
      if (!c.taken && overlaps(p, c)) {
        c.taken = true;
        this.stats.commits++;
        this.addParticles(c.x + 4, c.y + 4, 6, { color: '#4ADE80', speed: 60, life: 0.35, grav: 0 });
        this.emit('coin');
      }
    }
    for (const m of this.money) {
      if (!m.taken && overlaps(p, m)) {
        m.taken = true;
        this.stats.money += m.value;
        this.addParticles(m.x + 5, m.y + 5, 8, { color: '#FACC15', speed: 70, life: 0.4, grav: 0 });
        this.floater(m.x + 5, m.y - 4, `+$${m.value}K`, '#FACC15');
        this.emit('money', this.stats.money);
        if (this.money.every((x) => x.taken)) this.emit('allMoney', this.stats.money);
      }
    }
    for (const t of this.trophies) {
      if (!t.taken && overlaps(p, t)) {
        t.taken = true;
        this.stats.trophies.add(t.id);
        this.addParticles(t.x + 6, t.y + 6, 18, { color: '#FACC15', speed: 90, life: 0.7, grav: 80 });
        this.emit('trophy', t.id);
      }
    }
  }

  bumpTile(tx, ty) {
    const L = this.level;
    const t = tileAt(L, tx, ty);
    if (t === T.BLOCK) {
      L.tiles[ty * L.w + tx] = T.USED;
      const b = this.blocks.get(ty * L.w + tx);
      if (b) {
        b.used = true;
        b.bump = 0.2;
        this.stats.skills.add(b.id);
        this.addParticles(tx * TILE + 8, ty * TILE, 14, { color: '#93C5FD', speed: 90, life: 0.6, grav: 260, up: 60 });
        this.emit('skill', b.id);
      }
    } else {
      const b = this.blocks.get(ty * L.w + tx);
      if (b) b.bump = 0.12;
      this.emit('bump');
    }
  }

  updateBugs(dt) {
    for (const b of this.bugs) {
      if (b.gone) continue;
      if (b.dead) { b.squash -= dt; if (b.squash <= 0) b.gone = true; continue; }
      b.anim += dt;
      b.vy = Math.min(b.vy + 1500 * dt, 400);
      moveBody(b, this.level, dt);
      if (b.hitWall) b.vx = b.hitWall > 0 ? -28 : 28;
      if (b.onGround) {
        const ahead = b.vx > 0 ? b.x + b.w + 1 : b.x - 1;
        const below = tileAt(this.level, Math.floor(ahead / TILE), Math.floor((b.y + b.h + 2) / TILE));
        if (!isSolid(below) && below !== T.ONEWAY) b.vx = -b.vx;
      }
    }
  }

  handleBugs(p, prevBottom, input) {
    for (const b of this.bugs) {
      if (b.dead || b.gone || !overlaps(p, b)) continue;
      if (p.vy > 0 && prevBottom <= b.y + 5) {
        b.dead = true;
        b.squash = 0.5;
        p.stomp(input.down.jump);
        this.stats.bugsFixed++;
        this.addParticles(b.x + 6, b.y + 4, 10, { color: '#F87171', speed: 70, life: 0.4, grav: 200 });
        this.floater(b.x + 6, b.y - 6, 'BUG FIXED', '#4ADE80');
        this.emit('stomp');
      } else if (p.invuln <= 0) {
        this.kill('bug');
        return;
      }
    }
  }

  kill(reason) {
    const p = this.player;
    if (p.dead || this.won) return;
    p.dead = true;
    p.deadTimer = 0.9;
    this.stats.incidents++;
    this.shake = 0.3;
    this.addParticles(p.x + p.w / 2, Math.min(p.y + p.h / 2, ROWS * TILE - 8), 22, { color: '#F87171', speed: 110, life: 0.7, grav: 250 });
    this.addParticles(p.x + p.w / 2, Math.min(p.y + p.h / 2, ROWS * TILE - 8), 10, { color: '#F8FAFC', speed: 80, life: 0.5, grav: 200 });
    this.floater(p.x + p.w / 2, Math.min(p.y, ROWS * TILE - 30), `INCIDENT #${this.stats.incidents}`, '#F87171');
    this.emit('hurt', reason);
  }

  respawn() {
    const p = this.player;
    p.reset(this.checkpoint.x, this.checkpoint.y);
    p.invuln = 1.2;
    this.addParticles(p.x + p.w / 2, p.y + p.h / 2, 12, { color: '#93C5FD', speed: 60, life: 0.5, grav: 0 });
    this.emit('respawn');
  }

  /* ------------------------------------------------------------ camera */

  cameraTarget() {
    const p = this.player;
    const maxX = this.level.w * TILE - VIEW_W;
    const maxY = ROWS * TILE - VIEW_H;
    const x = Math.min(maxX, Math.max(0, p.x + p.w / 2 + this.look - VIEW_W / 2));
    const y = Math.min(maxY, Math.max(0, p.y + p.h / 2 - VIEW_H * 0.6));
    return { x, y };
  }

  snapCamera() {
    const t = this.cameraTarget();
    this.camera.x = t.x;
    this.camera.y = t.y;
  }

  updateCamera(dt) {
    const p = this.player;
    const targetLook = p.dead ? this.look : p.facing * 26;
    this.look += (targetLook - this.look) * (1 - Math.exp(-dt * 2.5));
    const t = this.cameraTarget();
    this.camera.x += (t.x - this.camera.x) * (1 - Math.exp(-dt * 7));
    this.camera.y += (t.y - this.camera.y) * (1 - Math.exp(-dt * 5));
  }
}
