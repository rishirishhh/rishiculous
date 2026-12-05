/**
 * Keyboard + touch input mapped to game actions.
 * `down` is the held state; `pressed` is true for the first step after a press.
 */
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'jump', KeyK: 'jump',
  KeyE: 'interact', Enter: 'interact', ArrowDown: 'interact', KeyS: 'interact',
  Escape: 'pause', KeyP: 'pause',
};
const ACTIONS = ['left', 'right', 'jump', 'interact', 'pause'];

export class Input {
  constructor() {
    this.down = {};
    this.pressed = {};
    ACTIONS.forEach((a) => { this.down[a] = false; this.pressed[a] = false; });
    this.capture = false;       // prevent page scrolling while playing
    this.lastType = 'keyboard'; // 'keyboard' | 'touch'
    this._touchCounts = {};
    this._controller = new AbortController();
    const { signal } = this._controller;

    window.addEventListener('keydown', (e) => {
      const action = KEYMAP[e.code];
      if (!action) return;
      if (this.capture && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) e.preventDefault();
      this.lastType = 'keyboard';
      if (!this.down[action] && !e.repeat) this.pressed[action] = true;
      this.down[action] = true;
    }, { signal });

    window.addEventListener('keyup', (e) => {
      const action = KEYMAP[e.code];
      if (action) this.down[action] = false;
    }, { signal });

    window.addEventListener('blur', () => this.clear(), { signal });
  }

  /** Wire on-screen buttons: any element with data-action inside root. */
  bindTouch(root) {
    const { signal } = this._controller;
    root.querySelectorAll('[data-action]').forEach((btn) => {
      const action = btn.dataset.action;
      this._touchCounts[action] = 0;
      const press = (e) => {
        e.preventDefault();
        btn.setPointerCapture?.(e.pointerId);
        this.lastType = 'touch';
        if (!this.down[action]) this.pressed[action] = true;
        this._touchCounts[action]++;
        this.down[action] = true;
        btn.classList.add('is-down');
      };
      const release = (e) => {
        e.preventDefault();
        this._touchCounts[action] = Math.max(0, this._touchCounts[action] - 1);
        if (this._touchCounts[action] === 0) {
          this.down[action] = false;
          btn.classList.remove('is-down');
        }
      };
      btn.addEventListener('pointerdown', press, { signal });
      btn.addEventListener('pointerup', release, { signal });
      btn.addEventListener('pointercancel', release, { signal });
      btn.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
    });
  }

  /** Call after each simulation step. */
  endStep() {
    for (const a of ACTIONS) this.pressed[a] = false;
  }

  clear() {
    for (const a of ACTIONS) { this.down[a] = false; this.pressed[a] = false; }
  }

  destroy() {
    this._controller.abort();
  }
}
