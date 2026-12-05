/**
 * Fixed-timestep game loop. Physics always advances in 1/60 s steps, so the
 * game plays the same on 60 Hz and 144 Hz displays.
 */
export function createLoop(update, render, step = 1 / 60) {
  let acc = 0;
  let last = 0;
  let raf = 0;
  let running = false;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    let dt = last ? (now - last) / 1000 : 0;
    last = now;
    if (dt > 0.25) dt = 0.25; // tab was asleep: don't fast-forward
    acc += dt;
    let steps = 0;
    while (acc >= step && steps < 5) {
      update(step);
      acc -= step;
      steps++;
    }
    if (steps === 5) acc = 0;
    render(dt);
  }

  return {
    start() {
      if (running) return;
      running = true;
      last = 0;
      acc = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
  };
}
