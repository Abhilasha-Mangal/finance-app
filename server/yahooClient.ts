/**
 * The ONLY file that imports yahoo-finance2. Everything else in server/ depends on
 * the `YahooClient` interface, so it can be mocked in tests and swapped later.
 */
import YahooFinance from 'yahoo-finance2';

export interface RawQuote {
  symbol: string;
  shortName?: string;
  longName?: string;
  currency?: string;
  marketState?: string;
  regularMarketPrice?: number;
  regularMarketPreviousClose?: number;
  regularMarketChange?: number;
  regularMarketChangePercent?: number;
  regularMarketTime?: Date | number;
}

export interface RawCandle {
  date: Date | number | string;
  close: number | null;
}

export interface RawChart {
  currency?: string;
  /** Exchange offset from UTC in seconds, used to group candles by local trading day. */
  gmtoffset?: number;
  previousClose?: number;
  candles: RawCandle[];
}

export interface ChartRequest {
  period1: Date;
  period2: Date;
  interval: '5m' | '30m' | '1d';
}

export interface YahooClient {
  /** Returns one entry per requested symbol that Yahoo recognised; unknown symbols are simply absent. */
  quotes(symbols: string[]): Promise<RawQuote[]>;
  chart(symbol: string, req: ChartRequest): Promise<RawChart>;
}

export function createYahooClient(): YahooClient {
  const yf = new YahooFinance({ suppressNotices: ['yahooSurvey'] });
  return {
    async quotes(symbols) {
      const result = await yf.quote(symbols, { return: 'array' });
      return result as unknown as RawQuote[];
    },
    async chart(symbol, req) {
      const result = await yf.chart(symbol, { ...req, includePrePost: false, return: 'array' });
      return {
        currency: result.meta.currency,
        gmtoffset: result.meta.gmtoffset,
        previousClose: result.meta.chartPreviousClose ?? result.meta.previousClose,
        candles: result.quotes.map((q) => ({ date: q.date, close: q.close })),
      };
    },
  };
}
