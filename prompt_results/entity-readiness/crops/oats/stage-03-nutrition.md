# Stage 03 — Nutrition: good and bad

## Scope checked

Reference N 60 lb/ac; `fertilizerNutrientApplication`, `cumulativeBetaUptake` /
`betaUptakePeak`, `applyCropNutrientUptake`, `settleCropNutrientsAtHarvest`;
`nitrogenStressFactor`; grain export against the soil pool; over-application burn and
N losses; timing against the uptake curve; nurse-crop N interaction.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| N reference | `get_nitrogen_guidance` | read-only, phase `*` | `smallGrainNitrogenRecommendation` reads catalog 60 lb/ac | — | rate band + split timing | `engine/nutrient-recommendations.ts#SMALL_GRAIN_N_CROPS`, `observability.ts#get_nitrogen_guidance` | source-verified | Pass |
| Fertiliser application | `fertilise_field` | field-work phases | `applyFertilizerWorkOrder` → `applyNutrientFlux`; burn/denitrification | `soil.nitrogenKgHa`, etc. | field status + ledger `crop_protection`/input | `engine/crop-operations.ts#applyFertilizerWorkOrder`, `soil.ts#applyNutrientFlux` | source-verified | Pass |
| Uptake shape | agronomy tick | each tick with stand | `cumulativeBetaUptake` → `applyCropNutrientUptake` | `cropStand.soilNutrientUptakeKgHa`; soil pools | field status N stress | `engine/nutrient-demand.ts#cumulativeBetaUptake`, `crop-nutrients.ts#applyCropNutrientUptake` | source-verified | Pass |
| N stress factor | yield | — | `nitrogenStressFactor` reads soil sufficiency | stand quality | `waterStressKyDiagnostics` / explain block | `engine/yield.ts#nitrogenStressFactor`, `crop-nutrients.ts` | source-verified | Pass |
| Harvest export | `harvest_field` | work-order completion | `settleCropNutrientsAtHarvest` → `cropNutrientRemovalKgHa`; capped by available pool | soil pool debited; return pool | ledger/harvest summary | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`, `nutrient-demand.ts#cropNutrientRemovalKgHa` | source-verified | Pass |
| N loss (denitrification/leaching) | soil tick | Night/agronomy | `dailyDenitrificationLossKgHa`, `nutrientMassBalance` | soil N pool | mass balance | `engine/soil.ts#dailyDenitrificationLossKgHa`, `nutrientMassBalance` | source-verified | Pass |
| Uptake baseline | nutrient demand | — | `UPTAKE_BASELINES.oats.targetYield = 100` vs ceiling 90 | — | — | `engine/nutrient-demand.ts#UPTAKE_BASELINES` | source-verified | **Defect F-05** |

## End-to-end trace

1. **Exposed** — `get_nitrogen_guidance` publishes the 60 lb/ac catalog reference band
   and split-N timing; `fertilise_field` accepts a rate.
2. **Reachable** — the agent reads soil N and the guidance, buys fertiliser, and applies
   it when the field is trafficable.
3. **Executed** — `applyFertilizerWorkOrder` mutates soil pools through
   `applyNutrientFlux`; per-tick `applyCropNutrientUptake` draws N/P/K inside the beta
   uptake curve.
4. **Effective** — `nitrogenStressFactor` lowers yield/quality when sufficiency is low;
   harvest export is capped by available soil pool (no overdraw); 32 lb/bu does not
   enter because removal rates are per bushel (`oats`: 0.7 lb N / 0.35 P2O5 / 0.3 K2O
   per bu) and bushel quantities are already in `bu`.
5. **Observable** — soil N, uptake and stress are published; over-application is
   disclosed; `get_nitrogen_guidance` cites the catalog reference rather than a corn
   MRTN default.
6. **Settled/durable** — soil pool debits and returned organic pool settle at harvest
   and survive the next tick.
7. **Repeatable** — the same per-crop profile is re-applied every season; the nurse
   crop (`oats_nurse`) adds its own forage/N credit and competition factor rather than
   silently keeping N.

## Assessment

Live and wired, with one numeric inconsistency: the 100 bu/ac baseline sits above the
90 bu/ac ceiling (F-05), so ceiling yield scales demand to 0.90 of the published
baseline. The 60 lb/ac reference is live and not replaced by a generic small-grain
default.
