# Stage 2 - Component pricing: do butterfat and protein change the payable amount?

## What the loop needs

Higher butterfat and protein should raise the milk check through a live multiplier, and the multiplier should be the one persisted on the lot.

## Source trace

- `src/farmbench/engine/calibrated-livestock.ts#proteinPriceAdjustmentCentsPerCwt` and `#butterfatPriceAdjustmentCentsPerCwt` price components against their reference percentages.
- `src/farmbench/engine/dairy-operations.ts#milkSettlementMultiplier` (lines 1232-1277):
  `adjustmentCents = proteinAdj + butterfatAdj`; `componentMultiplier = clamp(1 + adjustment / CLASS_III_BASE, 0.7, 1.25)`; `netMultiplier = componentMultiplier * sccDiscount`.
- `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` (1430-1472) wraps it, applying the persisted worker skill factor (bounded 0.5-1.25).
- At collection, `milkComponentPricing` is called and the result is persisted on the lot (`registry-livestock.ts:1750-1755`, `2021-2026`).
- At sale, `src/farmbench/tools/livestock/registry-livestock-sales.ts:1177-1191` reads the settled multiplier from the lots (`settledMilkPricingFromLots` -> `blendMilkSettlementMultiplier`, `dairy-operations.ts:1360-1385`) and `1261-1265` applies `milkSettlementValueCents(baseRevenueCents, netMultiplier)`.
- `src/farmbench/engine/dairy-operations.ts#aggregateMilkLotQuality` quantity-weights fat/protein and takes the worst SCC across lots.

## What works

The chain is complete: components -> multiplier -> persisted lot -> blended settlement -> cash. A clean small lot cannot reprice a large discounted one, and a later herd change cannot reprice a collected lot.

## What is broken or missing

Nothing in the pricing chain. The readout gap (Stage 1) is the only issue: the multiplier is not visible before sale.

## Fix

Publish `componentMultiplier`, `sccDiscount` and `netMultiplier` on the saleable milk lot.
