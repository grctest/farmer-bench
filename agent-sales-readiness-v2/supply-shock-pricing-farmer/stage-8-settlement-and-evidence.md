# Stage 8 — Settlement and evidence

A fixed-seed 365-day year must show shock re-quotes landing in cash/NAV and a counterfactual proving shock-aware timing matters.

## What works

- Sale settlement is real and anti-mint: `sell_spot` → `sellSpotLot` cash/receivables + `crop_sales` ledger (`markets.ts:567-681`) → `recordSaleReputation` standing (`reputation.ts:154-161`) → NAV (`observe.ts:1273`, `scoring.ts#scoreFarmRun`). `[[lat.md/finance#Ledger]]`, `[[lat.md/scoring#NAV and outcomes]]`
- Published profitability flags are bidirectionally verified: seeds 2/3 profitable, seed 1 −470,673c unprofitable (`docs/reference/scripted-year-baseline.json:14-44`), and sale mechanic scenarios post real cash flow (`:47-74`).

## What is broken or missing for an AI agent

- No `supply_shock_response` driver, scenario or counterfactual exists; no artifact shows a shocked input price affecting cash/receivable/NAV, and seed 1 is unprofitable with one harvested lot.
- Because shocks never roll in standard (Stage 2) and no output shock exists (Stage 4), all three policies in any standard counterfactual end at the same sale price and NAV — the persona's edge is structurally absent.
- Shock records/re-quotes are not observable in the default view (Stage 1), so a regression that removes them would pass silently.

## How to fix

- Enable shocks in the scored ruleset (with comparability review), add catalog-backed output commodity shocks if sale-price effects are intended, then publish a shocked-vs-control counterfactual/driver with NAV band and a calibrated profitability floor.

## Evidence

- `markets.ts:567-681`; `reputation.ts:154-161`; `observe.ts:1273`; `docs/reference/scripted-year-baseline.json:14-74`; `systems.ts:69-112`; `shocks.json:5-99`.
- `[[lat.md/validity-evidence#Baselines]]`; probe unrun (EIO on bun reading `cli/commands/verify-bundle.ts` / `catalog/loader.ts`).
