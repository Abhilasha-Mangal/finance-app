import { MarketError, type MarketErrorCode, type PriceSeries, type Quote, type Result, type TimeWindow } from '../types/market';
import type { MarketDataProvider } from './MarketDataProvider';

const KNOWN_CODES: readonly MarketErrorCode[] = [
  'INVALID_SYMBOL',
  'RATE_LIMITED',
  'UPSTREAM_UNAVAILABLE',
  'NO_DATA',
  'NETWORK',
];

function isCode(v: unknown): v is MarketErrorCode {
  return typeof v === 'string' && (KNOWN_CODES as readonly string[]).includes(v);
}

/** Calls the local Express proxy (`/api/*`), which wraps yahoo-finance2. */
export class HttpProvider implements MarketDataProvider {
  constructor(
    private readonly baseUrl = '/api',
    private readonly fetchFn: typeof fetch = (...args) => fetch(...args),
  ) {}

  private async request<T>(path: string, symbol?: string): Promise<T> {
    let res: Response;
    try {
      res = await this.fetchFn(`${this.baseUrl}${path}`);
    } catch {
      throw new MarketError('NETWORK', 'Could not reach the market data service.', symbol);
    }
    if (!res.ok) {
      let code: MarketErrorCode = res.status === 429 ? 'RATE_LIMITED' : res.status === 404 || res.status === 400 ? 'INVALID_SYMBOL' : 'UPSTREAM_UNAVAILABLE';
      let message = 'Market data request failed.';
      try {
        const body = (await res.json()) as { error?: { code?: unknown; message?: unknown } };
        if (isCode(body.error?.code)) code = body.error.code;
        if (typeof body.error?.message === 'string') message = body.error.message;
      } catch {
        // Non-JSON error body: keep defaults.
      }
      throw new MarketError(code, message, symbol);
    }
    return (await res.json()) as T;
  }

  async getQuotes(symbols: string[]): Promise<Array<Result<Quote>>> {
    const q = encodeURIComponent(symbols.join(','));
    return this.request<Array<Result<Quote>>>(`/quotes?symbols=${q}`);
  }

  async getHistory(symbol: string, window: TimeWindow): Promise<PriceSeries> {
    return this.request<PriceSeries>(`/history?symbol=${encodeURIComponent(symbol)}&window=${window}`, symbol);
  }
}
