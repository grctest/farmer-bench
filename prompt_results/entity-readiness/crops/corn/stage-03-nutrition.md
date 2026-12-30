# Stage 3 — Nutrition: good and bad

**Outcome:** fully functional (source-verified).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Corn reference N 148 lb/ac, no automatic N credit | source-verified | `crops/corn.json` (`nitrogen_reference_lb_ac: 148`, `nitrogen_credit_lb_ac: null`) | pass |
| Harvest export per bushel 0.90 N / 0.40 P2O5 / 0.30 K2O, debited from soil pool | source-verified | `engine/nutrient-demand.ts#NUTRIENT_REMOVALS` (corn); `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | pass |
| `fertilizerNutrientApplication` maps product + rate to N/P/K | source-verified | `engine/fertilizer.ts#fertilizerNutrientApplication`; `engine/crop-operations.ts` (fertilise completion) | pass |
| GDD-distributed uptake uses beta shapes | source-verified | `engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`, `#cropUptakeShapes`; `engine/crop-nutrients.ts#applyCropNutrientUptake` | pass |
| `applyCropNutrientUptake` draws N/P/K each tick and is called from agronomy | source-verified | `engine/agronomy.ts` (call at per-field pass) | pass |
| `nitrogenStressFactor` is the single writer for the N sufficiency channel | source-verified | `engine/crop-nutrients.ts#applyCropNutrientUptake`; `engine/yield.ts#nitrogenStressFactor` | pass |
| `nitrogenFruitSetFactor` penalises corn at tasselling (VT/R1) on N shortfall | source-verified | `engine/crop-nutrients.ts#nitrogenFruitSetFactor` (calls `waterStressStageFor('corn', stage) === 'VT_R1'`) | pass |
| Over-application burn | source-verified | `engine/spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER`; `engine/crop-nutrients.ts` burn factors | pass |
| Denitrification / leaching loss + mass balance | source-verified | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | pass |
| Manure setback gate | source-verified | `engine/manure-application.ts#manureSetbackCheck`; `tools/registry/manure.ts` | pass |
| `ip_corn` stewardship records survive audit | source-verified | `engine/specialty-contracts.ts#specialtyIdentityGates`, `#postStewardshipFine`; `tools/registry/markets-specialty.ts` | pass |
| Observation of soil N/P/K/pH | source-verified | `tools/registry/observability.ts#getFieldStatus` | pass |

## End-to-end trace

- **Tool**: `fertilise_field` (`field_work`, phase `M/A/E`), `apply_manure` / manure
  registry (setbacks + certification), read via `get_field_status` and
  `get_nutrient_status`.
- **Handler**: `applyFertilizerWorkOrder` in `engine/crop-operations.ts`; the material
  application is recorded and the per-tick pass draws it.
- **Engine mutation**: `engine/agronomy.ts` calls `applyCropNutrientUptake`, which
  computes beta-distributed demand, subtracts from soil pools via `applyNutrientFlux`,
  then multiplies suffiency, burn factors and `nitrogenFruitSetFactor` into
  `nutrientQuality`; `phQualityFactor` is applied at the same seam.
- **Scheduler/Night**: the agronomy pass is the live caller; soil minerals/denitrification
  update in `engine/soil.ts` (called from the field-weather seam).
- **Persisted state**: soil N/P/K, pH, active organic N; stand `soilNutrientUptakeKgHa`.
- **Harvest settlement**: `settleCropNutrientsAtHarvest` removes net export above
  in-season uptake, capped by the available pool, and returns residue to organic pools.
- **Observation**: `get_field_status` publishes soil N/P/K/pH; `explain` publishes
  N-stress limiters and mycorrhizal/amendment factors.
- **Ledger/NAV**: fertiliser and lime completions post input/repair accounts; soil
  nutrient stocks are not capitalized in NAV.
- **Invariants**: `nutrientMassBalance` and non-negative soil pool invariants.

## Status

Source-verified live path. Magnitudes carry `provisional`/`confidence: low` provenance in
the catalog and `nutrientCalibrationHooks`; that is the known CR-08 caveat, not re-filed.
