# Stage 3 — Wet-spring denitrification and leaching

Saturated conditions must actually remove nitrate from the pool.

**Design intent:** `lat.md/crops.md#Soil` documents mineralization/leaching; `lat.md/nutrient-herd-detail.md#Timing and retention` requires wet-spring retention to matter; `lat.md/weather.md#Daily weather` supplies saturation inputs.

**What works (source-verified):** `updateSoilWithFlux` computes denitrification from pre-drain WFPS and leaching from leachable nitrate (`soil.ts:544-610`) and returns `{ mineralizationKgHa, denitrificationKgHa, leachingKgHa }` in `nitrogenProcessFlux` (`:78-82,609`). `dailyDenitrificationLossKgHa` is also exposed by `get_nitrogen_balance` (`observability.ts:2425-2437`). N sufficiency gates growth (`agronomy.ts:1510`).

**What is broken (source-verified, High):** wet-spring retention is half-wired. `registry-work-orders.ts:1295-1297` now stores `nitrogenRetentionFactor: fallNitrogen.retentionFactor` in work-order effect data, but `crop-operations.ts:261-265` calls `fertilizerNutrientApplication(productId, rateLbPerAcre, areaFraction)` with three arguments and never reads the stored factor; `fertilizer.ts:36` therefore defaults it to 1. `wetSpringRetention` (`nutrient-timing.ts:32`) remains advisory (validity/metamorphic only). A careful spring application cannot retain N against wet loss (F-1).

**What is broken (source-verified, Medium):** observation publishes mineralization and denitrification but not `leachingKgHa` (`observe-views.ts:1907-1929`), even though the flux object contains it (`soil.ts:609`) (F-3).

**Verdict:** losses are real; retention and leaching visibility are incomplete.
