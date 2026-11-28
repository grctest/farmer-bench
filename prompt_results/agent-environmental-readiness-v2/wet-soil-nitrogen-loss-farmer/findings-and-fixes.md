# Findings and fixes — wet-soil nitrogen loss farmer (current re-audit)

Severity-ranked against current `src/`. Evidence: **S** source-verified, **A** committed-artifact. Resolved items are retained only to make the re-audit explicit.

## F-1 (High) — Wet-spring retention is stored but never consumed at settlement [S]
`registry-work-orders.ts:1295-1297` now adds `nitrogenRetentionFactor: fallNitrogen.retentionFactor` to `WorkOrderEffectData`, but `crop-operations.ts:261-265` calls `fertilizerNutrientApplication` with three arguments and never passes it; `fertilizer.ts:36` defaults the factor to 1. `wetSpringRetention` (`nutrient-timing.ts:32`) remains advisory. **Fix:** pass `effectData.nitrogenRetentionFactor` as the 4th argument in `applyFertilizeCompletion` and echo the retained kg/ha in the work-order result.

## F-2 (High) — Mass-balance helpers have no production caller [S]
`soil.ts#nutrientMassBalance:902`, `#accumulateNitrogenProcessFlux:987` and `#assertNutrientMassBalance:1003` are definition/re-export only; `get_nitrogen_balance` (`observability.ts:2407`) is a snapshot, not a reconciliation. **Fix:** invoke the assertion inside `updateSoilWithFlux`, persist a per-field `NitrogenProcessLedger`, and expose applied/uptake/denit/leach/measured pools in the read tool.

## F-3 (Medium) — Leaching missing from observation; partial pool visibility [S]
`observe-views.ts:1907-1929` publishes mineralization and denitrification only, though `SoilUpdateResult.nitrogenProcessFlux.leachingKgHa` exists (`soil.ts:609`). Ammonium/active-organic pools were added (`observe-views.ts:1696-1697`). **Fix:** add `leachingKgHa` to the field view and `get_nitrogen_balance` (part of old M-1 that still reproduces).

## F-4 (Medium) — Unconnected organic-matter mineralization credit [S]
`crop-nutrients.ts:245-249` credits `max(0, OM−3) × 0.125` to demand without a pool debit at that site. **Fix:** route through the `updateSoilWithFlux` pool flux or document and subtract only after the pool credit occurs.

## F-5 (Medium) — Quarter-day drainage has no hours normalization [S]
`agronomy-field-weather.ts:252,266-268` divides precip/ET by four and applies `tileDrainageForSoilWater` per tick without `hours`; `dailyTileDrainageMm` (`tile-drainage.ts:199`) is per-day. **Fix:** pass `hours` into `updateSoilWithFlux` and scale the drainage coefficient consistently.

## F-6 (Medium) — Counterfactual is starting-pool sensitivity, not loss-pathway proof [S,A]
`lensCounterfactuals.wet-soil-nitrogen-loss-farmer` (scripted-year-baseline.json, seed 3, delta 142479, pass true) is `soilLens` with nitrate/ammonium starting patches (`lifecycle-drivers-environmental.ts:709-715`); all reference seeds are unprofitable. **Fix:** retained-vs-unretained N driver on a saturated spring, profitable seed.

## Resolved (previously reported, no longer reproduces)
- **Old M-1 (part) — observation omits non-nitrate pools:** RESOLVED. `observe-views.ts:1696-1697` now publishes `soilAmmoniumKgHa` and `activeOrganicNKgHa`; the leaching half remains as F-3.
- **Old L-1 — no lens proof at all:** RESOLVED at artifact level (counterfactual published); weakness retained as F-6.

## Verified working (not findings)
Mineralization/denitrification/leaching are computed and applied in `updateSoilWithFlux` (`soil.ts:563-611`); pre-drain WFPS drives denitrification; tile drainage changes soil water (`agronomy-field-weather.ts:257-272`) and reopens fields (`tile-drainage.ts:373`); N sufficiency gates growth (`agronomy.ts:1510`).
