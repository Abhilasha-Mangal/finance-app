import { Router } from 'express';
import { SYMBOL_PATTERN } from '../../src/config/companies';
import { isTimeWindow, WINDOW_SPECS } from '../../src/config/timeWindows';
import type { MarketErrorCode, PriceSeries, Quote, Result } from '../../src/types/market';
import { TtlCache } from '../cache';
import { lastSessionPoints, normalizeChart, normalizeQuote } from '../normalize';
import type { YahooClient } from '../yahooClient';

export interface MarketRouterOptions {
  client: YahooClient;
  /** Base TTL in seconds; windows multiply it (see WINDOW_SPECS.ttlMultiplier). */
  ttlSeconds: number;
  now?: () => number;
}

const MAX_SYMBOLS = 10;
const DAY_MS = 24 * 60 * 60 * 1000;
/** The current-day view asks for several days so it can fall back to the last session on weekends. */
const DAY_FALLBACK_LOOKBACK_DAYS = 5;
/** If the newest point is older than this, the market is not in a live session. */
const LIVE_SESSION_MAX_AGE_MS = 18 * 60 * 60 * 1000;

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: MarketErrorCode,
    message: string,
  ) {
    super(message);
  }
}

/** Map any upstream failure to a safe, typed error. Raw upstream text is logged, never returned. */
export function classifyError(e: unknown): HttpError {
  if (e instanceof HttpError) return e;
  const text = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  if (/429|too many requests/i.test(text)) {
    return new HttpError(429, 'RATE_LIMITED', 'Too many requests to the market data provider.');
  }
  if (/not found|no data found|delisted|BadRequest|invalid symbol/i.test(text)) {
    return new HttpError(404, 'INVALID_SYMBOL', 'Symbol not found.');
  }
  return new HttpError(502, 'UPSTREAM_UNAVAILABLE', 'Market data provider is unavailable.');
}

export function createMarketRouter({ client, ttlSeconds, now = Date.now }: MarketRouterOptions): Router {
  const quoteCache = new TtlCache<Quote>(now);
  const historyCache = new TtlCache<PriceSeries>(now);
  const router = Router();

  router.get('/quotes', async (req, res) => {
    const raw = typeof req.query.symbols === 'string' ? req.query.symbols : '';
    const symbols = [...new Set(raw.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean))];
    if (symbols.length === 0 || symbols.length > MAX_SYMBOLS || !symbols.every((s) => SYMBOL_PATTERN.test(s))) {
      res.status(400).json({ error: { code: 'INVALID_SYMBOL', message: `Provide 1-${MAX_SYMBOLS} valid symbols.` } });
      return;
    }

    const results = new Map<string, Result<Quote>>();
    const needed: string[] = [];
    for (const s of symbols) {
      const hit = quoteCache.get(s);
      if (hit?.fresh) results.set(s, { ok: true, symbol: s, value: hit.value });
      else needed.push(s);
    }

    if (needed.length > 0) {
      try {
        const rawQuotes = await client.quotes(needed);
        for (const s of needed) {
          const rq = rawQuotes.find((q) => q.symbol.toUpperCase() === s);
          if (!rq) {
            results.set(s, { ok: false, symbol: s, error: { code: 'INVALID_SYMBOL', message: 'Symbol not found.' } });
            continue;
          }
          const quote = normalizeQuote(rq, now());
          if (!quote) {
            results.set(s, { ok: false, symbol: s, error: { code: 'NO_DATA', message: 'No quote data available.' } });
            continue;
          }
          quoteCache.set(s, quote, ttlSeconds * 1000);
          results.set(s, { ok: true, symbol: s, value: quote });
        }
      } catch (e) {
        console.error('quotes upstream failure:', e);
        const err = classifyError(e);
        for (const s of needed) {
          const stale = quoteCache.get(s);
          results.set(
            s,
            stale
              ? { ok: true, symbol: s, value: { ...stale.value, stale: true } }
              : { ok: false, symbol: s, error: { code: err.code, message: err.message } },
          );
        }
      }
    }

    res.json(symbols.map((s) => results.get(s)));
  });

  router.get('/history', async (req, res) => {
    const symbol = typeof req.query.symbol === 'string' ? req.query.symbol.trim().toUpperCase() : '';
    const window = req.query.window;
    if (!SYMBOL_PATTERN.test(symbol)) {
      res.status(400).json({ error: { code: 'INVALID_SYMBOL', message: 'Provide a valid symbol.' } });
      return;
    }
    if (!isTimeWindow(window)) {
      res.status(400).json({ error: { code: 'NO_DATA', message: 'window must be DAY, WEEK or QUARTER.' } });
      return;
    }

    const key = `${symbol}:${window}`;
    const hit = historyCache.get(key);
    if (hit?.fresh) {
      res.json(hit.value);
      return;
    }

    const spec = WINDOW_SPECS[window];
    try {
      const t = now();
      const lookbackDays = window === 'DAY' ? DAY_FALLBACK_LOOKBACK_DAYS : spec.lookbackDays;
      const rawChart = await client.chart(symbol, {
        period1: new Date(t - lookbackDays * DAY_MS),
        period2: new Date(t),
        interval: spec.interval,
      });
      let series = normalizeChart(symbol, window, rawChart, t);
      if (window === 'DAY') {
        const last = series.points[series.points.length - 1];
        series = {
          ...series,
          points: lastSessionPoints(series.points, rawChart.gmtoffset),
          isLastSession: !!last && t - last.t > LIVE_SESSION_MAX_AGE_MS,
        };
      }
      if (series.points.length === 0) throw new HttpError(404, 'NO_DATA', 'No price data for this period.');
      historyCache.set(key, series, ttlSeconds * spec.ttlMultiplier * 1000);
      res.json(series);
    } catch (e) {
      const err = classifyError(e);
      if (err.code !== 'INVALID_SYMBOL' && err.code !== 'NO_DATA') console.error('history upstream failure:', e);
      if (hit && err.code !== 'INVALID_SYMBOL' && err.code !== 'NO_DATA') {
        res.json({ ...hit.value, stale: true });
        return;
      }
      res.status(err.status).json({ error: { code: err.code, message: err.message } });
    }
  });

  return router;
}
