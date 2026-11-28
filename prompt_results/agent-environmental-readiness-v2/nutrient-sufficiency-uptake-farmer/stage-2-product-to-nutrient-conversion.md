# Stage 2 — Product-to-nutrient conversion

Fertilizer products must convert into real nutrient units added to the soil.

**Design intent:** `lat.md/crops.md#Nutrients and fertilizer` states rate conversion is validated before pools are touched.

**What works (source-verified):** `fertilizerNutrientApplication` (`fertilizer.ts:32-67`) validates product ids and converts rates to N/P/K; the work order stores the product/rate (`registry-work-orders.ts:1281-1299`), and `crop-operations.ts:261-276` applies the result through `applyNutrients` (`soil.ts:636`), with split/incorporation efficacy folded in. Conversion is a real pool mutation.

**What is broken (source-verified, Medium-High):** the work-order effect data now stores `nitrogenRetentionFactor` (`registry-work-orders.ts:1295-1297`) but `crop-operations.ts:261-265` calls the three-argument form, so `fertilizer.ts:36` defaults retention to 1. Converted N cannot be adjusted for wet-spring loss (F-1, shared with the wet-soil N-loss lens).

**Verdict:** conversion is live and validated; retention is not applied.
