import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { DashboardStateProvider } from '../hooks/useDashboardState';
import { MarketDataProviderContext } from '../hooks/MarketProviderContext';
import { createQueryClient } from '../lib/queryClient';
import type { MarketDataProvider } from '../services/MarketDataProvider';
import { MockProvider } from '../services/mockProvider';

/** Wraps UI in the same providers as <App/>, with retries off so error tests are fast. */
export function renderWithProviders(ui: ReactElement, provider: MarketDataProvider = new MockProvider({ latencyMs: 0 })) {
  const client = createQueryClient({ retry: false });
  return render(
    <QueryClientProvider client={client}>
      <MarketDataProviderContext provider={provider}>
        <DashboardStateProvider>{ui}</DashboardStateProvider>
      </MarketDataProviderContext>
    </QueryClientProvider>,
  );
}
