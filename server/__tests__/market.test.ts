// @vitest-environment node
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import type { ChartRequest, RawChart, RawQuote, YahooClient } from '../yahooClient';

const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 0, 14, 16, 0, 0); // a Wednesday afternoon

function rawQuote(symbol: string, price = 110, previousClose = 100): RawQuote {
  return { symbol, shortName: `${symbol} Inc`, currency: 'USD', marketState: 'REGULAR', regularMarketPrice: price, regularMarketPreviousClose: previousClose };
}

function chartOf(endMs: number, n = 5, closes?: Array<number | null>): RawChart {
  return {
    currency: 'USD',
    previousClose: 100,
    candles: Array.from({ length: n }, (_, i) => ({
      date: new Date(endMs - (n - 1 - i) * 5 * 60_000),
      close: closes ? closes[i] : 100 + i,
    })),
  };
}

function fakeClient(overrides: Partial<YahooClient> = {}): YahooClient & { quotes: ReturnType<typeof vi.fn>; chart: ReturnType<typeof vi.fn> } {
  return {
    quotes: vi.fn(async (symbols: string[]) => symbols.filter((s) => s !== 'NOPE').map((s) => rawQuote(s))),
    chart: vi.fn(async () => chartOf(NOW)),
    ...overrides,
  } as never;
}

let clock: number;
beforeEach(() => {
  clock = NOW;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
const now = () => clock;

describe('GET /api/quotes', () => {
  it('returns normalized quotes in request order', async () => {
    const app = createApp({ client: fakeClient(), now });
    const res = await request(app).get('/api/quotes?symbols=ibm,MSFT');
    expect(res.status).toBe(200);
    expect(res.body.map((r: { symbol: string }) => r.symbol)).toEqual(['IBM', 'MSFT']);
    expect(res.body[0]).toMatchObject({ ok: true, value: { symbol: 'IBM', price: 110, change: 10, changePercent: 10 } });
  });

  it('rejects missing, malformed or too many symbols', async () => {
    const app = createApp({ client: fakeClient(), now });
    expect((await request(app).get('/api/quotes')).status).toBe(400);
    expect((await request(app).get('/api/quotes?symbols=IBM,$$$')).status).toBe(400);
    const many = Array.from({ length: 11 }, (_, i) => `S${i}`).join(',');
    expect((await request(app).get(`/api/quotes?symbols=${many}`)).status).toBe(400);
  });

  it('isolates an unknown symbol from the rest', async () => {
    const app = createApp({ client: fakeClient(), now });
    const res = await request(app).get('/api/quotes?symbols=IBM,NOPE');
    expect(res.status).toBe(200);
    expect(res.body[0].ok).toBe(true);
    expect(res.body[1]).toMatchObject({ ok: false, symbol: 'NOPE', error: { code: 'INVALID_SYMBOL' } });
  });

  it('reports NO_DATA when Yahoo returns a quote without a price', async () => {
    const client = fakeClient({ quotes: vi.fn(async () => [{ symbol: 'IBM' }]) });
    const res = await request(createApp({ client, now })).get('/api/quotes?symbols=IBM');
    expect(res.body[0]).toMatchObject({ ok: false, error: { code: 'NO_DATA' } });
  });

  it('serves from cache within the TTL and refetches after it', async () => {
    const client = fakeClient();
    const app = createApp({ client, ttlSeconds: 60, now });
    await request(app).get('/api/quotes?symbols=IBM');
    await request(app).get('/api/quotes?symbols=IBM');
    expect(client.quotes).toHaveBeenCalledTimes(1);
    clock += 61_000;
    await request(app).get('/api/quotes?symbols=IBM');
    expect(client.quotes).toHaveBeenCalledTimes(2);
  });

  it('serves stale data flagged stale when upstream fails after expiry', async () => {
    const client = fakeClient();
    const app = createApp({ client, ttlSeconds: 60, now });
    await request(app).get('/api/quotes?symbols=IBM');
    clock += 120_000;
    client.quotes.mockRejectedValueOnce(new Error('boom'));
    const res = await request(app).get('/api/quotes?symbols=IBM');
    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({ ok: true, value: { symbol: 'IBM', stale: true } });
  });

  it('returns a typed per-symbol error without leaking upstream text', async () => {
    const client = fakeClient({ quotes: vi.fn(async () => { throw new Error('secret internal host failure'); }) });
    const res = await request(createApp({ client, now })).get('/api/quotes?symbols=IBM');
    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({ ok: false, error: { code: 'UPSTREAM_UNAVAILABLE' } });
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });

  it('maps a 429 to RATE_LIMITED', async () => {
    const client = fakeClient({ quotes: vi.fn(async () => { throw new Error('HTTP 429 Too Many Requests'); }) });
    const res = await request(createApp({ client, now })).get('/api/quotes?symbols=IBM');
    expect(res.body[0].error.code).toBe('RATE_LIMITED');
  });
});

describe('GET /api/history', () => {
  it('validates symbol and window', async () => {
    const app = createApp({ client: fakeClient(), now });
    expect((await request(app).get('/api/history?symbol=$$&window=WEEK')).status).toBe(400);
    expect((await request(app).get('/api/history?symbol=IBM&window=YEAR')).status).toBe(400);
    expect((await request(app).get('/api/history?symbol=IBM')).status).toBe(400);
  });

  it('returns a normalized series and drops null candles', async () => {
    const client = fakeClient({ chart: vi.fn(async () => chartOf(NOW, 4, [100, null, 102, 103])) });
    const res = await request(createApp({ client, now })).get('/api/history?symbol=IBM&window=WEEK');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ symbol: 'IBM', window: 'WEEK', currency: 'USD', previousClose: 100 });
    expect(res.body.points).toHaveLength(3);
  });

  it('requests the interval and lookback for each window', async () => {
    const client = fakeClient();
    const app = createApp({ client, now });
    await request(app).get('/api/history?symbol=IBM&window=QUARTER');
    const req = client.chart.mock.calls[0][1] as ChartRequest;
    expect(req.interval).toBe('1d');
    expect(Math.round((req.period2.getTime() - req.period1.getTime()) / (24 * HOUR))).toBe(92);
  });

  it('flags the current-day view as last session when the market is closed', async () => {
    // newest candle is 2 days old (weekend / holiday)
    const client = fakeClient({ chart: vi.fn(async () => chartOf(NOW - 48 * HOUR)) });
    const res = await request(createApp({ client, now })).get('/api/history?symbol=IBM&window=DAY');
    expect(res.body.isLastSession).toBe(true);
    expect(res.body.points.length).toBeGreaterThan(1);
  });

  it('does not flag last session during a live session', async () => {
    const res = await request(createApp({ client: fakeClient(), now })).get('/api/history?symbol=IBM&window=DAY');
    expect(res.body.isLastSession).toBe(false);
  });

  it('returns 404 NO_DATA when there are no candles', async () => {
    const client = fakeClient({ chart: vi.fn(async () => ({ currency: 'USD', candles: [] })) });
    const res = await request(createApp({ client, now })).get('/api/history?symbol=IBM&window=WEEK');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NO_DATA');
  });

  it('maps an unknown-ticker upstream error to 404 INVALID_SYMBOL', async () => {
    const client = fakeClient({ chart: vi.fn(async () => { throw new Error('No data found, symbol may be delisted'); }) });
    const res = await request(createApp({ client, now })).get('/api/history?symbol=ZZZZ&window=WEEK');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('INVALID_SYMBOL');
  });

  it('returns 502 on generic upstream failure with no cache', async () => {
    const client = fakeClient({ chart: vi.fn(async () => { throw new Error('socket hang up'); }) });
    const res = await request(createApp({ client, now })).get('/api/history?symbol=IBM&window=WEEK');
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('UPSTREAM_UNAVAILABLE');
    expect(JSON.stringify(res.body)).not.toContain('socket');
  });

  it('serves a stale series when upstream fails after the TTL expires', async () => {
    const client = fakeClient();
    const app = createApp({ client, ttlSeconds: 60, now });
    await request(app).get('/api/history?symbol=IBM&window=DAY');
    clock += 120_000;
    client.chart.mockRejectedValueOnce(new Error('boom'));
    const res = await request(app).get('/api/history?symbol=IBM&window=DAY');
    expect(res.status).toBe(200);
    expect(res.body.stale).toBe(true);
  });

  it('caches by symbol and window', async () => {
    const client = fakeClient();
    const app = createApp({ client, now });
    await request(app).get('/api/history?symbol=IBM&window=WEEK');
    await request(app).get('/api/history?symbol=IBM&window=WEEK');
    await request(app).get('/api/history?symbol=IBM&window=QUARTER');
    expect(client.chart).toHaveBeenCalledTimes(2);
  });
});

describe('GET /api/health', () => {
  it('responds ok', async () => {
    const res = await request(createApp({ client: fakeClient(), now })).get('/api/health');
    expect(res.body).toEqual({ ok: true });
  });
});
