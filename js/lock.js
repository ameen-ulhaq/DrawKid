// Fullscreen + Keyboard Lock, and the guards that stop stray browser actions.
// A web page cannot block OS-reserved keys (Ctrl+Alt+Del, Win+L, …) and the
// browser always keeps its own exit (hold Esc). See README "Lockdown limits".

let locked = false;

export const support = {
  fullscreen: !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen),
  keyboardLock: !!(navigator.keyboard && navigator.keyboard.lock)
};

export function isLocked() {
  return locked;
}

/** Must run inside a user gesture (click, tap or key press). */
export async function enterLock() {
  const el = document.documentElement;
  try {
    if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  } catch (_) { /* not allowed or not supported: keep going without it */ }

  if (support.keyboardLock && document.fullscreenElement) {
    try { await navigator.keyboard.lock(); } catch (_) { /* ignore */ }
  }
  try { await screen.orientation?.lock?.('landscape'); } catch (_) { /* phones/tablets only */ }
  locked = true;
}

export async function exitLock() {
  locked = false;
  try { navigator.keyboard?.unlock?.(); } catch (_) { /* ignore */ }
  try { screen.orientation?.unlock?.(); } catch (_) { /* ignore */ }
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  if (fsEl) {
    try {
      if (document.exitFullscreen) await document.exitFullscreen();
      else document.webkitExitFullscreen?.();
    } catch (_) { /* ignore */ }
  }
}

/** Calls cb when the browser leaves fullscreen on its own (e.g. hold Esc). */
export function onFullscreenLost(cb) {
  const handler = () => {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fsEl && locked) cb();
  };
  document.addEventListener('fullscreenchange', handler);
  document.addEventListener('webkitfullscreenchange', handler);
}

/** Block right-click menu, drag, text selection, pinch / ctrl-zoom and leaving the page. */
export function installGuards() {
  const stop = (e) => { if (locked) e.preventDefault(); };
  ['contextmenu', 'dragstart', 'selectstart', 'gesturestart', 'gesturechange'].forEach((t) =>
    document.addEventListener(t, stop, { passive: false })
  );
  document.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', (e) => { if (locked && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  window.addEventListener('beforeunload', (e) => {
    if (!locked) return;
    e.preventDefault();
    e.returnValue = '';
  });
}
