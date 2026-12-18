# Stage 3 — Nutrition: good and bad (80 lb/ac N, no legume credit)

**Verdict: fully functional.** Gates E/R/X/F/O/S/P pass. Evidence class:
**source-verified**.

## Public tool / action and schema

- `fertilise_field` (`field-work.ts`, order 15–16.5) builds a fertilizer work
  order via `registry-work-orders.ts#createFertilizerWorkOrder`; `variable_rate_apply`
  (order 16.6) for per-zone prescriptions; `get_soil_report`,
  `get_field_status`, `get_seed_population_guide` reads.
- Schemas reject unknown product ids and rates above
  `nutrient-timing.ts#fertilizerMaxRateLbPerAcre`; caller prices/attestations
  echoed as `ignoredArgs` per the ignored-argument policy.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| 80 lb/ac N reference is canola's own, not a generic oilseed default | `canola.json#nitrogen_reference_lb_ac = 80`; `engine/calibrated-finance.ts#canola` for insurance; `nutrient-demand.ts#SHAPES.canola` present | source-verified |
| Rate → N/P/K application | `fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId`; `soil.ts#applyNutrients`, `#applyLime` | source-verified |
| Uptake shapes live (N/P/K beta curves) | `nutrient-demand.ts#cropUptakeShapes`/`#cumulativeBetaUptake`/`#betaUptakePeak`, canola row (N alpha 3/beta 3.5, P 3.8/2.5, K 2.5/4); `crop-nutrients.ts#applyCropNutrientUptake` | source-verified |
| In-season draw & harvest export move N/P/K; throw on unknown profile | `crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest` (net removal above uptake, capped by available soil pool) | source-verified |
| Low sufficiency lowers N stress | `crop-nutrients.ts` line 260 calls `yield.ts#nitrogenStressFactor((uptake+fixation)/potential)` (live); `soil.ts#nutrientSufficiency` | source-verified |
| Seed export debits soil at 50 lb/bu test weight | `harvest.ts`/`crop-completion-harvest.ts#settleCropNutrientsAtHarvest` uses `yieldUnit` and realized yield; canola test weight 50 lb/bu from `grain-handling.json` and `core/units.ts#BUSHEL_WEIGHT_POUNDS.canola = 50`; `oilseedLbPerBushel('canola') = 50` | source-verified |
| **No automatic legume N credit for canola** | `crop-zones.ts#LEGUME_N_CREDIT_LB_AC` has no `canola` key → `legumeNCreditForCrop('canola') = 0`; `crop-completion-harvest.ts` harvest credit gated to `crop.id === 'soybean'` (line 840–844); `canola.json#nitrogen_credit_lb_ac = null` | source-verified |
| Bad practice priced (over-application, fall N, leaching, stale lime) | `nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#nitrateCreditDecay`, `#isTopDressPastCutoff`; `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `soil-grading.ts#limeStaleStatus` | source-verified |

## Complete trace

- **Registration/availability:** `fertilise_field`/`variable_rate_apply` gated by
  phase and binding; `createFertilizerWorkOrder` checks rate ceiling, expiry,
  top-dress cutoff and split-N staging before booking.
- **Handler → engine mutation:** `crop-operations.ts#applyFertilizerWorkOrder`
  → `fertilizerNutrientApplication` → `soil.ts#applyNutrients`; per-tick
  `crop-nutrients.ts#applyCropNutrientUptake` draws from soil; harvest completion
  settles export.
- **Scheduler/Night:** scheduler fires the fertilize order; Night denitrification
  and amendment-N credits run in agronomy/soil passes.
- **Persisted state/invariants:** soil N/P/K pools, field prescriptions;
  `assertStateInvariants` bounds pools; credit is once-per-crop-year
  (`crop-zones.ts#legumeNCreditForCrop`, soybean-only at harvest).
- **Observation/alert:** `soilReport`, nitrogen stress readout
  (`observability.ts` line 914 nitrogenStress), split-N/staging notes
  (`work-order-planning.ts#splitNStagingNotes`), MRTN/deficiency advisory.
- **Ledger/NAV:** fertilizer purchases debit cash/inventory via the order path;
  soil N/P/K carry NAV adjustments (`scoring.ts`).
- **Recovery:** unknown product refused at boundary; stale/rejected orders
  remain queued with an enabling tool, not paid-and-forgotten.

No open finding unique to this stage (see resolved list in
`findings-and-fixes.md`).
