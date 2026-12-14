import { describe, expect, it, vi } from 'vitest';
import { COMPANIES } from '../config/companies';
import { MarketError } from '../types/market';
import { HttpProvider } from './httpProvider';
import { MockProvider } from './mockProvider';
import { createProvider, resolveDataSource } from './providerFactory';

const fixedNow = () => Date.UTC(2026, 0, 14, 16, 0, 0);

describe('MockProvider', () => {
  const mock = new MockProvider({ latencyMs: 0, now: fixedNow });

  it('returns quotes for known symbols and a typed failure for unknown ones', async () => {
    const res = await mock.getQuotes(['IBM', 'ZZZZ']);
    expect(res[0]).toMatchObject({ ok: true, symbol: 'IBM' });
    expect(res[1]).toMatchObject({ ok: false, symbol: 'ZZZZ', error: { code: 'INVALID_SYMBOL' } });
  });

  it('is deterministic', async () => {
    const a = await mock.getHistory('IBM', 'WEEK');
    const b = await mock.getHistory('IBM', 'WEEK');
    expect(a.points).toEqual(b.points);
  });

  it('produces enough points for each window', async () => {
    for (const w of ['DAY', 'WEEK', 'QUARTER'] as const) {
      const s = await mock.getHistory('MSFT', w);
      expect(s.points.length).toBeGreaterThan(10);
      expect(s.window).toBe(w);
    }
  });

  it('has fixtures for every tracked company (add one to FIXTURES in mockProvider.ts when adding to COMPANIES)', async () => {
    const symbols = COMPANIES.map((c) => c.symbol);
    const quotes = await mock.getQuotes(symbols);
    expect(quotes.filter((q) => !q.ok).map((q) => q.symbol)).toEqual([]);
    for (const symbol of symbols) {
      for (const w of ['DAY', 'WEEK', 'QUARTER'] as const) {
        expect((await mock.getHistory(symbol, w)).points.length).toBeGreaterThan(1);
      }
    }
  });

  it('rejects unknown symbols and prototype keys in history', async () => {
    await expect(mock.getHistory('ZZZZ', 'DAY')).rejects.toMatchObject({ code: 'INVALID_SYMBOL' });
    await expect(mock.getHistory('TOSTRING', 'DAY')).rejects.toBeInstanceOf(MarketError);
  });
});

describe('HttpProvider', () => {
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  it('builds the quotes URL and returns the body', async () => {
    const fetchFn = vi.fn(async () => json(200, [{ ok: true, symbol: 'IBM' }]));
    const p = new HttpProvider('/api', fetchFn as never);
    const res = await p.getQuotes(['IBM', 'MSFT']);
    expect(fetchFn).toHaveBeenCalledWith('/api/quotes?symbols=IBM%2CMSFT');
    expect(res).toHaveLength(1);
  });

  it('maps server error codes to MarketError', async () => {
    const p = new HttpProvider('/api', (async () => json(404, { error: { code: 'INVALID_SYMBOL', message: 'Symbol not found.' } })) as never);
    await expect(p.getHistory('ZZZZ', 'WEEK')).rejects.toMatchObject({ code: 'INVALID_SYMBOL', message: 'Symbol not found.', symbol: 'ZZZZ' });
  });

  it('falls back to status-based codes when the body is not JSON', async () => {
    const p = new HttpProvider('/api', (async () => new Response('<html>', { status: 429 })) as never);
    await expect(p.getHistory('IBM', 'DAY')).rejects.toMatchObject({ code: 'RATE_LIMITED' });
    const p2 = new HttpProvider('/api', (async () => new Response('x', { status: 500 })) as never);
    await expect(p2.getHistory('IBM', 'DAY')).rejects.toMatchObject({ code: 'UPSTREAM_UNAVAILABLE' });
  });

  it('maps network failures to NETWORK', async () => {
    const p = new HttpProvider('/api', (async () => { throw new TypeError('Failed to fetch'); }) as never);
    await expect(p.getHistory('IBM', 'DAY')).rejects.toMatchObject({ code: 'NETWORK' });
  });
});

describe('providerFactory', () => {
  it('defaults to mock and only uses live when explicitly requested', () => {
    expect(resolveDataSource(undefined)).toBe('mock');
    expect(resolveDataSource('anything')).toBe('mock');
    expect(resolveDataSource('live')).toBe('live');
    expect(createProvider('mock')).toBeInstanceOf(MockProvider);
    expect(createProvider('live')).toBeInstanceOf(HttpProvider);
  });
});
