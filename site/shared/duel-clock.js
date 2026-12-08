// The same clock handles turn deadlines and brief transitions. Both pause
// when the app is hidden, the device is rotated, or a dialog is open.
export function createDuelClock(output) {
  let remaining, since, callback, timer, showTime;
  let playable = false;
  let paused = false;

  function update() {
    clearTimeout(timer);
    if (!callback) return;
    const now = performance.now();
    if (since !== undefined) remaining = Math.max(0, remaining - (now - since));
    since = undefined;
    if (showTime) {
      const seconds = Math.ceil(remaining / 1000);
      output.value = seconds + '초';
      output.classList.toggle('urgent', seconds <= 5);
    }
    if (!playable || paused || document.hidden) return;
    if (!remaining) {
      const done = callback;
      stop();
      done();
      return;
    }
    since = now;
    timer = setTimeout(update, showTime ? remaining % 1000 || 1000 : remaining);
  }

  function stop() {
    clearTimeout(timer);
    callback = since = undefined;
    if (showTime) output.hidden = true;
    showTime = false;
  }

  document.addEventListener('visibilitychange', update);
  return {
    start(ms, done, visible = true) {
      stop();
      remaining = ms;
      callback = done;
      showTime = visible;
      if (visible) output.hidden = false;
      update();
    },
    stop,
    update,
    setPlayable(ready) {
      playable = ready;
      update();
    },
    setPaused(value) {
      paused = value;
      update();
    }
  };
}
