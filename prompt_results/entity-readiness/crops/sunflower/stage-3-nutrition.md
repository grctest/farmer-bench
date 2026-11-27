# Stage 3 — Nutrition: good and bad (`sunflower`)

**Stage verdict: Fully functional.** The 50 lb/ac reference N is not replaced
by a generic default, and N/P/K uptake, harvest export, stress and
denitrification all have live callers for the crop's lb/ac basis.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Reference N 50 lb/ac (not generic) | `catalog/data/crops/sunflower.json:108` `nitrogen_reference_lb_ac: 50`; `catalog/economics.ts:122-137` `nitrogenCostCentsPerAcre` reads that field | source-verified | Effective | pass |
| Fertilizer rate → N/P/K | `src/farmbench/engine/fertilizer.ts:32` `fertilizerNutrientApplication`; `crop-completion.ts:1413-1416` `fertilize_soil` handler | source-verified | Executed | pass |
| Stage-shaped uptake | `nutrient-demand.ts:81-85` sunflower beta shapes; `:475` `cumulativeBetaUptake`; `:541` `betaUptakePeak`; `crop-nutrients.ts:165` `applyCropNutrientUptake` | source-verified | Effective | pass |
| Seasonal demand basis in lb/ac | `nutrient-demand.ts:184-190` sunflower baseline `targetYield 2500 lb/ac`, N 112 kg/ha; `:286-291` removal `nitrogenLbPerUnit 0.03` with `yieldUnit:'lb'` | source-verified | Effective | pass |
| Harvest export debits soil using lb basis | `crop-nutrients.ts:290` `settleCropNutrientsAtHarvest`; `:295-300` input carries `yieldUnit` from `crop-completion.ts:878` (`stand.yieldUnit` = `'lb'`); export capped by available pool (`lat.md/crops.md:23`) | source-verified | Settled | pass |
| N stress reduces yield | `src/farmbench/engine/yield.ts:97` `nitrogenStressFactor`; consumed in `crop-completion.ts` quality/yield path | source-verified | Effective | pass |
| Bad fall N / wet ground | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`, `#applyNutrients`; `nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#nitrateCreditDecay` (`lat.md/nutrient-herd-detail.md:21-23`) | source-verified | Effective | pass |
| Lime corrects pH; stale lime | `soil.ts#applyLime`, `#phQualityFactor:687`; `soil-grading.ts:190-194` `LIME_STALE_SEASONS=3` (beyond one 365-day horizon) | source-verified | Effective | pass |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` (domain
  `field_work`, `tools/registry/field-work.ts`; required alternatives
  `field_id|fieldId`, `product_id|productId`, `rate_lb_ac|rateLbPerAc` at
  `registry.ts:272-276`). `apply_lime`/lime work-order variant
  (`tools/registry-work-order-lime.ts`), `soil_test`, `get_field_status`
  (soil N/P/K/pH at `observability.ts:260-263`), `get_observation`.
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  name uniqueness `:432-441`; `availableToolsForState` `:498-517`. Field-work
  tools carry no hidden state prerequisite beyond phase; product inventory
  and cash are checked inside the handler (source-verified).
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169`; aliases
  at `:1387`; `fertilise_field` closed schema with `anyOf` required groups
  (`registry.ts:351-375`) admits `rate_lb_ac` and `rateLbPerAc`.
- **invokeTool → handler.** `dispatcher.ts:798/881`; work order created then
  activated/bound (`tools/registry-work-orders.ts`, `registry-work-order-planting.ts`);
  completion handler at `crop-completion.ts:1413-1416` calls the engine
  mutation.
- **Engine mutation.** `fertilizer.ts:32` converts product rate to nutrient
  kg/ha → `soil.ts#applyNutrients` writes N/P/K pools; uptake draws through
  `crop-nutrients.ts:165` folded into daily quality; harvest export via
  `crop-nutrients.ts:290` debits the pool, capped by availability.
  Precipitation/denitrification use `soil.ts#dailyDenitrificationLossKgHa` and
  `#nutrientMassBalance` in the daily soil pass.
- **Scheduler / Night caller.** `engine/scheduler/index.ts#runScheduler`
  dispatches the fertilize work order; daily nutrient flux runs in
  `agronomy.ts#createAgronomySystem` and `soil.ts#updateSoilWithFlux` inside
  `engine/tick.ts#runTick`.
- **Persisted state + invariants.** `FieldState.soil.nitrogenKgHa`,
  `nitrateNitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph`, `lime`;
  `cropStand.soilNutrientUptakeKgHa`; invariant hub `state/invariants.ts`
  checks non-negative safe-integer sweeps and crop-stand quality ledger.
- **Observation / alert.** `get_field_status` publishes soil N/P/K/pH,
  `limeStatus`, water budget and irrigation window (`observability.ts:256-272,
  339-340`); `get_observation` surfaces payable wall and alerts.
- **Ledger / NAV settlement.** Fertilizer/lime purchases post ledger lines
  (input-market path); soil N/P/K carry signed NAV adjustments in
  `scoring.ts#environmentalQualityBreakdown` (`lat.md/scoring.md:19`);
  nutrient-limited yield flows to lot value at `crop-completion.ts:1182-1184`
  and then to cash via `sellSpotLot`.
- **Evidence class.** All source-verified. The 112 kg/ha baseline is a
  provisional catalog constant (committed-artifact for provenance).

## Notes

No finding. Bad-practice branches (over-application, stale lime, fall N on wet
ground, late top-dress outside the uptake window) are all live for sunflower:
the uptake shape and N basis are crop-specific (`nutrient-demand.ts:81-85,184`),
not a generic oilseed/row-crop fallback. The only caveat is calibration
confidence (`sunflower.json` provenance `estimate`/`low`), which is a data
quality matter, not a wiring defect.
