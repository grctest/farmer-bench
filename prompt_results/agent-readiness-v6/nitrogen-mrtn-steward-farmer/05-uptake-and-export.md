# 5. Uptake and export

## Scope

Follow beta-shaped demand through `createAgronomySystem`, `applyCropNutrientUptake`, quality/protein response, `harvest_field` (`*`), and `settleCropNutrientsAtHarvest`. Verify harvest export is capped by available pools, legume fixation and losses reconcile, and the same persisted nutrient truth reaches observations and sale quality.

Evidence class: **source-verified** (current tree, 2026-12-29). Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year` (two-field corn/soybean, 365 days / 1,460 ticks). See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | daily uptake (engine) | live per tick through agronomy system | `applyCropNutrientUptake(soil, stand, gdd)` | `src/farmbench/engine/agronomy.ts#createAgronomySystem` (call at line 1465) | writes `field.soil` pools, `stand.soilNutrientUptakeKgHa`, `stand.nutrientQualitySum` | `get_nutrient_status` via `nutrientUptakeProfile`; `get_nitrogen_balance` | none | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` (line 189) | source-verified |
| Effective | beta demand shape | `cropUptakeShapes`/`nutrientDemandForGddInterval` distribute demand over elapsed GDD; `cropPotentialNutrientUptakeKgHa` scales by realized yield; legume fraction reduces N demand | `applyCropNutrientUptake` | — | — | `nutrientUptakeProfile` consistent with same profile | — | `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`; `#cumulativeBetaUptake`; `#betaUptakePeak` | source-verified |
| Effective | N sufficiency → quality → yield | sufficiency written as `nitrogenStressFactor((uptake+fixation)/potential)`; `nutrientQuality` multiplies `dailyQualityProduct` (persisted as `cumulativeQuality`); harvest derives biological yield | `applyCropNutrientUptake`; `crop-completion-harvest` | agronomy tick | `stand.cumulativeQuality` | `get_field_status` yieldLimiters | — | `src/farmbench/engine/crop-nutrients.ts` lines 255–303; `src/farmbench/engine/phenology.ts#dailyQualityProduct`; `src/farmbench/engine/yield.ts#biologicalYield` | source-verified |
| Effective | over-application burn/fruit-set | `burnFactorsForSoil` cuts quality when soil N > 1.4× demand; `nitrogenFruitSetFactor` penalizes pumpkin/dry-bean over N and gates corn at VT | `applyCropNutrientUptake` | — | — | `nutrientQuality` in usage | — | `src/farmbench/engine/crop-nutrients.ts#nitrogenFruitSetFactor`; `spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER` | source-verified |
| Effective | protein response (barley) | `barleyProteinPctFromNitrogen` accumulated per pass in `field.proteinInputs` during `applyFertilizerWorkOrder`, consumed at harvest | `applyFertilizerWorkOrder`; harvest completion | completion | `field.proteinInputs` | malting band readout | — | `crop-nutrients.ts#barleyProteinPctFromNitrogen`; `crop-operations.ts` lines 617–660 | source-verified |
| Exposed | `harvest_field` (`field_work`, action `harvest`, phase `*`) | `fieldWorkToolEntries`; zone scope via `ZONE_SCOPE_PROPERTIES` | `createHarvestWorkOrder` → completion | `applyCropWorkOrderCompletion` / `applyHarvestCompletion` | harvest summary, lot, field history | harvest completion | harvest settlement; sale cash | `src/farmbench/tools/registry/field-work.ts`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (line 1577) | source-verified |
| Effective | capped export | `settleCropNutrientsAtHarvest` takes net removal above in-season uptake, scales N by `(1 − fixation)`, caps each nutrient at the current soil pool, returns residues to pools | `applyCropWorkOrderCompletion` / zoned commit | harvest completion | `field.soil` after export; `field.cropStand.soilNutrientUptakeKgHa` reset | observation reads post-export pool | no cash on export; sale later | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` (line 328) | source-verified |
| Effective | same truth to observations & sale | `get_nutrient_status`, `get_field_status`, and `observe-alerts` read the persisted pool; sale price reads grade/moisture from the same lot | — | — | `field.soil` single writer | `get_field_status` | — | `observability.ts` lines 620–628; `observe-alerts.ts` line 4007 | source-verified |
| Invariant | uniqueness/mass balance | `assertStateInvariants` → `assertSoils` rejects duplicate soil-test ids and invalid soil state; `nutrientMassBalance` reconciles pools | — | — | `field.soil` | — | — | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/soil.ts#nutrientMassBalance` | source-verified |

## Trace

- **Demand.** `createAgronomySystem` runs per field per tick; at the crop stage it calls `applyCropNutrientUptake(soil, stand, gddIncrement)`. `cropUptakeBaseline` (corn 258 kg N/ha at 200 bu/ac; soybean 252 kg/ha with 0.6 fixation) and `cropUptakeShapes` produce a beta-CDF demand over the elapsed GDD interval, scaled by realized yield and planting fitness.
- **Soil truth.** The function draws `min(soilDemand, pool)` from nitrate N (and P/K), applies `applyNutrientFlux`, and writes the sufficiency + burn + fruit-set result as `nutrientQuality`. That value folds into `dailyQualityProduct` (a geometric product persisted as `cumulativeQuality`), which feeds `biologicalYield`. A missing profile throws rather than zeroing.
- **Harvest export.** `settleCropNutrientsAtHarvest` computes net export above in-season uptake, applies the legume fixation fraction, caps each nutrient at the current pool, and returns net removal plus residues. `applyCropWorkOrderCompletion` passes the persisted `soilNutrientUptakeKgHa`, so a higher realized yield cannot overdraw the pool.
- **Barley protein.** Nitrogen applications append to `field.proteinInputs` with timing weights (top-dress 1.6, side-dress 1.2) and are settled by `barleyProteinPctFromNitrogen` at harvest, matching `nutrientQuality`.
- **Observation.** Post-export `field.soil` is what `get_nutrient_status`/`get_field_status` and the observation alert projection read; no parallel ledger exists.

## Stage verdict

**Fully functional** (source-verified).

- Exposed / Reachable / Executed: the uptake tick and harvest settlement are called from the live agronomy and harvest completion paths.
- Effective / Observable / Durable: beta demand, N sufficiency ∥ quality, burn, protein and capped export all resolve into the single persisted `field.soil` pool and are surfaced by the observation reads.

