# AGENTS.md: conventions for Bob and other contributors

## What this is
React + TypeScript market dashboard comparing IBM with up to four competitors (see `src/config/companies.ts`)
across three windows: current day, last 7 days, last quarter. Data comes from Yahoo Finance via a small
Express proxy (`server/`), or from deterministic mock data (default).

## Commands (run all before pushing)
```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run dev:mock   # UI on mock data, no network
npm run dev        # UI + proxy, live Yahoo data (set VITE_DATA_SOURCE=live in .env.local)
npm run smoke      # manual live check; never run in CI
```
Node >= 22.12 is required (see `.nvmrc`). `yahoo-finance2` v4 requires it.

## Layering rules (do not break)
- `src/components/**` must NOT import from `src/services/**`. Only `src/hooks/**` talks to the provider.
- `src/domain/**` is pure TypeScript: no React, no fetch.
- `server/yahooClient.ts` is the ONLY file that imports `yahoo-finance2`.
- UI depends on the `MarketDataProvider` interface (`src/services/MarketDataProvider.ts`), never on a concrete provider.
- `ChartCard` / `ComparisonLineChart` are presentational: they take series as props and fetch nothing. Reuse them for new graphs.
- Companies are data in `src/config/companies.ts`. Max 5 (`MAX_COMPANIES`), validated by `defineCompanies`. Adding one also needs a fixture in `src/services/mockProvider.ts` (a test enforces this).

## Error-handling rules
- One failing ticker must never blank the dashboard: use per-symbol `Result<T>` / per-symbol queries.
- Never return raw upstream error text to the client; map to `MarketErrorCode` in `server/routes/market.ts`.
- Empty or short series (< 2 points) render a "No data" state, not an empty chart.

## Testing rules
- New logic in `src/domain` or `server/` needs unit tests.
- New UI behavior needs a component test using `renderWithProviders` and `MockProvider({ latencyMs: 0 })`.
- Tests must never call Yahoo. Use `MockProvider` or a fake `YahooClient`.

## Git workflow
- Branches: `feature/<slug>`, `fix/<slug>`, `bob/<issue-number>-<slug>`.
- Conventional commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
- Every PR uses the template and includes `Closes #N` when it resolves an issue.
- Keep existing dashboards working: do not remove or change the three window views unless the issue says so.
- Bob does not merge PRs. A human maintainer merges after CI is green.

## Where a "user-selected company graph" would go
`useDashboardState` (add `customSymbol`) -> new `SymbolPicker` + `CustomCompanyPanel` components that reuse
`usePriceSeries([symbol], window)` and `ChartCard`. No change to the provider or the proxy: the proxy already
validates arbitrary symbols and returns `INVALID_SYMBOL` for unknown ones.
