# Stage 8 — Settlement and evidence

A live cull sale settles real cash, reduces herd value, moves buyer standing and changes NAV. A published mechanic scenario exercises a cull, but through `cull_livestock` rather than the live `sellLivestock` path, and the baseline prose has drifted from the committed JSON.

## What works

- `sellLivestock` posts a balanced `cash`/`livestock_sales` ledger pair (`src/farmbench/tools/livestock/registry-livestock.ts:1480-1513`), recomputes `finance.cashCents` from the ledger, removes `head` and `valueCents` from the herd, and appends a `sale` movement (`:1515-1524`).
- `recordSaleReputation` writes `livestock_buyer` standing (`:1525-1535`), visible in `sales.buyerStanding` (`observe-views.ts:689-698`).
- `docs/reference/scripted-year-baseline.json` publishes `mechanicScenarios` including `livestock_cull_auction` (seed 1, `profitCents:-684`, `ledgerBalanced:true`, `toolCodes:[{tool:'cull_livestock',code:'OK'}]`), driven by `src/farmbench/runner/scripted.ts:1127-1138`.
- Four-phase/1460-tick clock and dual-basis scoring remain intact ([[lat.md/simulation#Phase clock]], [[lat.md/scoring#NAV and outcomes]]).

## What is broken or missing for an AI agent

- **Wrong path in the published cull scenario.** `scripted.ts:1131` calls `cull_livestock`, the processing/consume path (`animal-care.ts:820-828`), not `sellLivestock`. There is no committed evidence that the live-cull engine quote reaches cash over a 365-day season.
- **No disposal counterfactual.** No mechanic scenario exercises a mortality event, a late disposal fine or `DEADSTOCK_NOT_SALEABLE`, so the cost/compliance half of the persona has no published evidence.
- **Doc drift.** `README.md:3` and `lat.md/validity-evidence.md:11` quote seed profits that do not match the JSON (−470,673 / +883,993 / +1,511,275¢).

## How to fix

- Add a `live_cull_sale` mechanic scenario calling `manage_livestock action:'sell'` and assert cash equals the `cullPriceCurve` quote; publish a `disposal_compliance` counterfactual asserting a 15,000¢ late fine and zero cash for a dead id.
- Reconcile the baseline prose with the committed JSON and keep `scripts/check-reference-year.ts` the authority for NAV/profitability flags.

## Evidence

Artifact: `docs/reference/scripted-year-baseline.json` attempts + `mechanicScenarios`; `src/farmbench/runner/scripted.ts:1127-1138`; source `registry-livestock.ts:1480-1535`; `README.md:3`; `lat.md/validity-evidence.md:11`. Runtime probe unavailable (F-09).
