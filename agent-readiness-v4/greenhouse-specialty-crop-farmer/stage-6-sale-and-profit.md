# Stage 6 — Sale and profit (v4)

## Intended behavior

`prompts/07-greenhouse-specialty-crop-farmer.md` §3.6 require direct/CSA/food-hub and specialty premium sale from a graded lot, with fixed-seed payback of structure + line capital and energy.

## Current state

**Works.** `sell_direct` uses `settledLotPriceCents` and honours grade `A` (`src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS`, premium paid — G6 fixed). Premium channels and specialty contracts are registered (`src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/engine/specialty-contracts.ts`).

**G5 FIXED for capital pricing, PARTIAL for profit.** `src/farmbench/engine/protected-cultivation.ts#protectedStructureCostCents:107` prices by covered footprint and full cost enters NAV (`:209`) with forced-liquidation haircuts in `src/farmbench/engine/scoring.ts:544`. `docs/reference/scripted-year-baseline.json` seeds 1/2/3 report −478,835 / +945,707 / +1,469,650 cents (2/3 profitable, seed 1 unprofitable); `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 only defines the published-flag threshold and `:40-55` fails closed when a published flag disagrees with recomputed profit; `lat.md/validity-evidence.md` and `README.md:3` record seed 1 unprofitable and seeds 2–3 profitable. A protected-pure payback was not re-probed.

**Broken/missing.** G18: a single processed lot can exceed a direct channel's daily capacity; G13 residual energy-line/cash-guard hygiene.

## Fix

Have `CAPACITY_EXCEEDED` name `sell_spot`/`settle_elevator` and surface remaining capacity; if a protected-pure payback claim is required, publish a dedicated driver band through the sanctioned reference scripts.

## Verdict

Sale settles real cash, structure capital is affordable, and benchmark profitability is honestly published (2/3 profitable, seed 1 unprofitable); single-lot channel capacity is the residual flow issue.
