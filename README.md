# rishiculous

**A résumé you can play.** The portfolio of **kaव्य** (Kavya Rishi), backend software engineer
(Go · distributed systems), as an original 2D pixel-art platformer. The level *is* the résumé.
The full written résumé sits right below the game for anyone who'd rather read.

Pure HTML, CSS and vanilla JavaScript (ES modules) drawn on Canvas 2D. No frameworks, no build step,
no image or audio files: every sprite is generated from code and the sound effects come from WebAudio.

## The level

| Zone | Résumé section | Mechanic |
| --- | --- | --- |
| BOOT | Intro, contacts | README terminal |
| SKILL TREE | Technical skills | Hit 5 `</>` blocks from below to unlock each skill group |
| AMAZON · 2023 | SDE intern | Collect 10 coins over server racks: $35K each → **$350K/month saved** |
| AESL · 2024–NOW | Content platform | Glowing **cache pads** boost speed (−55% latency) to clear a gap you can't jump otherwise |
| CRYSTAL · WEBRTC | Signaling (Redis Pub/Sub) | Two relay nodes move in sync on one channel; hop between them |
| KAFKA PIPELINE | ~250K events/day | Conveyor belts carry you and numbered event packets in order |
| EMBERDB · RAFT | Raft KV store | Four server nodes; the **leader fails** under you and is re-elected. Quorum survives |
| PEC · B.TECH CSE | Education + achievements | Three trophies: HackOn, CTF, CanSat |
| SHIP IT | Contact | Walk into the PROD portal; end screen shows your stats and contact links |

Along the way: green **commits** to collect, red **bugs** to stomp ("bugs fixed"), hazards that count as
"incidents", and checkpoints. There's no game over.

**Controls:** ← → / A D to move · Space / W / ↑ to jump (hold for higher) · E at a terminal to read · Esc to pause.
On touch devices, on-screen buttons appear.

## Run locally

ES modules need HTTP (not `file://`):

```bash
python3 -m http.server 8080
```

Open <http://localhost:8080>.

## Deploy to GitHub Pages

All paths are relative and there's no build step.

1. Push this folder to a GitHub repository (e.g. `rishiculous`).
2. **Settings → Pages → Build and deployment:** set source to *Deploy from a branch*, then `main` / `(root)`.
3. The site goes live at `https://<username>.github.io/rishiculous/`. Name the repo `<username>.github.io` to serve it at the root instead.

`.nojekyll` makes GitHub serve the files exactly as they are.

## Code map

```
index.html            game stage, overlays, and the full HTML résumé (also the no-JS fallback)
css/style.css         page, overlays, touch controls, résumé
js/main.js            entry: state machine (title → playing ⇄ paused/dialog → end), wiring
js/engine/
  loop.js             fixed 60 Hz timestep loop
  input.js            keyboard + touch → actions (held / pressed)
  audio.js            WebAudio synth for sound effects (mute is remembered)
js/game/
  content.js          résumé data shown in terminals, toasts and the end screen
  level.js            level builder: geometry + entity placement, section by section
  physics.js          AABB vs tile-grid movement, one-way platforms
  player.js           run/jump controller: coyote time, jump buffer, variable jump height
  world.js            entities, rules, collisions, checkpoints, camera; emits events
  render.js           384×216 pixel renderer: parallax, tiles, entities, HUD
  sprites.js          pixel art generated from character maps
  font.js             5×7 bitmap font for in-world text
  ui.js               DOM overlays: title, terminal dialogs, toasts, pause, end
```

To edit content, change `js/game/content.js` (in-game text) and the `#resume` section of `index.html`
(the written résumé). To change the level, edit the builder calls in `js/game/level.js`.
