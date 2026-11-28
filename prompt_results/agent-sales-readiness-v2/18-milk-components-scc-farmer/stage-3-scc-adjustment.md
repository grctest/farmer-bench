# Stage 3 — SCC adjustment

Design intent: an SCC tier must change cash, not just display a number.

Current source: `sccPriceAdjustmentCentsPerCwt` is defined at `engine/calibrated-livestock.ts:204` and called by `milkSettlementMultiplier` at `dairy-operations.ts:640-643`. The multiplier is `clampRange(1 + adjustmentCentsPerCwt / base, 0, 1.25)` (`:644-650`), folded into `netMultiplier` at `:654`. Sale revenue is `milkSettlementValueCents(baseRevenueCents, netMultiplier)` (`registry-livestock-sales.ts:986-990`). A positive antibiotic screen yields `rejected: true` and no receivable (`:954-963`).

Verdict: **works.** The suspected "calibrated number that never reaches the multiplier" seam is false. [source-verified]
