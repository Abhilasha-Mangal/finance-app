import { QueryClient } from '@tanstack/react-query';
import { MarketError } from '../types/market';

/** Errors that will not get better by retrying. */
function isPermanent(error: unknown): boolean {
  return error instanceof MarketError && (error.code === 'INVALID_SYMBOL' || error.code === 'NO_DATA');
}

export function createQueryClient(overrides: { retry?: number | false } = {}): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: overrides.retry ?? ((failureCount, error) => failureCount < 2 && !isPermanent(error)),
      },
    },
  });
}
