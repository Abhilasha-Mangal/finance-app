import { SYMBOL_PATTERN } from '../config/companies';
import { cleanPoints, deriveDayChange } from '../domain/metrics';
import { MarketError, type PriceSeries, type Quote, type Result, type TimeWindow } from '../types/market';
import type { MarketDataProvider } from './MarketDataProvider';
import { WINDOW_SPECS } from '../config/timeWindows';

/**
 * Base prices for the symbols the mock knows about. Anything else is "unknown" (INVALID_SYMBOL).
 * Every symbol in src/config/companies.ts needs an entry here (enforced by providers.test.ts).
 */
const FIXTURES: Record<string, { name: string; base: number; vol: number }> = {
  IBM: { name: 'International Business Machines', base: 235, vol: 0.012 },
  MSFT: { name: 'Microsoft Corporation', base: 430, vol: 0.014 },
  ORCL: { name: 'Oracle Corporation', base: 175, vol: 0.02 },
  SAP: { name: 'SAP SE', base: 260, vol: 0.013 },
  CRM: { name: 'Salesforce, Inc.', base: 300, vol: 0.017 },
  // Extra symbols so the "user-selected company" feature can be demoed offline.
  AAPL: { name: 'Apple Inc.', base: 225, vol: 0.015 },
  GOOGL: { name: 'Alphabet Inc.', base: 175, vol: 0.016 },
  NVDA: { name: 'NVIDIA Corporation', base: 130, vol: 0.03 },
  AMZN: { name: 'Amazon.com, Inc.', base: 200, vol: 0.017 },
};

/** Small deterministic PRNG (mulberry32) seeded from a string. */
function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MINUTE = 60_000;
const DAY_MS = 24 * 60 * MINUTE;

export interface MockProviderOptions {
  /** Artificial latency in ms. Default 150 so loading states are visible in demos. */
  latencyMs?: number;
  /** Clock override for deterministic tests. */
  now?: () => number;
}

export class MockProvider implements MarketDataProvider {
  private readonly latencyMs: number;
  private readonly now: () => number;

  constructor(options: MockProviderOptions = {}) {
    this.latencyMs = options.latencyMs ?? 150;
    this.now = options.now ?? Date.now;
  }

  private async delay(): Promise<void> {
    if (this.latencyMs > 0) await new Promise((r) => setTimeout(r, this.latencyMs));
  }

  private assertKnown(symbol: string): { name: string; base: number; vol: number } {
    if (!SYMBOL_PATTERN.test(symbol) || !Object.hasOwn(FIXTURES, symbol)) {
      throw new MarketError('INVALID_SYMBOL', `Unknown or unsupported symbol "${symbol}".`, symbol);
    }
    return FIXTURES[symbol];
  }

  async getQuotes(symbols: string[]): Promise<Array<Result<Quote>>> {
    await this.delay();
    return symbols.map((symbol): Result<Quote> => {
      try {
        const fx = this.assertKnown(symbol);
        const rand = seeded(`${symbol}:quote`);
        const previousClose = round(fx.base * (1 + (rand() - 0.5) * 0.02));
        const price = round(previousClose * (1 + (rand() - 0.5) * 0.04));
        const { change, changePercent } = deriveDayChange({ price, previousClose });
        return {
          ok: true,
          symbol,
          value: {
            symbol,
            name: fx.name,
            currency: 'USD',
            price,
            previousClose,
            change: round(change),
            changePercent: round(changePercent),
            marketState: 'REGULAR',
            asOf: new Date(this.now()).toISOString(),
          },
        };
      } catch (e) {
        return toFailure(symbol, e);
      }
    });
  }

  async getHistory(symbol: string, window: TimeWindow): Promise<PriceSeries> {
    await this.delay();
    const fx = this.assertKnown(symbol);
    const spec = WINDOW_SPECS[window];
    const now = this.now();
    const stepMs = spec.interval === '5m' ? 5 * MINUTE : spec.interval === '30m' ? 30 * MINUTE : DAY_MS;
    // Intraday windows cover 6.5 trading hours; multi-day windows span the lookback.
    const span = window === 'DAY' ? 6.5 * 60 * MINUTE : spec.lookbackDays * DAY_MS;
    const count = Math.max(2, Math.floor(span / stepMs));
    const start = now - count * stepMs;

    const rand = seeded(`${symbol}:${window}`);
    let price = fx.base * (1 + (rand() - 0.5) * 0.04);
    const stepVol = window === 'QUARTER' ? fx.vol : window === 'WEEK' ? fx.vol / 3 : fx.vol / 8;
    const raw = Array.from({ length: count }, (_, i) => {
      price *= 1 + (rand() - 0.48) * stepVol * 2;
      return { t: start + i * stepMs, close: round(price) };
    });
    const points = cleanPoints(raw);
    return {
      symbol,
      window,
      currency: 'USD',
      points,
      previousClose: points[0]?.close ?? null,
      asOf: new Date(now).toISOString(),
    };
  }
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

function toFailure(symbol: string, e: unknown): Result<Quote> {
  if (e instanceof MarketError) return { ok: false, symbol, error: { code: e.code, message: e.message } };
  return { ok: false, symbol, error: { code: 'UPSTREAM_UNAVAILABLE', message: 'Unexpected error.' } };
}
