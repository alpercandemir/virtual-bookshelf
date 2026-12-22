import { useEffect, useState } from 'react';

export type MonthIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export type SeasonalAccentId =
  | 'christmas-tree'
  | 'january-cat'
  | 'february-waffle'
  | 'march-hedera'
  | 'april-jug'
  | 'may-sandwich';

export interface SeasonalAccentMeta {
  id: SeasonalAccentId;
  monthIndex: MonthIndex;
  label: string;
  showMenuLabel: string;
}

/**
 * Monthly registry for upper-right seasonal cornice decorations.
 * Add new months here (0 = January ... 11 = December) and map them in
 * `SeasonalAccentSlot` to rotate ornaments automatically each month.
 *
 * - December (11): Holiday Christmas tree (shown until January 1, 00:00 local time)
 * - January (0): Grumpy fluffy tuxedo cat (shown starting Jan 1)
 * - February (1): Grumpy golden waffle with a heart butter pat
 * - March (2): Potted Hedera with trailing ivy
 * - April (3): Cappadocia clay jug that releases hot air balloons
 * - May (4): Ciabatta sandwich on a white plate
 */
export const MONTHLY_SEASONAL_ACCENTS: Partial<Record<MonthIndex, SeasonalAccentMeta>> = {
  0: {
    id: 'january-cat',
    monthIndex: 0,
    label: 'January cat',
    showMenuLabel: 'Show January cat',
  },
  1: {
    id: 'february-waffle',
    monthIndex: 1,
    label: 'February waffle',
    showMenuLabel: 'Show February waffle',
  },
  2: {
    id: 'march-hedera',
    monthIndex: 2,
    label: 'March Hedera',
    showMenuLabel: 'Show March Hedera',
  },
  3: {
    id: 'april-jug',
    monthIndex: 3,
    label: 'April jug',
    showMenuLabel: 'Show April jug',
  },
  4: {
    id: 'may-sandwich',
    monthIndex: 4,
    label: 'May sandwich',
    showMenuLabel: 'Show May sandwich',
  },
  11: {
    id: 'christmas-tree',
    monthIndex: 11,
    label: 'Holiday tree',
    showMenuLabel: 'Show holiday tree',
  },
};

const MAX_SCHEDULE_DELAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns local midnight on the 1st of the following calendar month.
 */
export function getNextMonthStartDate(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);
}

/**
 * Returns the active seasonal accent for the given local date.
 * If the current month has no registered accent, walks backwards through
 * previous months to keep showing the most recently configured seasonal accent.
 */
export function getActiveSeasonalAccent(
  now: Date = new Date()
): SeasonalAccentMeta | null {
  const startMonth = now.getMonth();
  for (let offset = 0; offset < 12; offset += 1) {
    const month = ((startMonth - offset + 12) % 12) as MonthIndex;
    const accent = MONTHLY_SEASONAL_ACCENTS[month];
    if (accent) return accent;
  }
  return null;
}

/**
 * Convenience predicate for whether the December holiday tree is currently active
 * (active throughout December; replaced starting January 1 at 00:00 local time).
 */
export function isChristmasTreeActive(now: Date = new Date()): boolean {
  return getActiveSeasonalAccent(now)?.id === 'christmas-tree';
}

/**
 * Tracks the currently active monthly seasonal decoration, automatically
 * transitioning when the local clock crosses a month boundary (e.g. Dec 31 -> Jan 1).
 */
export function useActiveSeasonalAccent(): SeasonalAccentMeta | null {
  const [accent, setAccent] = useState<SeasonalAccentMeta | null>(() =>
    getActiveSeasonalAccent()
  );

  useEffect(() => {
    let timerId: number | undefined;

    const scheduleAndSync = () => {
      const now = new Date();
      const current = getActiveSeasonalAccent(now);
      setAccent((prev) => (prev?.id === current?.id ? prev : current));

      if (timerId !== undefined) {
        window.clearTimeout(timerId);
        timerId = undefined;
      }

      const remainingMs = getNextMonthStartDate(now).getTime() - now.getTime();
      if (remainingMs > 0 && remainingMs <= MAX_SCHEDULE_DELAY_MS) {
        timerId = window.setTimeout(scheduleAndSync, remainingMs + 50);
      }
    };

    scheduleAndSync();

    document.addEventListener('visibilitychange', scheduleAndSync);
    window.addEventListener('focus', scheduleAndSync);

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', scheduleAndSync);
      window.removeEventListener('focus', scheduleAndSync);
    };
  }, []);

  return accent;
}

/**
 * Backwards-compatible hook returning whether the December tree is active.
 */
export function useChristmasTreeActive(): boolean {
  return useActiveSeasonalAccent()?.id === 'christmas-tree';
}
