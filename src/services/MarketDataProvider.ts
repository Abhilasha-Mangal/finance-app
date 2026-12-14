import type { PriceSeries, Quote, Result, TimeWindow } from '../types/market';

/**
 * The port the UI depends on. Implementations: HttpProvider (live, via the proxy)
 * and MockProvider (deterministic fixtures). Swapping the data source never
 * touches components or hooks.
 */
export interface MarketDataProvider {
  getQuotes(symbols: string[]): Promise<Array<Result<Quote>>>;
  getHistory(symbol: string, window: TimeWindow): Promise<PriceSeries>;
}
