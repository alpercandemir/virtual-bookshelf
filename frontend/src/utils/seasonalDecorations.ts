import { useEffect, useState } from 'react';

/**
 * Exclusive cutoff for the holiday Christmas tree decoration.
 * Visible through January 1, 2027 and automatically removed starting
 * January 2, 2027 at 00:00:00 local time.
 */
export const CHRISTMAS_TREE_END_YEAR = 2027;
export const CHRISTMAS_TREE_END_MONTH_INDEX = 0; // January (0-indexed)
export const CHRISTMAS_TREE_END_DAY = 2;

const MAX_SCHEDULE_DELAY_MS = 24 * 60 * 60 * 1000;

export function getChristmasTreeEndDate(): Date {
  return new Date(
    CHRISTMAS_TREE_END_YEAR,
    CHRISTMAS_TREE_END_MONTH_INDEX,
    CHRISTMAS_TREE_END_DAY,
    0,
    0,
    0,
    0
  );
}

/**
 * Returns true while the seasonal Christmas tree should be shown
 * (strictly before 2 January 2027, 00:00 local time).
 */
export function isChristmasTreeActive(now: Date = new Date()): boolean {
  return now.getTime() < getChristmasTreeEndDate().getTime();
}

/**
 * Tracks whether the seasonal Christmas tree decoration is currently active,
 * automatically turning off when the local clock reaches 2 January 2027.
 */
export function useChristmasTreeActive(): boolean {
  const [active, setActive] = useState<boolean>(() => isChristmasTreeActive());

  useEffect(() => {
    const sync = () => setActive(isChristmasTreeActive());
    sync();

    if (!isChristmasTreeActive()) return;

    const remainingMs = getChristmasTreeEndDate().getTime() - Date.now();
    let timerId: number | undefined;
    if (remainingMs > 0 && remainingMs <= MAX_SCHEDULE_DELAY_MS) {
      timerId = window.setTimeout(sync, remainingMs + 50);
    }

    const onVisibilityOrFocus = () => sync();
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
    };
  }, []);

  return active;
}
