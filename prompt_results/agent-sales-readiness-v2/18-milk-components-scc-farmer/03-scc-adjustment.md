# Stage 3 - SCC adjustment: does an SCC tier change cash?

## What the loop needs

`src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` must have a live caller and the tier must move the milk check, not just print a status.

## Source trace

`sccPriceAdjustmentCentsPerCwt` (callers via grep):

- `src/farmbench/engine/dairy-operations.ts:1259` inside `milkSettlementMultiplier`.
- `milkSettlementMultiplier` is called from `milkComponentPricing` (`dairy-operations.ts:1450`), `milkOutletBlock` (`:924`) and `milkSccDiscountFactor` (`:1181`).
- `milkComponentPricing` -> persisted lot multiplier (`registry-livestock.ts:2025`) -> sale (`registry-livestock-sales.ts:1262-1265`).

Tiers in `sccPriceAdjustmentCentsPerCwt` (lines 282-316): premium below `sccPremiumMaxSomaticCellsPerMl`, penalty inside the published penalty band, `rejected` at or above `sccRejectCellsPerMl` or a positive antibiotic screen. The multiplier is clamped and `netMultiplier` is 0 when rejected.

Downstream gates: `milkAndBlock` blocks at SCC > 400 at both collect (`registry-livestock.ts:1683-1696`) and sale (`registry-livestock-sales.ts:1020-1033`); `milkOutletBlock` refuses on rejection.

## What works

The SCC adjustment is live end to end: tier -> multiplier -> persisted lot -> cash, and a high SCC can block the sale and dump the milk at collection. Mastitis treatment and missed milkings move SCC (`mastitisSccUplift`, `advanceDairyCows`), so herd management changes the check.

## What is broken or missing

- The agent cannot see which SCC tier a lot is in or its cents-per-cwt adjustment before sale (F-18-02).
- SCC between 400 and the reject threshold is unreachable in a stored lot because collection blocks above 400; the reject tier is therefore only reachable from a lot collected at <=400 whose SCC later... cannot change (lot truth frozen). So the reject tier is effectively reachable only through the antibiotic screen or a lot created by other means. This is defensible (the 400 gate is stricter) but means the 750k reject tier is dead for farm-collected milk.

## Fix

Publish the tier and adjustment per lot; either align the 400 gate with the reject tier or document that 400 is the operative limit.
