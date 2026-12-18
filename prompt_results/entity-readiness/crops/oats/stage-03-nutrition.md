# Stage 3 — Nutrition: good and bad (oats)

**Stage result: fully functional** (one Low calibration-drift finding, OA-04).
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified; runtime not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `get_field_status` publishes soil N/P/K, pH, projected nitrogen stress and N-reference guidance; `get_malting_n_guidance`-style small-grain guidance exposes the 60 lb/ac reference. | `observability.ts#getFieldStatus` ~910–940, ~2273; `nutrient-recommendations.ts#smallGrainNitrogenRecommendation` | source-verified |
| Reachable | Fertilizer/lime work orders bind product, rate and machine; unknown product ids refused at tool boundary; rate ceilings enforced. | `crop-operations.ts#applyFertilizerWorkOrder`, `#applyLimeWorkOrder`; `fertilizer.ts#isFertilizerProductId`; `nutrient-timing.ts#fertilizerMaxRateLbPerAcres` | source-verified |
| Executed | `applyCropNutrientUptake` draws N/P/K each tick using beta-shaped uptake; `settleCropNutrientsAtHarvest` exports net removal, capped by available soil pool; both are live. | `crop-nutrients.ts#applyCropNutrientUptake` (called `agronomy.ts` 1433), `#settleCropNutrientsAtHarvest` (called `crop-completion-harvest.ts` 830, `crop-completion.ts` 1572, `crop-zone-commit.ts` 633) | source-verified |
| Effective | `nitrogenStressFactor` falls when sufficiency is low and is a live yield channel; Liebig `min(N,P,K)` prevents one nutrient masking another. | `crop-nutrients.ts` 255–260 (`nitrogenStressFactor`), `#applyCropNutrientUptake`; `yield.ts#nitrogenStressFactor` | source-verified |
| Effective | 60 lb/ac recommendation is catalog-sourced, not a generic small-grain/MRTN default: `SMALL_GRAIN_N_CROPS` includes oats and `smallGrainNitrogenRecommendation` reads `nitrogenReferenceLbAc`. | `nutrient-recommendations.ts#SMALL_GRAIN_N_CROPS` (82), `#smallGrainNitrogenRecommendation` (95–127); callers `observability.ts` 2273, `registry-work-orders.ts` 1685 | source-verified |
| Effective | Uptake shape is oats-specific (`alpha/beta` per N/P/K) with a boot-centred demand curve; nutrient removal is per-bushel (0.7 N, 0.35 P2O5, 0.3 K2O lb/bu), so no 56/60 lb default leaks into export. | `nutrient-demand.ts#cropUptakeShapes.oats` (83), `#cropNutrientRemovalKgHa.oats` (320), `#cropUptakeBaseline.oats` (183) | source-verified |
| Effective | Bad practice priced: fall N gating, wet-spring retention loss, split-N efficacy, top-dress cutoff, denitrification/leaching and stale lime all move persisted state. | `nutrient-timing.ts#fallAnhydrousAllowed/#wetSpringRetention/#splitNitrogenEfficacy/#isTopDressPastCutoff`; `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `soil-grading.ts#limeStaleStatus` | source-verified |
| Effective | Nurse-crop use banks its own N credit on termination (`oats_nurse`: 20 kg/ha N), so companion N is not silently kept by the harvested oat crop. | `intercropping.ts#INTERCROP_PROFILES.oats_nurse`, `#terminateIntercrop`, `#legumeNCreditForCrop` | source-verified |
| Settled / observable | Harvest export debits the soil pool, returns residue to organic pools, and posts once per completion; `get_field_status` reflects post-settlement soil. | `crop-nutrients.ts#settleCropNutrientsAtHarvest` 383–407; `ledger.ts#postLedgerEntry`; `observability.ts#getFieldStatus` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| 60 lb/ac recommendation live and catalog-sourced | source-verified | `nutrient-recommendations.ts#smallGrainNitrogenRecommendation` |
| uptake curves oats-specific and consumed biologically | source-verified | `nutrient-demand.ts`, `agronomy.ts` 1433 |
| export at 90 bu/ac debits soil, capped by pool | source-verified | `crop-nutrients.ts#settleCropNutrientsAtHarvest` |
| N stress falls with low sufficiency | source-verified | `crop-nutrients.ts` 260 |
| OA-04: baseline 100 bu/ac > 90 ceiling | source-verified | `nutrient-demand.ts#cropUptakeBaseline.oats` 184 |

## Notes

OA-04 (Low): target yield 100 bu/ac and ~88 lb/ac N baseline exceed the 90 bu/ac
ceiling / 60 lb/ac recommendation. Realized uptake scales by realized yield, so the
production path is not corrupted; this is calibration drift.
