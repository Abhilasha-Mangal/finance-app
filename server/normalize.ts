import { cleanPoints, deriveDayChange } from '../src/domain/metrics';
import type { MarketState, PriceSeries, Quote, TimeWindow } from '../src/types/market';
import type { RawChart, RawQuote } from './yahooClient';

function toMs(d: Date | number | string): number {
  return d instanceof Date ? d.getTime() : typeof d === 'number' ? d : new Date(d).getTime();
}

function toMarketState(s: string | undefined): MarketState {
  switch (s) {
    case 'REGULAR':
    case 'CLOSED':
    case 'PRE':
    case 'POST':
      return s;
    case 'PREPRE':
      return 'PRE';
    case 'POSTPOST':
      return 'POST';
    default:
      return 'UNKNOWN';
  }
}

/** Raw Yahoo quote -> shared Quote. Returns null if price data is missing. */
export function normalizeQuote(raw: RawQuote, now: number): Quote | null {
  const price = raw.regularMarketPrice;
  const previousClose = raw.regularMarketPreviousClose;
  if (typeof price !== 'number' || typeof previousClose !== 'number') return null;
  const derived = deriveDayChange({ price, previousClose });
  return {
    symbol: raw.symbol,
    name: raw.shortName ?? raw.longName ?? raw.symbol,
    currency: raw.currency ?? 'USD',
    price,
    previousClose,
    change: raw.regularMarketChange ?? derived.change,
    changePercent: raw.regularMarketChangePercent ?? derived.changePercent,
    marketState: toMarketState(raw.marketState),
    asOf: new Date(raw.regularMarketTime ? toMs(raw.regularMarketTime) : now).toISOString(),
  };
}

/** Raw Yahoo chart -> shared PriceSeries with null candles removed. */
export function normalizeChart(symbol: string, window: TimeWindow, raw: RawChart, now: number): PriceSeries {
  const points = cleanPoints(raw.candles.map((c) => ({ t: toMs(c.date), close: c.close })));
  return {
    symbol,
    window,
    currency: raw.currency ?? 'USD',
    points,
    previousClose: raw.previousClose ?? null,
    asOf: new Date(now).toISOString(),
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Keep only the points from the most recent trading day, where "day" is the exchange-local
 * calendar day (UTC shifted by `gmtoffsetSeconds`).
 */
export function lastSessionPoints(points: PriceSeries['points'], gmtoffsetSeconds = 0): PriceSeries['points'] {
  if (points.length === 0) return points;
  const dayOf = (t: number) => Math.floor((t + gmtoffsetSeconds * 1000) / DAY_MS);
  const lastDay = dayOf(points[points.length - 1].t);
  return points.filter((p) => dayOf(p.t) === lastDay);
}
