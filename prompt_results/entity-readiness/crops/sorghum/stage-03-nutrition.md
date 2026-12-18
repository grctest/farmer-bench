# Stage 3 — Nutrition: good and bad

**Result: fully functional** (one Low baseline drift). Gates E/R/X/F/O/S/P pass.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| 100 lb/ac recommendation is sorghum's own, not a corn default | `catalog/data/crops/sorghum.json#nitrogen_reference_lb_ac = 100`; `engine/nutrient-recommendations.ts#SMALL_GRAIN_N_CROPS` includes `sorghum`, `#smallGrainNitrogenRecommendation`, `#source: 'catalog nitrogen reference'` | source-verified |
| Uptake shape is sorghum-specific, broader/flatter than corn | `engine/nutrient-demand.ts#SORGHUM_UPTAKE_SHAPES`, `#cropUptakeShapes`, `#cropUptakeBaseline`, `#cumulativeBetaUptake`, `#betaUptakePeak` | source-verified |
| In-season N/P/K uptake mutates soil | `engine/crop-nutrients.ts#applyCropNutrientUptake` → `soil.ts#applyNutrientFlux` | source-verified |
| Nitrogen sufficiency drives quality | `#applyCropNutrientUptake` uses `engine/yield.ts#nitrogenStressFactor` as the single N-sufficiency writer (`crop-nutrients.ts:255-261`) | source-verified |
| Harvest export debits soil at 56 lb/bu | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`; `engine/nutrient-demand.ts#NUTRIENT_REMOVALS.sorghum` (0.8 lb N/bu); `core/units.ts#BUSHEL_WEIGHT_POUNDS.sorghum = 56`; consumed at `crop-completion-harvest.ts:830` | source-verified |
| Fall N / denitrification / leaching priced | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `engine/nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#isTopDressPastCutoff` (sorghum takes default flowering/grain_fill/mature cutoff) | source-verified |
| Over-application burns | `#applyCropNutrientUptake` → `spatial-nutrients-spray-health.ts#burnFactorsForSoil` (soil N > 1.4× demand) | source-verified |
| Lime/pH correction | `soil.ts#applyLime`, `soil-grading.ts#limeStaleStatus`, `#soilGradingQualityFactor`; applied in `crop-operations.ts#applyFieldOperationCompletion` | source-verified |

## Full trace

- **Public tools.** `fertilise_field`, `order_input`, `apply_manure`,
  `get_soil_report`, `get_field_status`, `get_input_market`, `get_malting_n_guidance`
  (n/a), `recommend_lime`/`variable_rate_apply`. Mutation tools bind work orders via
  `engine/crop-operations.ts#applyFertilizerWorkOrder` / `#applyLimeWorkOrder`.
- **Registration/availability.** Single registry entries; mutation tools are
  phase/domain gated by `availableToolsForState`, and fertilizer rate ceilings are
  enforced at booking (`engine/nutrient-timing.ts#FERTILIZER_MAX_RATE_LB_PER_ACRE`,
  `sorghum: 250`; `tools/registry-work-orders.ts#createFertilizerWorkOrder`).
- **Engine mutation.** `applyCropNutrientUptake` debits soil pools per tick from
  `nutrientDemandForGddInterval(total, gddAccrued, gddAccrued+Δ, gddTarget, shape)`,
  capped by the actual pool; `settleCropNutrientsAtHarvest` exports only net removal
  above in-season uptake and returns residues to organic pools.
- **Scheduler/Night caller.** Uptake runs inside `engine/agronomy.ts#createAgronomySystem`
  per field/tick; export runs at harvest completion in
  `engine/crop-completion-harvest.ts#applyHarvestCompletion`; no separate Night-only
  nutrient writer is needed.
- **Persisted state/invariants.** `FieldState.soil.nitrogenKgHa` etc.,
  `CropStand.soilNutrientUptakeKgHa`; `soil.ts#nutrientMassBalance` and
  `assertStateInvariants` guard negative/finite pools.
- **Observation/alert.** `get_field_status` publishes N/P/K, pH, `nitrogenStress`
  for sorghum (a crop-specific block at `observability.ts:907-938`) with a
  `nextEnablingTool` (`fertilise_field` or `irrigate_field`);
  `observe-alerts.ts` surfaces low-sufficiency and stale-lime warnings.
- **Ledger/NAV.** Fertilizer and lime work orders post to the ledger through
  `engine/crop-operations.ts` + `postLedgerEntry`; soil N/P/K enters NAV only via
  the priced standing crop / lot and `scoring.ts`.

## Defect carried forward

SG-06 (Low): `engine/nutrient-demand.ts#UPTAKE_BASELINES.sorghum.targetYield = 120 bu/ac`
exceeds the catalog ceiling of 110. `cropNutrientYieldScale` divides by 120, so even
a ceiling-yield stand draws only ~91.7% of the 145 kg/ha baseline (~133 kg/ha) —
still above the 100 lb/ac (~112 kg/ha) catalog reference. The published advice is
correct (100 lb/ac); the biological demand used in settlement is ~9% high. Exact
fix and regressions in `findings-and-fixes.md`.
