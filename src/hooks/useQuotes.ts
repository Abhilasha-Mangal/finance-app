import { useQuery } from '@tanstack/react-query';
import type { Quote, Result } from '../types/market';
import { useMarketProvider } from './MarketProviderContext';

export function useQuotes(symbols: readonly string[]) {
  const provider = useMarketProvider();
  const list = [...symbols];
  return useQuery<Array<Result<Quote>>>({
    queryKey: ['quotes', list],
    queryFn: () => provider.getQuotes(list),
    refetchInterval: 60_000,
    enabled: list.length > 0,
  });
}
