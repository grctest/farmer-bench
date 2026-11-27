# Stage 5 — Nightly advance

`advanceMarketRhythmNight` must have a live caller on every simulated day of the 365-day loop.

## What works

- `[src/farmbench/engine/finance-system.ts#createFinanceSystem]` imports `advanceMarketRhythmNight` (`finance-system.ts:54`) and calls it at `:141` inside the night-only composer (guard at `:95-98`). `[[lat.md/finance#Night settlement]]`
- The finance system is always present in `standardSystemNames`/`createStandardSystems` (`systems.ts:149,202-210`) and runs last in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-40`), so a dispatcher session applies due reports on each of the 365 nights.
- The application mutates real state: prices, `appliedReports` markers and `MARKET_REPORT` notices (`market-rhythm.ts:103-133`).

## What is broken or missing for an AI agent

- The step is written only to `state.market.pricesCents` (`market-rhythm.ts:112`), not `basePricesCents`. On the next evening, `stepMarketPrices` recomputes the close from `basePricesCents` (`markets.ts:400-437`), so the announcement effect is erased before the next evening's sale opportunity; there is no signalled capture window.
- Engine-only runs (no `createSession`) have no seam, so the live Night call no-ops (`market-rhythm.ts:88`; Stage 2).

## How to fix

- Carry the step into the mean-reverting baseline (or a decaying basis added back on each close) so it persists for a documented number of evenings; emit a capture-window end tick in the alert; unify seam initialization across run paths.

## Evidence

- `finance-system.ts:54,95-98,141`; `systems.ts:136-153,202-210`; `tick.ts:26-40`; `market-rhythm.ts:88,103-133`; `markets.ts:400-437`.
- Probe unrun (EIO); nightly caller verified by caller chain plus `createSession` inspection.
