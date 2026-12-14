// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { TtlCache } from '../cache';
import { lastSessionPoints, normalizeChart, normalizeQuote } from '../normalize';

describe('normalizeQuote', () => {
  it('maps fields and prefers upstream change values', () => {
    const q = normalizeQuote(
      { symbol: 'IBM', shortName: 'IBM', regularMarketPrice: 110, regularMarketPreviousClose: 100, regularMarketChange: 9, regularMarketChangePercent: 9, marketState: 'POSTPOST' },
      0,
    );
    expect(q).toMatchObject({ symbol: 'IBM', change: 9, changePercent: 9, marketState: 'POST', currency: 'USD' });
  });

  it('derives change when upstream omits it, and falls back for unknown market state', () => {
    const q = normalizeQuote({ symbol: 'X', regularMarketPrice: 105, regularMarketPreviousClose: 100 }, 0);
    expect(q).toMatchObject({ name: 'X', change: 5, changePercent: 5, marketState: 'UNKNOWN' });
  });

  it('returns null when price data is missing', () => {
    expect(normalizeQuote({ symbol: 'X' }, 0)).toBeNull();
  });
});

describe('normalizeChart', () => {
  it('accepts Date, number and string timestamps and sorts them', () => {
    const s = normalizeChart(
      'IBM',
      'WEEK',
      { candles: [{ date: 2000, close: 2 }, { date: new Date(1000), close: 1 }, { date: '1970-01-01T00:00:03Z', close: 3 }, { date: 4000, close: null }] },
      0,
    );
    expect(s.points.map((p) => p.t)).toEqual([1000, 2000, 3000]);
    expect(s.previousClose).toBeNull();
  });
});

describe('lastSessionPoints', () => {
  const H = 3_600_000;

  it('keeps only points from the newest trading day', () => {
    const pts = [{ t: 0, close: 1 }, { t: 40 * H, close: 2 }, { t: 41 * H, close: 3 }];
    expect(lastSessionPoints(pts)).toEqual([pts[1], pts[2]]);
    expect(lastSessionPoints([])).toEqual([]);
  });

  it('does not include the previous day close early in a session (regression)', () => {
    // prev day last candle 20:55Z, today first candles 14:30Z/14:35Z (US market, gmtoffset -5h)
    const prev = { t: Date.UTC(2026, 0, 13, 20, 55), close: 1 };
    const today = [{ t: Date.UTC(2026, 0, 14, 14, 30), close: 2 }, { t: Date.UTC(2026, 0, 14, 14, 35), close: 3 }];
    expect(lastSessionPoints([prev, ...today], -5 * 3600)).toEqual(today);
  });

  it('groups by exchange-local day, not UTC day', () => {
    // 23:00Z and 01:00Z (next UTC day) are the same local day at gmtoffset +2h (03:00 Eastern Europe is a new day, 01:00Z=03:00 local)
    const a = { t: Date.UTC(2026, 0, 14, 8, 0), close: 1 }; // 10:00 local
    const b = { t: Date.UTC(2026, 0, 14, 21, 0), close: 2 }; // 23:00 local
    const c = { t: Date.UTC(2026, 0, 14, 23, 0), close: 3 }; // 01:00 local next day
    expect(lastSessionPoints([a, b, c], 2 * 3600)).toEqual([c]);
    expect(lastSessionPoints([a, b], 2 * 3600)).toEqual([a, b]);
  });
});

describe('TtlCache', () => {
  it('reports fresh then stale, and evicts the oldest at capacity', () => {
    let t = 0;
    const c = new TtlCache<number>(() => t, 2);
    c.set('a', 1, 10);
    expect(c.get('a')).toMatchObject({ value: 1, fresh: true });
    t = 11;
    expect(c.get('a')).toMatchObject({ value: 1, fresh: false });
    c.set('b', 2, 10);
    c.set('c', 3, 10);
    expect(c.get('a')).toBeUndefined();
    expect(c.get('c')?.value).toBe(3);
  });
});
