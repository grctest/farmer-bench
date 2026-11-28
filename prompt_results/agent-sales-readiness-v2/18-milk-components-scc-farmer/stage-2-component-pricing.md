# Stage 2 — Component pricing

Design intent: butterfat and protein units must change the payable amount.

Current source: `milkComponentPricing` (`engine/dairy-operations.ts:727-769`) derives `componentMultiplier` from `proteinPriceAdjustmentCentsPerCwt` + `butterfatPriceAdjustmentCentsPerCwt` over `MILK_CLASS_III_BASE_CENTS_PER_CWT` (`:632-639`), delegating to `milkSettlementMultiplier` (`:747`). Live callers: `registry-livestock-sales.ts:947-953` (sale), `registry-livestock.ts:1343` (collection), `dairy-operations.ts:705` (dumped-load loss). Payable cash is `milkSettlementValueCents(baseRevenueCents, milkPricing.netMultiplier)` (`registry-livestock-sales.ts:986-990`; helper `dairy-operations.ts:674-682`).

Verdict: **works.** Butterfat/protein units change real cash. [source-verified]
