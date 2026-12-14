import type { PricePoint, PriceSeries, Quote } from '../types/market';

/** Percent change from `from` to `to`. Returns null when `from` is 0 or inputs are not finite. */
export function pctChange(from: number, to: number): number | null {
  if (!Number.isFinite(from) || !Number.isFinite(to) || from === 0) return null;
  return ((to - from) / from) * 100;
}

/** Drop null, NaN and non-finite candles and sort by time. */
export function cleanPoints(points: ReadonlyArray<{ t: number; close: number | null | undefined }>): PricePoint[] {
  return points
    .filter((p): p is PricePoint => typeof p.close === 'number' && Number.isFinite(p.close) && Number.isFinite(p.t))
    .sort((a, b) => a.t - b.t);
}

/** A series needs at least two points to draw a line. */
export function hasEnoughData(series: Pick<PriceSeries, 'points'> | undefined): boolean {
  return !!series && series.points.length >= 2;
}

/**
 * Rebase a series to percent change from its first point so companies with very
 * different share prices are comparable on one axis.
 */
export function rebase(points: readonly PricePoint[]): Array<{ t: number; pct: number }> {
  if (points.length === 0) return [];
  const base = points[0].close;
  if (base === 0 || !Number.isFinite(base)) return [];
  return points.map((p) => ({ t: p.t, pct: ((p.close - base) / base) * 100 }));
}

/** Percent change across the whole series, or null if it cannot be computed. */
export function seriesChangePercent(series: Pick<PriceSeries, 'points'>): number | null {
  if (series.points.length < 2) return null;
  return pctChange(series.points[0].close, series.points[series.points.length - 1].close);
}

export interface RankingRow {
  symbol: string;
  changePercent: number | null;
  rank: number | null;
}

/** Rank symbols by window change, best first. Symbols without data sort last and get no rank. */
export function rankByChange(entries: ReadonlyArray<{ symbol: string; changePercent: number | null }>): RankingRow[] {
  const withData = entries
    .filter((e): e is { symbol: string; changePercent: number } => e.changePercent !== null)
    .sort((a, b) => b.changePercent - a.changePercent);
  const without = entries.filter((e) => e.changePercent === null);
  return [
    ...withData.map((e, i) => ({ ...e, rank: i + 1 })),
    ...without.map((e) => ({ symbol: e.symbol, changePercent: null, rank: null })),
  ];
}

/**
 * Merge several rebased series onto one table keyed by timestamp, as expected by
 * a multi-line chart. Missing values are left undefined so lines can have gaps.
 */
export function mergeSeries(
  seriesBySymbol: ReadonlyArray<{ symbol: string; points: PricePoint[] }>,
): Array<Record<string, number | undefined> & { t: number }> {
  const rows = new Map<number, Record<string, number | undefined> & { t: number }>();
  for (const { symbol, points } of seriesBySymbol) {
    for (const r of rebase(points)) {
      const row = rows.get(r.t) ?? { t: r.t };
      row[symbol] = r.pct;
      rows.set(r.t, row);
    }
  }
  return [...rows.values()].sort((a, b) => a.t - b.t);
}

/** Day change derived from a quote's price and previous close (fallback if upstream omits it). */
export function deriveDayChange(quote: Pick<Quote, 'price' | 'previousClose'>): { change: number; changePercent: number } {
  const change = quote.price - quote.previousClose;
  return { change, changePercent: pctChange(quote.previousClose, quote.price) ?? 0 };
}
