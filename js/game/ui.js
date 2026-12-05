/**
 * DOM overlays on top of the canvas: title, terminal dialogs, toasts, pause
 * and end screens. Text lives in the DOM so it stays crisp, selectable,
 * accessible and its links stay clickable.
 */
const $ = (root, sel) => root.querySelector(sel);

export class UI {
  constructor(root, handlers) {
    this.root = root;
    this.h = handlers;
    this.screens = {
      title: $(root, '[data-screen="title"]'),
      pause: $(root, '[data-screen="pause"]'),
      end: $(root, '[data-screen="end"]'),
    };
    this.dialog = $(root, '[data-dialog]');
    this.dialogKicker = $(this.dialog, '[data-dialog-kicker]');
    this.dialogTitle = $(this.dialog, '[data-dialog-title]');
    this.dialogBody = $(this.dialog, '[data-dialog-body]');
    this.toasts = $(root, '[data-toasts]');
    this.modal = null; // 'dialog' | 'title' | 'pause' | 'end' | null
    this._restoreFocus = null;

    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-do]');
      if (!btn) return;
      const action = btn.dataset.do;
      if (action === 'close') this.closeDialog();
      else this.h[action]?.();
    });

    this.dialog.addEventListener('click', (e) => { if (e.target === this.dialog) this.closeDialog(); });
    document.addEventListener('keydown', (e) => {
      if (this.modal !== 'dialog') return;
      if (e.code === 'Escape' || e.code === 'KeyE') {
        // Consume the key so the game doesn't re-open the terminal or pause
        e.preventDefault();
        e.stopImmediatePropagation();
        this.closeDialog();
      }
    });
  }

  show(name) {
    for (const [key, el] of Object.entries(this.screens)) el.hidden = key !== name;
    this.modal = name;
    const focusTarget = name && this.screens[name]?.querySelector('[data-autofocus]');
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }

  hideScreens() {
    for (const el of Object.values(this.screens)) el.hidden = true;
    if (this.modal !== 'dialog') this.modal = null;
  }

  openDialog({ kicker, title, html }) {
    this._restoreFocus = document.activeElement;
    this.dialogKicker.textContent = kicker;
    this.dialogTitle.textContent = title;
    this.dialogBody.innerHTML = html; // static, trusted content from content.js
    this.dialog.hidden = false;
    this.modal = 'dialog';
    $(this.dialog, '[data-do="close"]').focus({ preventScroll: true });
  }

  closeDialog() {
    if (this.dialog.hidden) return;
    this.dialog.hidden = true;
    this.modal = null;
    this.h.dialogClosed?.();
    this._restoreFocus?.focus?.({ preventScroll: true });
  }

  toast(title, body = '', tone = 'info') {
    const el = document.createElement('div');
    el.className = `toast toast--${tone}`;
    const t = document.createElement('strong');
    t.textContent = title;
    el.append(t);
    if (body) {
      const b = document.createElement('span');
      b.textContent = body;
      el.append(b);
    }
    this.toasts.append(el);
    while (this.toasts.children.length > 3) this.toasts.firstElementChild.remove();
    setTimeout(() => el.classList.add('is-leaving'), 3600);
    setTimeout(() => el.remove(), 4000);
  }

  setSound(muted) {
    this.root.ownerDocument.querySelectorAll('[data-sound-label]').forEach((el) => { el.textContent = muted ? 'Sound: off' : 'Sound: on'; });
    this.root.ownerDocument.querySelectorAll('[data-do="toggleSound"], [data-sound-toggle]').forEach((el) => el.setAttribute('aria-pressed', String(!muted)));
  }

  showEnd(stats) {
    const el = this.screens.end;
    const secs = Math.floor(stats.time);
    const set = (k, v) => { const n = el.querySelector(`[data-end="${k}"]`); if (n) n.textContent = v; };
    set('time', `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, '0')}s`);
    set('commits', `${stats.commits} / ${stats.commitsTotal}`);
    set('bugs', `${stats.bugsFixed} / ${stats.bugsTotal}`);
    set('incidents', String(stats.incidents));
    set('skills', `${stats.skills.size} / ${stats.skillsTotal}`);
    set('trophies', `${stats.trophies.size} / ${stats.trophiesTotal}`);
    set('money', `$${stats.money}K / $${stats.moneyTotal}K`);
    this.show('end');
  }
}
