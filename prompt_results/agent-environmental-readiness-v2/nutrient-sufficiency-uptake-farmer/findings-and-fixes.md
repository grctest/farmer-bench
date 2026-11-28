# Findings and fixes — nutrient-sufficiency uptake farmer (current re-audit)

Severity-ranked against current `src/`. Evidence: **S** source-verified, **A** committed-artifact.

## F-1 (Medium-High) — Wet-spring retention not applied to converted N [S]
`registry-work-orders.ts:1295-1297` stores `nitrogenRetentionFactor`, but `crop-operations.ts:261-265` calls `fertilizerNutrientApplication` with three arguments, so `fertilizer.ts:36` defaults it to 1. **Fix:** pass `effectData.nitrogenRetentionFactor` as the 4th argument in `applyFertilizeCompletion`.

## F-2 (Medium) — Unconnected organic-matter mineralization credit [S]
`crop-nutrients.ts:245-249` credits `max(0, OM−3) × 0.125` to demand without a pool debit at that site. **Fix:** route through the `updateSoilWithFlux` pool flux or subtract from demand only after the pool credit occurs.

## F-3 (Medium) — Counterfactual is starting-pool sensitivity, not physiology proof [S,A]
`lensCounterfactuals.nutrient-sufficiency-uptake-farmer` (scripted-year-baseline.json, seed 3, delta 142479, pass true) is `soilLens(..., FERTILE, DEPLETED, ['sufficient','deficient'])` (`lifecycle-drivers-environmental.ts:737-743`), identical in hash/delta to six other lenses; all reference seeds unprofitable. **Fix:** sufficiency-driven vs blanket application driver over thermal time, profitable seed.

## F-4 (Low) — Sufficiency strings reuse runoff thresholds [S]
`observability.ts:2395-2397` still uses 12 and 90 kg/ha (the P/K runoff cutoffs, `soil.ts:1250`) as adequacy/excess strings, conflicting with the Liebig profile now in the same response. **Fix:** remove the strings now that `sufficiency.profile` is published.

## Resolved (previously reported, no longer reproduces)
- **Old H-1 — `get_nutrient_status` hides the real uptake profile:** RESOLVED. `observability.ts:2364-2399` calls `nutrientUptakeProfile` and returns `profile` with `uptakeFraction`, `betaPeakRelativeThermalTime`, `limitingNutrient`, `nutrientQuality`, `phQuality` (`nutrient-demand.ts:712-762`).
- **Old M-2 — pH sufficiency only in live product:** RESOLVED via `profile.phQuality` (`nutrient-demand.ts:760`). The top-level `soil.ph` remains but is now accompanied by the derived quality.
- **Old M-3 — no physiology proof at all:** RESOLVED at artifact level (counterfactual published); weakness retained as F-3.

## Verified working (not findings)
Product conversion is validated and applied (`fertilizer.ts:32-67`, `crop-operations.ts:261-276`, `soil.ts#applyNutrients:636`); beta uptake draws staged demand from real pools (`nutrient-demand.ts:617-762`, `crop-nutrients.ts:232-280`, `agronomy.ts:929-940`); Liebig min × pH gates daily quality (`crop-nutrients.ts:303-319`, `agronomy.ts:1510`); harvest export debits pools (`crop-completion.ts:1687`).
