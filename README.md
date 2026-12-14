# Finance App: IBM Market Dashboard

React + TypeScript dashboard comparing **IBM** with four competitors (Microsoft, Oracle, SAP, Salesforce) over three windows: **current day**, **last 7 days**, **last quarter**. Built for the IBM Bob GitHub SDLC lab.

## Quick start

Requires Node >= 22.12 (`nvm use` reads `.nvmrc`).

```bash
npm ci
npm run dev:mock    # UI on deterministic mock data. No network needed (default for the lab)
```

Live Yahoo Finance data:

```bash
cp .env.example .env.local     # then set VITE_DATA_SOURCE=live
npm run dev                    # starts the proxy (:8787) and Vite together
```

## Validate

```bash
npm run lint && npm run typecheck && npm test && npm run build
npm run smoke      # optional: live check of the proxy against Yahoo (not run in CI)
```

Success looks like:
- lint, typecheck and tests exit 0, and `dist/` is produced
- in mock mode: 5 quote cards, three working tabs, a ranking table sorted best to worst
- in live mode: real prices; an unknown ticker or stopped proxy shows an error card, never a blank page
- on weekends/holidays the current-day tab shows a **Last session** badge

## Layout

```
src/config      companies list, time-window specs
src/domain      pure metrics (rebase, ranking, cleaning)
src/services    MarketDataProvider interface + Mock / Http providers
src/hooks       React Query hooks + dashboard state
src/components  presentational UI (cards, charts, table, feedback)
src/pages       DashboardPage
server/         Express proxy: yahooClient (only Yahoo importer), normalize, cache, routes
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and [`AGENTS.md`](AGENTS.md).

## Notes

- Yahoo Finance has no official API; `yahoo-finance2` is unofficial and can break or rate-limit. Mock mode is the safety net.
- Data is for demonstration only, not investment advice.
