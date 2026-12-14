export type TimeWindow = 'DAY' | 'WEEK' | 'QUARTER';

export const TIME_WINDOWS: readonly TimeWindow[] = ['DAY', 'WEEK', 'QUARTER'];

export type MarketState = 'REGULAR' | 'CLOSED' | 'PRE' | 'POST' | 'UNKNOWN';

export interface Quote {
  symbol: string;
  name: string;
  currency: string;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  marketState: MarketState;
  /** True when served from an expired cache entry because upstream failed. */
  stale?: boolean;
  /** ISO timestamp of the data (used by the stale badge). */
  asOf: string;
}

export interface PricePoint {
  /** Epoch milliseconds. */
  t: number;
  close: number;
}

export interface PriceSeries {
  symbol: string;
  window: TimeWindow;
  currency: string;
  points: PricePoint[];
  previousClose: number | null;
  /** True when the current-day request fell back to the last completed session. */
  isLastSession?: boolean;
  stale?: boolean;
  asOf: string;
}

export type MarketErrorCode =
  | 'INVALID_SYMBOL'
  | 'RATE_LIMITED'
  | 'UPSTREAM_UNAVAILABLE'
  | 'NO_DATA'
  | 'NETWORK';

export class MarketError extends Error {
  readonly code: MarketErrorCode;
  readonly symbol?: string;

  constructor(code: MarketErrorCode, message: string, symbol?: string) {
    super(message);
    this.name = 'MarketError';
    this.code = code;
    this.symbol = symbol;
  }
}

/** Per-symbol outcome so one failing ticker never blanks the whole dashboard. */
export type Result<T> =
  | { ok: true; symbol: string; value: T }
  | { ok: false; symbol: string; error: { code: MarketErrorCode; message: string } };
