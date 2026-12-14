import { useQueries } from '@tanstack/react-query';
import type { PriceSeries, TimeWindow } from '../types/market';
import { useMarketProvider } from './MarketProviderContext';

export interface SeriesEntry {
  symbol: string;
  series?: PriceSeries;
  error?: Error;
  isLoading: boolean;
}

/**
 * One query per symbol, so a failing ticker only affects its own entry.
 * Pass a single symbol for single-company charts.
 */
export function usePriceSeries(symbols: readonly string[], window: TimeWindow): SeriesEntry[] {
  const provider = useMarketProvider();
  return useQueries({
    queries: symbols.map((symbol) => ({
      queryKey: ['history', symbol, window],
      queryFn: () => provider.getHistory(symbol, window),
      refetchInterval: window === 'DAY' ? 60_000 : false,
    })),
    combine: (results) =>
      results.map((r, i) => ({
        symbol: symbols[i],
        series: r.data,
        error: r.error ?? undefined,
        isLoading: r.isLoading,
      })),
  });
}
