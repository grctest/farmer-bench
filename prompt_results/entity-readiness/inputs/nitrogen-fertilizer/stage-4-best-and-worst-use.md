# Stage 4 — Best and worst use

Verify good and bad use produce different outcomes: correct rate/timing/window improves the intended variable, while over-application, stale or out-of-window use produces the documented burn, leaching, carryover or waste penalty and is observable.

## Complete trace

| Mechanic | Exact source |
|---|---|
| Rate ceiling | `src/farmbench/engine/nutrient-timing.ts#FERTILIZER_MAX_RATE_LB_PER_ACRE` (line 442), `#fertilizerMaxRateLbPerAcre` (line 475), enforced in `createFertilizerWorkOrder` (line 1523 → `RATE_ABOVE_MAX`) |
| Under-application warning | `authoritativeCreditedNRecommendation` → `corn_underfed:rate_<n>_below_credited_rate_<m>` (`registry-work-orders.ts:1736–1755`) |
| Split-N efficacy | `nutrient-timing.ts#splitNitrogenEfficacy` (line 243): single pass 0.67, same-stage second pass 0.75, two distinct stages 1.0; applied at completion by `nitrogenRetentionEfficacyForOrder` (`crop-operations.ts:470`); advisory notes from `splitNStagingNotes` |
| Urea incorporation | `nutrient-timing.ts#ureaIncorporationEfficacy` (line 304): unincorporated surface urea 0.8 (or 0.55 with ≥15 mm rain); applied via `nitrogenRetentionEfficacyForOrder` when `incorporationPlanned === false` |
| Fall anhydrous gate | `nutrient-timing.ts#fallAnhydrousAllowed` (line 22): anhydrous refused before day 274 or soil temp ≥ 10 °C; mapped to `FALL_N_GATED` by `fallNitrogenOrderCheck` (`work-order-planning.ts:398`) |
| Wet-spring retention | `nutrient-timing.ts#wetSpringRetention` (line 35): fall-applied 25% base loss vs 8% spring, scaled by spring precip (cap 300 mm), +10 points with inhibitor; called by `fallNitrogenAssessment` (`nutrient-recommendations.ts:353`) |
| Top-dress cutoff | `nutrient-timing.ts#isTopDressPastCutoff` (line 279) refused at booking with `TOP_DRESS_CUTOFF` (`registry-work-orders.ts:1564`) and per-zone (`:1786`) |
| N burn (over-application) | `spatial-nutrients-spray-health.ts#burnFactorsForSoil` (line 259) with `N_BURN_RATIO_TRIGGER = 1.4`, floor 0.3; multiplied into `nutrientQuality` in `crop-nutrients.ts:297`; per-cell path in `applyCropNutrientUptakeToCell` |
| Excess N at fruit set | `crop-nutrients.ts#nitrogenFruitSetFactor` (line 89): corn VT-Quality penalty when supply ratio < 1; pumpkin/dry_bean vine penalty above 1.25 |
| Leaching / denitrification | `soil.ts#updateSoilWithFlux` (lines 603/611) calls `dailyDenitrificationLossKgHa`, `nitrateLeachingKgHa`; readable via `get_nitrogen_balance` (`observability.ts:2816`) |
| Expiry | `nutrient-timing.ts#isFertilizerProductExpired` (line 403) and `#fertilizerLotExpiryDay` (line 423); booking gate `EXPIRED_PRODUCT` (`registry-work-orders.ts:1611`) |
| Spreader uniformity | `nutrient-timing.ts#spreaderUniformityOutcome` (line 348) → audit note `actualRateLbPerAcre` in the booking result; spreader condition read as source |
| Carryover credit | `nutrient-timing.ts#nitrateCreditDecay` (line 129) feeds the recommendation only |

## Evidence matrix

| Claim | Exact symbol | File:line | Evidence class | Result |
|---|---|---|---|---|
| Rate above the published ceiling is refused | `fertilizerMaxRateLbPerAcre` | `src/farmbench/tools/registry-work-orders.ts:1523–1536` | source-verified | PASS |
| A genuine split gets full N, a lone pass leaches | `splitNitrogenEfficacy` | `src/farmbench/engine/nutrient-timing.ts:243` | source-verified | PASS |
| Unincorporated urea loses efficacy | `ureaIncorporationEfficacy` | `src/farmbench/engine/nutrient-timing.ts:304`, `crop-operations.ts:510` | source-verified | PASS |
| Fall anhydrous is gated by day/soil temperature | `fallAnhydrousAllowed` | `src/farmbench/engine/nutrient-timing.ts:22`, `work-order-planning.ts:398` | source-verified | PASS |
| Over-application reduces `nutrientQuality` | `burnFactorsForSoil` | `src/farmbench/engine/spatial-nutrients-spray-health.ts:259`, `crop-nutrients.ts:297` | source-verified | PASS |
| Top-dress past cut-off is refused | `isTopDressPastCutoff` | `src/farmbench/tools/registry-work-orders.ts:1568`, `:1792` | source-verified | PASS |
| **Expiry can be produced by state** | `productExpiryDay` | `src/farmbench/engine/state/storage-state.ts:216` (declared, never written in `src/`) | source-verified | **FAIL (F-N4)** |
| **Caller `expiredStock` is ignored** | `expiredFromLotMarker` | `src/farmbench/tools/registry-work-orders.ts:1592` | source-verified | **FAIL (F-N4)** |
| **Retention reflects persisted weather, not caller hints** | `wetSpringRetentionFromHistory` (no production caller) | `src/farmbench/engine/nutrient-timing.ts:91`, `work-order-planning.ts:410` | source-verified | **FAIL (F-N5)** |
| **Metered spreader rate settles the applied N** | `spreaderUniformityOutcome` vs `applyFertilizerWorkOrder` | `src/farmbench/tools/registry-work-orders.ts:1616`, `crop-operations.ts:573` | source-verified | **FAIL (F-N6)** |

## Gate verdict

**Partially functional.** Best-vs-worst use is real for split timing, incorporation, fall gating, top-dress cutoff and burn, but expiry cannot be reached from persisted state, retention is caller-hinted, and a worn spreader's metered shortfall is recorded without affecting the amount of N applied.
