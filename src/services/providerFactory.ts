import { HttpProvider } from './httpProvider';
import type { MarketDataProvider } from './MarketDataProvider';
import { MockProvider } from './mockProvider';

export type DataSource = 'mock' | 'live';

/** Mock is the default so the lab works offline; set VITE_DATA_SOURCE=live to use the proxy. */
export function resolveDataSource(value: string | undefined): DataSource {
  return value === 'live' ? 'live' : 'mock';
}

export function createProvider(source: DataSource = resolveDataSource(import.meta.env.VITE_DATA_SOURCE)): MarketDataProvider {
  return source === 'live' ? new HttpProvider() : new MockProvider();
}
