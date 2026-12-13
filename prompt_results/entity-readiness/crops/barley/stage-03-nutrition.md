# Stage 3 - Nutrition: good and bad

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Barley's reference N is 80 lb/ac. Nitrogen is the most consequential lever because
`barleyProteinPctFromNitrogen` converts N supply into grain protein: too little yields thin grain, too much
pushes protein above the 12.5% malting ceiling. Fertiliser application, beta-shaped uptake, per-tick uptake
and harvest settlement must really move N/P/K and nitrogen stress must respond. Good practice is split N
timed to the uptake curve; bad practice is one heavy early dose, stale lime, fall N on wet ground
(denitrification/leaching) or assuming a stubble crop needs no fertility.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| N reference 80 lb/ac | `catalog/data/crops/barley.json` (`nitrogen_reference_lb_ac: 80`) | source-verified |
| Product rate -> N/P/K | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId` | source-verified |
| Applied nutrients enter soil | `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` -> `src/farmbench/engine/soil.ts#applyNutrients` | source-verified |
| Beta uptake curve | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#nutrientDemandForGddInterval`, `#betaUptakePeak` (peak is read in the sufficiency readout) | source-verified |
| Per-tick uptake and harvest export | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` (called from `src/farmbench/engine/agronomy.ts`), `#settleCropNutrientsAtHarvest` (called from harvest and zone completion) | source-verified |
| Nitrogen stress responds | `src/farmbench/engine/yield.ts#nitrogenStressFactor` consumed inside `applyCropNutrientUptake` | source-verified |
| N -> protein | `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen` (`9.5 + (effectiveN - 60) x 0.022`, clamp 7-16, top-dress 1.6 / side-dress 1.2), consumed by `crop-operations.ts#applyFertilizerWorkOrder`, `crop-completion-harvest.ts#applyHarvestCompletion` and `observability.ts#getFieldStatus` | source-verified |
| Split N is scored on the whole program | `crop-operations.ts` accumulates `proteinInputs.passes` and reuses the first pass's soil N supply | source-verified |
| Timing/retention | `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#splitNitrogenEfficacy`, `#isTopDressPastCutoff`; `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` | source-verified |
| Denitrification and mass balance | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified |

## End-to-end trace

- **Public tool/action:** `fertilise_field` (`fertilize` work order) and `get_malting_n_guidance`.
- **Schema/registration/availability:** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`;
  the guidance tool is an `observe` read in `observabilityToolEntries`.
- **Handler:** `createOperationWorkOrder` -> scheduler completion -> `applyFertilizerWorkOrder`.
- **Engine mutation:** soil N/P/K pools and pH acidification (`acidificationPhDelta`); `field.proteinInputs`
  on a standing barley stand; crop nutrient uptake draws the pools down each tick.
- **Scheduler/Night caller:** the agronomy system calls `applyCropNutrientUptake`; harvest completion calls
  `settleCropNutrientsAtHarvest`.
- **Persisted state/invariants:** `field.soil` pools, `field.proteinInputs` (foundation seam),
  `stand.soilNutrientUptakeKgHa`; `nutrientMassBalance` reconciles.
- **Observation/alert:** `get_field_status` projects protein and points to `get_malting_n_guidance` and
  `fertilise_field`; the N guidance tool publishes the response surface and the in-band rate range.
- **Ledger/NAV settlement:** fertiliser inventory is consumed and posted to the `fertilizer` account; the
  harvest value factor carries the protein outcome.

## Discrepancies

- **BAR-03 (Medium):** pre-plant N applied before a stand exists is never recorded in `proteinInputs`, so
  harvest falls back to feed at a 0.7 value factor while the field-status projection uses soil N.
- The beta peak (`betaUptakePeak`) is a readout, not a rate: demand is distributed by
  `nutrientDemandForGddInterval`, which is the correct CDF-based distribution.
