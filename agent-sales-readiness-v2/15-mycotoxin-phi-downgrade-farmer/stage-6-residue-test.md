# Stage 6 — Residue test

`residueTestOutcome` is wired into the livestock sale surface and a failure genuinely rejects the sale, posts a cash fine and reduces buyer standing. The remaining gap is reachability: there is no pre-sale test tool, so the agent learns the outcome only by committing to `sell_product`.

## What works

- `residueTestOutcome` (`src/farmbench/engine/food-safety.ts:101-135`) draws a seed-stable test keyed by product/lot/day/phase; withdrawal raises residue risk to 0.65, an untraceable lot adds 0.2 foreign-matter risk (`BASELINE_*` constants at `:90-93`). [[lat.md/compliance-trade#Food safety]]
- It is called from `src/farmbench/tools/livestock/registry-livestock-sales.ts:362` with `withdrawalActive` from `matchingWithdrawalActive` and `traceable` from `traceabilityComplete` (`:372`).
- A failed test records a `residue_test` violation (`:378`), posts a `RESIDUE_TEST_FINE_CENTS` debit to `fines`/credit to `cash` (`:380-402`), reduces `counterpartyStanding['livestock_buyer']` by 10 (`:404-420`) and returns `RESIDUE_REJECTED` (`:424-435`), so cash and standing both move.

## What is broken or missing for an AI agent

- **F-05 — no pre-sale test.** The `sample_lot` tool (`src/farmbench/tools/registry/markets-specialty.ts:559-620`) draws specialty **identity** evidence (SKU, isolation, cleanout, refuge) and never calls `residueTestOutcome`; there is no `test_residue` read tool. An agent must commit inventory to a sale to learn the result.
- Only `lots[0]` is sampled (`registry-livestock-sales.ts:360`), so a multi-lot sale tests one lot and the rest ride on its outcome.
- The fine is a flat catalog amount; an agent cannot pre-compute the expected penalty from observable state.

## How to fix

- Add a `get_residue_status` read tool that calls `residueTestOutcome` with the same seed/clock/lot inputs but does not mutate state, exposing `tested`, `passed`, `riskPct` and `fineCents` before the sale.
- Sample every lot in the requested quantity (or publish the single-lot sampling rule) and echo the sampled lot id in the rejection data.

## Evidence

Source-verified: `food-safety.ts:90-135`; `registry-livestock-sales.ts:360-435`; `markets-specialty.ts:559-620`. Runtime probe unavailable (EIO), see folder README.
