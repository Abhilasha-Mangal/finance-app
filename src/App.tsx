import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { DashboardStateProvider } from './hooks/useDashboardState';
import { MarketDataProviderContext } from './hooks/MarketProviderContext';
import { createQueryClient } from './lib/queryClient';
import { DashboardPage } from './pages/DashboardPage';
import type { MarketDataProvider } from './services/MarketDataProvider';
import { createProvider } from './services/providerFactory';

export default function App({ provider }: { provider?: MarketDataProvider }) {
  const [queryClient] = useState(() => createQueryClient());
  const [resolved] = useState(() => provider ?? createProvider());
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <MarketDataProviderContext provider={resolved}>
          <DashboardStateProvider>
            <AppShell>
              <DashboardPage />
            </AppShell>
          </DashboardStateProvider>
        </MarketDataProviderContext>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
