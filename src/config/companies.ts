export interface Company {
  symbol: string;
  name: string;
  isPrimary?: boolean;
}

/** Hard cap: IBM plus up to four competitors. */
export const MAX_COMPANIES = 5;

/** Ticker syntax shared by the UI, the mock provider and the proxy. */
export const SYMBOL_PATTERN = /^[A-Z][A-Z0-9.-]{0,9}$/;

/** Fails loudly at startup (instead of silently dropping or mis-rendering) if the list is invalid. */
export function defineCompanies(list: readonly Company[]): readonly Company[] {
  if (list.length === 0) throw new Error('At least one company is required.');
  if (list.length > MAX_COMPANIES) {
    throw new Error(`At most ${MAX_COMPANIES} companies are supported (got ${list.length}).`);
  }
  const seen = new Set<string>();
  for (const c of list) {
    if (!SYMBOL_PATTERN.test(c.symbol)) throw new Error(`Invalid ticker symbol "${c.symbol}".`);
    if (seen.has(c.symbol)) throw new Error(`Duplicate company symbol "${c.symbol}".`);
    seen.add(c.symbol);
  }
  return list;
}

/**
 * The tracked companies. To add or swap one, edit this list only:
 * the quote cards, charts, ranking table, mock data and proxy all follow it.
 * The first entry flagged isPrimary is highlighted in the UI.
 */
export const COMPANIES: readonly Company[] = defineCompanies([
  { symbol: 'IBM', name: 'IBM', isPrimary: true },
  { symbol: 'MSFT', name: 'Microsoft' },
  { symbol: 'ORCL', name: 'Oracle' },
  { symbol: 'SAP', name: 'SAP' },
  { symbol: 'CRM', name: 'Salesforce' },
]);
