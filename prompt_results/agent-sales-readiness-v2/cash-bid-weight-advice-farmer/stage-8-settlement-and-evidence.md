# Stage 8 — Settlement and evidence

A fixed-seed 365-day year must show signal-driven decisions landing in cash, receivables, NAV or standing, with a counterfactual proving the signal edge.

## What works

- Real settlement mechanics: `sell_spot` → `sellSpotLot` cash/receivables + `crop_sales` ledger (`markets.ts:567-681`) → `recordSaleReputation` (`reputation.ts:154-161`) → NAV (`observe.ts:1273`; `scoring.ts#scoreFarmRun`). `[[lat.md/finance#Ledger]]`, `[[lat.md/scoring#NAV and outcomes]]`
- The limit-order Night executor posts real cash on a fill (unit test `tests/unit/engine/p0-markets-core-integrity.test.ts:285-335`), and the committed baseline verifies sale mechanic cash flows and bidirectionally checked profitability flags (`docs/reference/scripted-year-baseline.json:47-74,14-44`).

## What is broken or missing for an AI agent

- No signal-driven driver/counterfactual exists: the scripted driver sells unconditionally (`runner/scripted.ts:685-733`) and never calls `manage_markets`, so no artifact shows bid/advice timing beating a naive seller.
- `docs/reference/scripted-year-baseline.json:75-93` still records `limit_order_fill` as `NOT_SIMULATED`/0 cash, and seed 1 is unprofitable (−470,673c) with one harvested lot (`:14-24`).
- Because neither signal has a sale consumer (Stages 2–4), even a perfect interpretation produces the same cash/NAV/standing as ignoring them.

## How to fix

- Add a `cash_bid_weight_advice` driver that reads both signals each morning and sells on a declared rule, publish its NAV band and a seeded counterfactual vs naive harvest sale; update the limit-order artifact once a saleable lot is bound.

## Evidence

- `markets.ts:567-681`; `reputation.ts:154-161`; `observe.ts:1273`; `runner/scripted.ts:685-733,1029-1037`; `docs/reference/scripted-year-baseline.json:14-24,47-93`; `tests/unit/engine/p0-markets-core-integrity.test.ts:285-335`.
- Probe unrun (EIO on bun reading `cli/commands/verify-bundle.ts` / `catalog/loader.ts`); no runtime signal observation claimed.
