import type { TimeWindow } from '../types/market';

export interface WindowSpec {
  window: TimeWindow;
  label: string;
  /** Human description shown under the chart title. */
  description: string;
  /** How far back to request, in days. */
  lookbackDays: number;
  /** Yahoo chart interval. */
  interval: '5m' | '30m' | '1d';
  /** Cache TTL multiplier relative to CACHE_TTL_SECONDS. */
  ttlMultiplier: number;
}

export const WINDOW_SPECS: Record<TimeWindow, WindowSpec> = {
  DAY: {
    window: 'DAY',
    label: 'Current day',
    description: 'Intraday, 5-minute intervals',
    lookbackDays: 1,
    interval: '5m',
    ttlMultiplier: 1,
  },
  WEEK: {
    window: 'WEEK',
    label: 'Last 7 days',
    description: 'Last 7 calendar days, 30-minute intervals',
    lookbackDays: 7,
    interval: '30m',
    ttlMultiplier: 5,
  },
  QUARTER: {
    window: 'QUARTER',
    label: 'Last quarter',
    description: 'Last ~3 months, daily closes',
    lookbackDays: 92,
    interval: '1d',
    ttlMultiplier: 60,
  },
};

export function isTimeWindow(value: unknown): value is TimeWindow {
  return typeof value === 'string' && Object.hasOwn(WINDOW_SPECS, value);
}
