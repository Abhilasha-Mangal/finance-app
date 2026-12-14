import { describe, expect, it } from 'vitest';
import {
  cleanPoints,
  deriveDayChange,
  hasEnoughData,
  mergeSeries,
  pctChange,
  rankByChange,
  rebase,
  seriesChangePercent,
} from './metrics';

describe('pctChange', () => {
  it('computes percent change', () => {
    expect(pctChange(100, 110)).toBeCloseTo(10);
    expect(pctChange(200, 150)).toBeCloseTo(-25);
  });

  it('returns null for a zero base or non-finite input', () => {
    expect(pctChange(0, 10)).toBeNull();
    expect(pctChange(Number.NaN, 10)).toBeNull();
    expect(pctChange(10, Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe('cleanPoints', () => {
  it('drops null, undefined and NaN closes and sorts by time', () => {
    const result = cleanPoints([
      { t: 3, close: 30 },
      { t: 1, close: 10 },
      { t: 2, close: null },
      { t: 4, close: undefined },
      { t: 5, close: Number.NaN },
    ]);
    expect(result).toEqual([
      { t: 1, close: 10 },
      { t: 3, close: 30 },
    ]);
  });
});

describe('hasEnoughData', () => {
  it('requires at least two points', () => {
    expect(hasEnoughData(undefined)).toBe(false);
    expect(hasEnoughData({ points: [] })).toBe(false);
    expect(hasEnoughData({ points: [{ t: 1, close: 1 }] })).toBe(false);
    expect(hasEnoughData({ points: [{ t: 1, close: 1 }, { t: 2, close: 2 }] })).toBe(true);
  });
});

describe('rebase', () => {
  it('starts at 0% and expresses later points relative to the first', () => {
    const out = rebase([
      { t: 1, close: 50 },
      { t: 2, close: 55 },
      { t: 3, close: 45 },
    ]);
    expect(out.map((p) => p.pct)).toEqual([0, 10, -10]);
  });

  it('returns an empty array for empty input or a zero base', () => {
    expect(rebase([])).toEqual([]);
    expect(rebase([{ t: 1, close: 0 }, { t: 2, close: 5 }])).toEqual([]);
  });
});

describe('seriesChangePercent', () => {
  it('uses first and last point', () => {
    expect(
      seriesChangePercent({ points: [{ t: 1, close: 100 }, { t: 2, close: 90 }, { t: 3, close: 120 }] }),
    ).toBeCloseTo(20);
  });

  it('is null with fewer than two points', () => {
    expect(seriesChangePercent({ points: [{ t: 1, close: 100 }] })).toBeNull();
  });
});

describe('rankByChange', () => {
  it('ranks best first and puts symbols without data last with no rank', () => {
    const rows = rankByChange([
      { symbol: 'A', changePercent: 1 },
      { symbol: 'B', changePercent: null },
      { symbol: 'C', changePercent: 5 },
      { symbol: 'D', changePercent: -2 },
    ]);
    expect(rows.map((r) => [r.symbol, r.rank])).toEqual([
      ['C', 1],
      ['A', 2],
      ['D', 3],
      ['B', null],
    ]);
  });

  it('handles empty input', () => {
    expect(rankByChange([])).toEqual([]);
  });
});

describe('mergeSeries', () => {
  it('merges rebased series by timestamp and leaves gaps undefined', () => {
    const rows = mergeSeries([
      { symbol: 'A', points: [{ t: 1, close: 100 }, { t: 2, close: 110 }] },
      { symbol: 'B', points: [{ t: 2, close: 10 }, { t: 3, close: 5 }] },
    ]);
    expect(rows).toEqual([
      { t: 1, A: 0 },
      { t: 2, A: 10, B: 0 },
      { t: 3, B: -50 },
    ]);
  });
});

describe('deriveDayChange', () => {
  it('derives change and percent from price and previous close', () => {
    const { change, changePercent } = deriveDayChange({ price: 105, previousClose: 100 });
    expect(change).toBe(5);
    expect(changePercent).toBeCloseTo(5);
  });
});
