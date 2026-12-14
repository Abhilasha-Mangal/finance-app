import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DashboardPage } from './DashboardPage';
import { MockProvider } from '../services/mockProvider';
import type { MarketDataProvider } from '../services/MarketDataProvider';
import { MarketError } from '../types/market';
import { renderWithProviders } from '../test/renderWithProviders';

const fast = () => new MockProvider({ latencyMs: 0 });

describe('DashboardPage', () => {
  it('renders a quote card for IBM and each competitor', async () => {
    renderWithProviders(<DashboardPage />, fast());
    for (const symbol of ['IBM', 'MSFT', 'ORCL', 'SAP', 'CRM']) {
      const card = await screen.findByLabelText(`${symbol} quote`);
      await waitFor(() => expect(within(card).getByText(/USD/)).toBeInTheDocument());
    }
  });

  it('shows the three time-window tabs and switches the active view', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DashboardPage />, fast());

    expect(screen.getByRole('tab', { name: 'Current day' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByRole('region', { name: /Current day: % change comparison/ })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Last 7 days' }));
    expect(screen.getByRole('tab', { name: 'Last 7 days' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByRole('region', { name: /Last 7 days: % change comparison/ })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Last quarter' }));
    expect(await screen.findByRole('region', { name: /Last quarter: % change comparison/ })).toBeInTheDocument();
  });

  it('ranks all five companies once data has loaded', async () => {
    renderWithProviders(<DashboardPage />, fast());
    const table = await screen.findByRole('table');
    await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(6)); // header + 5
    await waitFor(() => expect(within(table).queryByText('n/a')).not.toBeInTheDocument());
    expect(within(table).getByText('1')).toBeInTheDocument();
  });

  it('shows a loading state while data is in flight', () => {
    const pending: MarketDataProvider = {
      getQuotes: () => new Promise(() => {}),
      getHistory: () => new Promise(() => {}),
    };
    renderWithProviders(<DashboardPage />, pending);
    expect(screen.getByRole('status')).toHaveTextContent(/loading chart/i);
  });

  it('isolates a failing symbol: its card and chart show an error while the others render', async () => {
    const base = fast();
    const flaky: MarketDataProvider = {
      getQuotes: async (symbols) => {
        const res = await base.getQuotes(symbols);
        return res.map((r) =>
          r.symbol === 'SAP' ? { ok: false as const, symbol: 'SAP', error: { code: 'UPSTREAM_UNAVAILABLE' as const, message: 'x' } } : r,
        );
      },
      getHistory: (symbol, window) =>
        symbol === 'SAP' ? Promise.reject(new MarketError('RATE_LIMITED', 'slow down', 'SAP')) : base.getHistory(symbol, window),
    };
    renderWithProviders(<DashboardPage />, flaky);

    const sapCard = await screen.findByLabelText('SAP quote');
    await waitFor(() => expect(within(sapCard).getByRole('alert')).toHaveTextContent(/temporarily unavailable/i));

    const chart = await screen.findByRole('region', { name: /% change comparison/ });
    await waitFor(() => expect(within(chart).getByRole('alert')).toHaveTextContent(/SAP.*too many requests/i));
    expect(await within(chart).findByTestId('comparison-chart')).toBeInTheDocument();

    const ibm = screen.getByLabelText('IBM quote');
    await waitFor(() => expect(within(ibm).getByText(/USD/)).toBeInTheDocument());
    expect(within(ibm).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows no-data for a symbol whose series is too short', async () => {
    const base = fast();
    const sparse: MarketDataProvider = {
      getQuotes: (s) => base.getQuotes(s),
      getHistory: async (symbol, window) => {
        const s = await base.getHistory(symbol, window);
        return symbol === 'ORCL' ? { ...s, points: s.points.slice(0, 1) } : s;
      },
    };
    renderWithProviders(<DashboardPage />, sparse);
    const chart = await screen.findByRole('region', { name: /% change comparison/ });
    await waitFor(() => expect(within(chart).getByRole('alert')).toHaveTextContent(/ORCL.*No data/i));
  });

  it('labels last-session data and stale data', async () => {
    const base = fast();
    const p: MarketDataProvider = {
      getQuotes: (s) => base.getQuotes(s),
      getHistory: async (symbol, window) => ({ ...(await base.getHistory(symbol, window)), isLastSession: true, stale: true }),
    };
    renderWithProviders(<DashboardPage />, p);
    expect(await screen.findByText('Last session')).toBeInTheDocument();
    expect(await screen.findByText(/Stale as of/)).toBeInTheDocument();
  });

  it('does not refetch history for the same window within the stale time', async () => {
    const base = fast();
    const getHistory = vi.fn((s: string, w: Parameters<MarketDataProvider['getHistory']>[1]) => base.getHistory(s, w));
    const user = userEvent.setup();
    renderWithProviders(<DashboardPage />, { getQuotes: (s) => base.getQuotes(s), getHistory });
    await screen.findByRole('region', { name: /Current day/ });
    await waitFor(() => expect(getHistory).toHaveBeenCalledTimes(5));
    await user.click(screen.getByRole('tab', { name: 'Last 7 days' }));
    await waitFor(() => expect(getHistory).toHaveBeenCalledTimes(10));
    await user.click(screen.getByRole('tab', { name: 'Current day' }));
    expect(getHistory).toHaveBeenCalledTimes(10);
  });
});
