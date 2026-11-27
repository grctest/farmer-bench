# Stage 3 — Nutrition: good and bad

N/P/K uptake, lime/pH, denitrification and grain export are wired; the 40 lb/ac soybean legume credit and `legumeNCreditForCrop` are not applied to soil or a following crop.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `fertilizerNutrientApplication` converts product rate to N/P/K | source-verified | PASS | `engine/fertilizer.ts#fertilizerNutrientApplication`; `crops.md:39-41` |
| `cumulativeBetaUptake`/`betaUptakePeak`, `applyCropNutrientUptake`, `settleCropNutrientsAtHarvest` move N/P/K | source-verified | PASS | `engine/nutrient-demand.ts`, `engine/crop-nutrients.ts#applyCropNutrientUptake#settleCropNutrientsAtHarvest`, live via `agronomy.ts:1301` and `crop-completion.ts:873-879` |
| `nitrogenStressFactor` falls with low sufficiency | source-verified | PASS | `engine/yield.ts:97-104`; live via agronomy yield channel |
| Grain export at ceiling debits soil pool (capped) | source-verified | PASS | `crop-completion.ts:873-879` (`settleCropNutrientsAtHarvest`, pool-capped per `crops.md:23`) |
| 30 lb/ac reference N live | source-verified | PARTIAL | `soybean.json:108`; `nutrient-recommendations.ts#soybeanNitrogenGuidance` publishes "no routine N" in `observe.ts:1285` |
| 40 lb/ac legume credit applied only after soybean/alfalfa/cover_mix | source-verified | **FAIL** | `nutrient-recommendations.ts:104,107` published but "not subtracted twice"; `crop-zones.ts#legumeNCreditForCrop:981` zero callers; `crop-completion.ts:771` cover-only |
| Fall N on wet ground → denitrification/leaching | source-verified | PASS | `soil.ts#dailyDenitrificationLossKgHa#nutrientMassBalance`; `nutrient-timing.ts#fallAnhydrousAllowed#wetSpringRetention` |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` requires `field_id|fieldId`, `product_id|productId`, `rate_lb_ac|rateLbPerAc` (`tools/registry.ts:272-276`); `apply_soil_amendment`, `get_amendment_status`, `get_nutrient_status`/soybean guidance tools are in `observe`/`inputs` groups. Schemas closed/generated with alias normalization (`registry.ts:242-256,351-375`).
- **Registration/availability predicate.** Entries in `fertiliseFieldToolEntries`/`inputsToolEntries` (`tools/registry.ts:49,134`); single registration enforced at `registry.ts:432-441`; phase gating via `isToolAvailableInPhase`.
- **Handler.** `invokeTool` → `normalizeToolArgKeys` (`dispatcher.ts:1384-1389`) → handler builds work order binding machine/operator or queue (`tool-catalog.md:29`, `scheduler.md:65-67`).
- **Engine mutation.** `applyNutrients`/`applyLime` mutate soil (`soil.ts`); `applyCropNutrientUptake` draws stage-shaped demand (`crop-nutrients.ts`, `nutrient-demand.ts#cumulativeBetaUptake`); `settleCropNutrientsAtHarvest` exports at harvest capped by pool (`crop-completion.ts:873-879`).
- **Scheduler/Night caller.** Agronomy tick applies uptake each day (`agronomy.ts:1301-1303`); nightly soil flux in `soil.ts#updateSoilWithFlux` and `nutrientMassBalance`; harvest export is synchronous in work-order completion.
- **Persisted state + invariants.** `field.soil.nitrogenKgHa`, `nitrateNitrogenKgHa`, P/K; `stand.soilNutrientUptakeKgHa`; invariant hub checks soil pools and non-negative safe integers (`invariants.ts:11`).
- **Observation/alert.** `soybeanNitrogenGuidance()` is published in the observe tool (`tools/registry/observe.ts:1285`, `nutrient-recommendations.ts:57-67`) as "no routine N", but it reports *no* credit value to apply to the next crop; heavy-N suppression of nodulation is not modelled as a distinct variable.
- **Ledger/NAV settlement.** Fertilizer cash posts via inputs/label settlement; soil N/P/K/compaction/stone carry signed NAV adjustments (`scoring.md:13-19`). The 40 lb/ac credit has no ledger/soil/NAV effect — SB-01.
- **Exact source symbols.** `fertilizer.ts#fertilizerNutrientApplication`, `nutrient-demand.ts#cumulativeBetaUptake#betaUptakePeak#cropNitrogenFixationFraction`, `crop-nutrients.ts#applyCropNutrientUptake#settleCropNutrientsAtHarvest`, `yield.ts#nitrogenStressFactor`, `soil.ts#dailyDenitrificationLossKgHa#nutrientMassBalance`, `crop-zones.ts#legumeNCreditForCrop:981`, `nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_LB_AC:104`.
- **Evidence class.** Source-verified; soybean.json values committed-artifact; runtime not re-probed.

## Stage verdict

**Partially functional.** Biology and export settle; the advertised legume credit is advisory-only (High finding SB-01).
