# Architecture

```mermaid
flowchart LR
  UI[React components] --> Hooks[Query hooks]
  Hooks --> Port[MarketDataProvider interface]
  Port --> Http[HttpProvider]
  Port --> Mock[MockProvider]
  Http -->|/api/*| Proxy[Express proxy + TTL cache]
  Proxy --> YF[yahoo-finance2]
```

## Why a proxy
Yahoo Finance has no CORS support and no official API, so the browser cannot call it. `server/` wraps
`yahoo-finance2`, normalizes responses to the shared types in `src/types/market.ts`, caches, and classifies errors.
The UI depends only on the `MarketDataProvider` interface, so live, mock, or a future provider are interchangeable.

## Data flow
1. `useQuotes` / `usePriceSeries` call the provider (one query per symbol, so failures are isolated).
2. `domain/metrics.ts` rebases each series to % change from its first point, so companies with different share prices are comparable on one axis, and ranks them.
3. `ChartCard` (loading / error / empty handling) wraps `ComparisonLineChart` (Recharts, presentational).

## Time windows
| Window | Lookback | Interval | Cache TTL |
|---|---|---|---|
| Current day | latest session | 5m | 1x base |
| Last 7 days | 7 days | 30m | 5x |
| Last quarter | 92 days | 1d | 60x |

The current-day request fetches 5 days and keeps only the newest exchange-local trading day (using the chart's
`gmtoffset`). If the newest candle is older than 18 hours the series is flagged `isLastSession` and the UI shows a badge.

## State
- Server state: TanStack Query (cache, retry, per-query status). Permanent errors (`INVALID_SYMBOL`, `NO_DATA`) are not retried.
- UI state: selected window only, in `useDashboardState` (React context). No Redux/Zustand.

## Errors
| Code | Meaning | HTTP |
|---|---|---|
| `INVALID_SYMBOL` | Unknown or malformed ticker | 400/404 |
| `RATE_LIMITED` | Upstream throttled | 429 |
| `UPSTREAM_UNAVAILABLE` | Upstream failure | 502 |
| `NO_DATA` | No candles in range | 404 |
| `NETWORK` | Client could not reach the proxy | n/a |

When upstream fails and an expired cache entry exists, the proxy serves it with `stale: true` and the UI shows a badge.
Raw upstream error text is logged server-side only.

## Enforced boundaries (ESLint `no-restricted-imports`)
- `components/`, `pages/`, `domain/` cannot import `services/` or `server/`.
- Only `server/yahooClient.ts` can import `yahoo-finance2`.

## Extending
- Add a company: one line in `src/config/companies.ts` (max 5, validated at startup by `defineCompanies`), plus one fixture entry in `src/services/mockProvider.ts` so mock mode works (a test fails if you forget). Live mode and the proxy need no change.
- New data source: implement `MarketDataProvider`, register it in `providerFactory.ts`.
- New graph: reuse `usePriceSeries` + `ChartCard`. See the user-selected-company example in `AGENTS.md`.
