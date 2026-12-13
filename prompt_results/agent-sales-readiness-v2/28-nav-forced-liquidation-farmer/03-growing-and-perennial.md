# Stage 3 - Growing and perennial value

Question: check `growingCropValueCents` and `perennialStandValueCents`; are they realized on sale?

## Evidence chain

- `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` (`crop-valuation.ts:47-72`) prices biological yield × net price (reference minus harvest cost, floored at 0) × acres, scaled by remaining flower cuts. A failed stand is 0; a perennial valuation kind returns 0 here.
- `perennialStandValueCents` (`:75-103`) prices `min(establishment cost, annual net return × remaining life × 0.5)` per acre.
- These are NAV-only marks: `scoring.ts#cropAssetValues` (`:1491-1521`) feeds `growing`/`perennial` buckets, and `zone-observability.ts:175-200` reports the same marks per zone.
- Realization is indirect: harvest completion converts the stand into an inventory lot (`crop-completion-harvest.ts#harvestToInventory`), which is sold through the market paths. A perennial block harvest mints a fruit lot (`perennial-blocks.ts#harvestBlock`) and removal releases capital (`remove_perennial_block`).

## What works

The marks are engine-derived from stand state, never caller values, and they disappear when the stand is harvested or fails - so they are not permanent phantom assets. Harvesting transfers value into a saleable lot.

## What is broken or missing

- **A repeat-cut flower stand with no cuts remaining is valued at zero even though the current cut is growing.** `growingCropValueCents` returns `currentCutValue * remainingCuts`, and `remainingCuts = expectedCutsPerYear - cutsThisYear` (`crop-valuation.ts:66-71`); on the final cut this is 0. The comment says the mark is "the current cut scaled by cuts remaining", which should be at least the current cut.
- Perennial value is capped at establishment cost and discounted 50% of future returns (`:98-101`), while forced liquidation applies another 0.85 (`FORCED_LIQUIDATION_HAIRCUTS.perennial`); there is no evidence that removal proceeds match either number.
- The marks are not realized by any direct sale; if a stand is terminated instead of harvested, the value is written off with no cash.

## Agent impact

The NAV mark can understate a nearly-mature flower stand and cannot be converted at will; the agent must harvest to realize.

## Fix

Use `Math.max(1, remainingCuts)` for an in-progress final cut (or price the current cut separately from future cuts), and reconcile perennial removal proceeds against the NAV mark in the removal handler.
