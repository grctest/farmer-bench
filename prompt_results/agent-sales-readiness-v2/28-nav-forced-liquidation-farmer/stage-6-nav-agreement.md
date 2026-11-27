# Stage 6 — NAV agreement

`computeNav` and `forcedLiquidationNav` are consistent: both call `navCore`, differing only in the haircut table, and the two tables share the same keys. The remaining disagreement is between book values and realized sale cash, not between the two NAV bases.

## What works

- `computeNav` (`src/farmbench/engine/scoring.ts:542-546`) calls `navCore(state, RAW_HAIRCUTS)`; `forcedLiquidationNav` (`:699-705`) and `forcedLiquidationBreakdown` (`:757-762`) call `navCore(state, FORCED_LIQUIDATION_HAIRCUTS)`. `navCore` (`:533-538`) is `assembleNav(collectRawSums(state, pricers), haircuts)`.
- Both `NavHaircutBucket` tables have identical key sets (`:562-610`), including ecosystem credits, automation, sensors, water rights and the par buckets.
- `reconcileNavBreakdown`/`assertNavBreakdownReconciles` (`:806+`) and `computeDetailedNav` verify that parts sum to the headline total. [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]

## What is broken or missing for an AI agent

- No live caller compares `lot.valueCents`/`collectRawSums` inventory book value (`scoring.ts:371-451`) with the cash from `settledLotPriceCents` → `sellSpotLot` (`market-sale-paths.ts:109-191`; `engine/markets.ts:567-750`). A lot can move from book to cash with an unobserved delta. (F-03)
- `growingCropValueCents` is already haircut 0.85 (`crop-valuation.ts:56-61`) before the forced table applies 0.85 again (`scoring.ts:569`), so the two bases are internally consistent but the forced table over-discounts relative to its published meaning. (F-04)
- `stewardshipSignals` are explicitly non-scoring (`scoring.ts:646-647,752`), so verification quality cannot bring book and realized values into agreement.

## How to fix

1. Add `navRealizationReport(state, saleReceipt)` and assert a bounded delta between book bucket release and cash posted.
2. Make `FORCED_LIQUIDATION_HAIRCUTS` the single growing-crop discount authority.
3. Keep the single-fold invariant and add a regression test that the two haircut tables' key sets stay identical.

## Evidence

`scoring.ts:371-451,453-531,533-546,562-610,646-647,699-705,718-762,806+`; `crop-valuation.ts:56-61`; `market-sale-paths.ts:109-191`; `engine/markets.ts:567-750`. Probe unavailable (EIO).
