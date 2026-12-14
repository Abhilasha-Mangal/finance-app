import { describe, expect, it } from 'vitest';
import { COMPANIES, MAX_COMPANIES, SYMBOL_PATTERN, defineCompanies } from './companies';

describe('defineCompanies', () => {
  it('accepts a valid list and returns it unchanged', () => {
    const list = [{ symbol: 'IBM', name: 'IBM', isPrimary: true }, { symbol: 'BRK.B', name: 'Berkshire' }];
    expect(defineCompanies(list)).toBe(list);
  });

  it('rejects an empty list', () => {
    expect(() => defineCompanies([])).toThrow(/at least one/i);
  });

  it('rejects more than MAX_COMPANIES instead of silently truncating', () => {
    const list = Array.from({ length: MAX_COMPANIES + 1 }, (_, i) => ({ symbol: `S${i}`, name: `Co ${i}` }));
    expect(() => defineCompanies(list)).toThrow(/at most 5/i);
  });

  it('rejects duplicate and malformed symbols', () => {
    expect(() => defineCompanies([{ symbol: 'IBM', name: 'a' }, { symbol: 'IBM', name: 'b' }])).toThrow(/duplicate/i);
    expect(() => defineCompanies([{ symbol: 'ibm', name: 'a' }])).toThrow(/invalid ticker/i);
    expect(() => defineCompanies([{ symbol: 'A$', name: 'a' }])).toThrow(/invalid ticker/i);
  });
});

describe('COMPANIES', () => {
  it('is IBM plus competitors, all valid, with IBM as primary', () => {
    expect(COMPANIES.length).toBeLessThanOrEqual(MAX_COMPANIES);
    expect(COMPANIES.every((c) => SYMBOL_PATTERN.test(c.symbol))).toBe(true);
    expect(COMPANIES.find((c) => c.isPrimary)?.symbol).toBe('IBM');
  });
});
