import { createContext, useContext, type ReactNode } from 'react';
import type { MarketDataProvider } from '../services/MarketDataProvider';

const ProviderContext = createContext<MarketDataProvider | null>(null);

export function MarketDataProviderContext({ provider, children }: { provider: MarketDataProvider; children: ReactNode }) {
  return <ProviderContext.Provider value={provider}>{children}</ProviderContext.Provider>;
}

export function useMarketProvider(): MarketDataProvider {
  const provider = useContext(ProviderContext);
  if (!provider) throw new Error('useMarketProvider must be used inside <MarketDataProviderContext>.');
  return provider;
}
