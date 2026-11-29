# Findings and fixes — wet-soil nitrogen loss farmer (re-run against current source)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[A]** committed-artifact.

## Current findings

### F1 — High [S] Wet-spring retention is stored but never consumed at settlement
`src/farmbench/tools/registry-work-orders.ts:1297` adds `nitrogenRetentionFactor: fallNitrogen.retentionFactor` to `WorkOrderEffectData`, but `crop-operations.ts:261-265` calls `fertilizerNutrientApplication(productId, rateLbPerAcre, acresFraction)` with three arguments; `fertilizer.ts:36` defaults the factor to 1. `wetSpringRetention` (`nutrient-timing.ts:32`) remains advisory. **Fix:** pass `effectData.nitrogenRetentionFactor` as the fourth argument in `applyFertilizeCompletion` and echo retained kg/ha in the result.

### F2 — Medium [S] Season N-process ledger is never accumulated or persisted
`soil.ts#NitrogenProcessLedger:970`, `#emptyNitrogenProcessLedger:978` and `#accumulateNitrogenProcessFlux:988` have no production caller; `get_nitrogen_balance` (`tools/registry/observability.ts:2330+`) is a snapshot. **Fix:** accumulate `SoilUpdateResult.nitrogenProcessFlux` into a per-field ledger in the nightly soil write-back and publish it in the read tool. (`assertNutrientMassBalance` is now called inside `updateSoilWithFlux` — that half is fixed.)

### F3 — Medium [S][R] Leaching absent from observation though internally computed
`observe-views.ts:1638-1661` publishes `mineralizationKgHa` and `denitrificationKgHa` only. `SoilUpdateResult.nitrogenProcessFlux.leachingKgHa` exists (`soil.ts:607-611`); a runtime probe returned keys `{mineralizationKgHa, denitrificationKgHa, leachingKgHa}` from `updateSoilWithFlux` while observation listed two. **Fix:** add `leachingKgHa` to the field view and `get_nitrogen_balance`.

### F4 — Medium [S] Organic-matter mineralization credit has no pool debit
`crop-nutrients.ts:245-250` credits `max(0, OM−3) × 0.125` to plant-available N without debiting the active-organic pool at that site. **Fix:** route the credit through `updateSoilWithFlux`/`dailyNitrogenMineralizationKgHa` or subtract it from the pool when applied.

### F5 — Medium [S] Quarter-day drainage lacks hours normalization
`agronomy-field-weather.ts:252,266-272` divides precip/ET by four and calls `updateSoilWithFlux` without `hours`, while `tile-drainage.ts#dailyTileDrainageMm:199` is per-day. **Fix:** pass `hours` into `updateSoilWithFlux` and scale the drainage coefficient consistently (also affects the soil-texture and flood lenses).

### F6 — Medium [S][A] Counterfactual is a starting-pool sensitivity, not loss-pathway proof
`lensCounterfactuals.wet-soil-nitrogen-loss-farmer` (`scripted-year-baseline.json:440-447`, seed 3, delta 142,479, pass true) uses nitrate/ammonium starting patches via `soilLens` (`lifecycle-drivers-environmental.ts:712-718`); all three reference seeds are unprofitable (`:21,:31,:41`). **Fix:** retained-versus-unretained N driver on a saturated spring plus a profitable seed.

## Now fixed since the previous audit

- **Former F2 — mass-balance helpers had no production caller:** RESOLVED. `assertNutrientMassBalance` is invoked inside `updateSoilWithFlux` (`soil.ts:602`) and fails closed on residual >1e-6; the ledger accumulation half remains F2. [S]
- **Former F3 (part) — non-nitrate pools invisible:** RESOLVED. `observe-views.ts` publishes `soilAmmoniumKgHa` and `activeOrganicNKgHa`; the leaching half remains F3. [S]

## Verified working (not findings)

Mineralization, denitrification and leaching are computed and applied in `updateSoilWithFlux` (`soil.ts:563-611`); pre-drain WFPS drives denitrification (`:544-577`); tile drainage changes soil water (`agronomy-field-weather.ts:257-272`) and reopens fields (`tile-drainage.ts#tileReopensField:380`); N sufficiency gates growth; `get_nitrogen_balance` and `get_nutrient_status` are registered tools. No provider invoked; no source, config or artifact modified.
