let active;

export function requireGameOrientation(mode, onChange) {
  const viewport = window.matchMedia('(orientation: ' + mode + ')');
  const orientation = screen.orientation;
  const root = document.documentElement;
  const session = {};
  let enteredFullscreen = false;
  let locked = false;
  active = session;

  function unlock() {
    if (locked) {
      orientation.unlock();
      locked = false;
    }
    if (enteredFullscreen && document.fullscreenElement === root) {
      document.exitFullscreen().catch(() => {});
    }
  }

  async function lock() {
    if (!orientation?.lock || !window.matchMedia('(pointer: coarse)').matches) return;
    try {
      const installed = window.matchMedia('(display-mode: standalone)').matches;
      if (!installed && !document.fullscreenElement && document.fullscreenEnabled) {
        await root.requestFullscreen();
        enteredFullscreen = true;
        if (active !== session) {
          if (!active) unlock();
          return;
        }
      }
      await orientation.lock(mode);
      locked = true;
      if (!active) unlock();
    } catch {
      // The viewport requirement still applies on browsers without native locking.
    }
  }

  const notify = () => onChange(viewport.matches);
  viewport.addEventListener('change', notify);
  notify();
  lock();

  return () => {
    if (active !== session) return;
    active = null;
    viewport.removeEventListener('change', notify);
    unlock();
  };
}
