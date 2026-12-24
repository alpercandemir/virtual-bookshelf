import { useEffect, useRef } from 'react';

// Each open dialog, menu or phone view owns one history entry, so Back closes the
// newest one instead of leaving the bookshelf.
const layers: Array<{ close: () => void }> = [];
let leaving = false;
let timer: number | undefined;

const entryDepth = () => (window.history.state?.bookshelfLayers as number | undefined) ?? 0;

function matchHistory() {
  if (leaving) return;
  const depth = entryDepth();
  if (depth > layers.length) {
    leaving = true;
    window.history.go(layers.length - depth);
    return;
  }
  for (let next = depth + 1; next <= layers.length; next += 1) {
    // Closing a dialog goes back an entry, which should not move the shelf underneath.
    window.history.scrollRestoration = 'manual';
    window.history.pushState({ bookshelfLayers: next }, '');
  }
}

// Wait for React to settle: one dialog often opens in the same update that closes another.
function schedule() {
  window.clearTimeout(timer);
  timer = window.setTimeout(matchHistory);
}

window.addEventListener('popstate', () => {
  if (leaving) {
    leaving = false;
  } else {
    // Notes save on blur, so finish the field being edited before it disappears.
    if (layers.length > entryDepth()) (document.activeElement as HTMLElement | null)?.blur();
    layers.slice(entryDepth()).reverse().forEach((layer) => layer.close());
  }
  // Restores the entry when a dialog declines to close, such as during a save.
  schedule();
});

// Drop entries left behind by a reload while something was open.
schedule();

export function useBackToClose(open: boolean, onClose: () => void) {
  const latest = useRef(onClose);
  useEffect(() => {
    latest.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const layer = { close: () => latest.current() };
    layers.push(layer);
    schedule();
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      schedule();
    };
  }, [open]);
}
