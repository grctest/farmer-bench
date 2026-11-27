# Findings and fixes — wet-soil nitrogen loss farmer

Severity-ranked, source-verified findings.

## H-1 (High) — Wet-spring retention never reaches a fertilizer application
**Evidence:** `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention:32-50` is called only from `nutrient-recommendations.ts#fallNitrogenAssessment:344-377` (advisory). The fertilize path calls `fertilizerNutrientApplication(productId, rate, areaFraction)` with three args (`src/farmbench/engine/crop-operations.ts:259-263`), so `nitrogenRetentionFactor` stays 1 (`fertilizer.ts:32-37`).
**Fix:** pass a state-derived retention factor (from `wetSpringRetentionFromHistory`, `nutrient-timing.ts:88`) as the 4th argument in `applyFertilizeCompletion`, and expose the retained amount in the work-order result.

## H-2 (High) — Mass-balance checker has no production caller
**Evidence:** `soil.ts#assertNutrientMassBalance:1003-1017`, `#accumulateNitrogenProcessFlux:987-997` and `#nutrientMassBalance:902-966` are defined but never invoked in `src/` (grep confirms definitions and public re-exports only).
**Fix:** call `assertNutrientMassBalance(before, after, nutrientFlux)` inside `updateSoilWithFlux`; persist a `NitrogenProcessLedger` per field; add `get_nitrogen_budget` returning applied, uptake, denit, leach and measured pools.

## M-1 (Medium-High) — Observation omits leaching and the non-nitrate pools
**Evidence:** `src/farmbench/engine/observe-views.ts:1863-1886` publishes only mineralization and denitrification, while `SoilUpdateResult.nitrogenProcessFlux` includes `leachingKgHa` (`soil.ts:78-82, 606-610`); the field view shows only `soilNitrateKgHa` (`:1659-1661`), not ammonium or active-organic N.
**Fix:** add `leachingKgHa`, `soilAmmoniumKgHa` and `activeOrganicNKgHa` to the field observation and `get_field_status` row.

## M-2 (Medium) — Two unconnected mineralization paths
**Evidence:** `soil.ts#dailyNitrogenMineralizationKgHa` mutates pools at `:563-601`; `crop-nutrients.ts:245-250` separately credits `max(0, OM-3)*0.125` to demand without a pool debit.
**Fix:** route the crop tick's OM credit through the same pool flux or document the split explicitly and subtract it from demand only when the pool credit already occurred.

## L-1 (Low) — No lens-specific profitability evidence
**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 unprofitable; no wet-spring retention counterfactual driver.
**Fix:** publish a fixed-seed season comparing retained-N strategies.

## Verified as working
Mineralization/denitrification/leaching are computed and applied in `updateSoilWithFlux` (`soil.ts:563-611`); pre-drain WFPS drives denitrification (`:544-577`); tile drainage changes soil water through `tileDrainageForSoilWater` (`agronomy-field-weather.ts:257-272`) and waterlogging relief (`agronomy.ts:1244-1255`); N sufficiency gates growth (`agronomy.ts:1508-1510`).
