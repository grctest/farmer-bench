# Stage 5 — Interaction with the enterprise (`fertilizer-n`)

Persona: seed `1` (declared), `realism_v1`, canonical `standard` opening,
365-day horizon. Runtime not re-probed. All claims **source-verified**.

**Stage result: fully functional.**

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| E Exposed | pass | N pools, uptake and sufficiency are published through `get_nutrient_status`, `get_field_status`, `get_nitrogen_balance`, `get_crop_guide` | source-verified |
| R Reachable | pass | A completed `fertilize_soil` order produces soil N that the agronomy system reads the same season (`agronomy.ts:1431-1442`) | source-verified |
| X Executed | pass | `crop-nutrients.ts#applyCropNutrientUptake` called every tick from `agronomy.ts#createAgronomySystem` (:1433); `settleCropNutrientsAtHarvest` called from `crop-completion.ts:1572`, `crop-completion-harvest.ts:830`, `crop-zone-commit.ts:633` | source-verified |
| F Effective | pass | `nutrientQuality` (Liebig `min` of N/P/K sufficiency × burn × fruit-set) folds into the daily quality product and biological yield; harvest export bounded by the available soil pool | source-verified |
| O Observable | pass | `stand.soilNutrientUptakeKgHa` and `get_nutrient_status.sufficiency` read persisted uptake; `get_fertilizer_applications` reads completed orders | source-verified |
| S Settled | pass | `yield.ts#yieldPotential`/`#harvestedYield` and `crop-valuation.ts#growingCropValueCents` read persisted state; NAV inventory/soil buckets (`scoring.ts#environmentalQualityBreakdown`) | source-verified |
| P Repeatable | pass | Legume/manure credits use once-per-crop-year markers; harvest export capped by pool so a bigger realized yield cannot overdraw | source-verified |

## Complete trace

- **Public tool/action + schema:** read-side `get_nutrient_status`
  (observability.ts:2565), `get_nitrogen_balance` (:2655),
  `get_fertilizer_applications` (observe.ts:650); mutation-side `fertilise_field`
  (stage 3).
- **Registration / availability:** observe tools are phase `'*'`, readOnly;
  `get_nutrient_status` order 1.93, `get_nitrogen_balance` order 1.94.
- **Handler:** `get_nutrient_status` reads `field.soil.nitrogenKgHa`,
  `cropDefinition.nitrogen_reference_lb_ac`, `stand.soilNutrientUptakeKgHa`,
  `nutrientUptakeProfile`, `nitrogenSufficiencyBand`
  (observability.ts:2581-2649) and names `fertilise_field` as enabling tool via
  `validateRegisteredToolReference` (:2618).
- **Engine mutation:** uptake is applied in the agronomy tick
  (`agronomy.ts:1431-1442`): `applyCropNutrientUptake` draws demand distributed
  by `nutrientDemandForGddInterval` over `cropUptakeShapes` beta curves
  (`nutrient-demand.ts#cumulativeBetaUptake` :613, `#betaUptakePeak`), credits
  mineralization and fixation, and debits the soil pool.
- **Scheduler/Night caller:** agronomy system runs in `runTick` canonical order;
  harvest completion settles export via `settleCropNutrientsAtHarvest`
  (crop-nutrients.ts:328-380), which scales removal by realized yield and caps
  extra export at the available pool (:355-380).
- **Persisted state / invariants:** `field.soil.*` pools,
  `stand.soilNutrientUptakeKgHa`, `stand.yieldPotentialPerAcre`,
  `field.cropStand.cumulativeQuality`; invariants validate soil and stand state
  (`assertNonNegative`, `assertHistoryAndGradedLots`).
- **Observation / alert:** `sufficiency.limitingNutrient`, `nitrogenGuidanceHint`,
  `nitrogenStress` readouts (`observability.ts:914-932`).
- **Ledger / NAV settlement:** yield/quality affect lot value at harvest
  settlement; NAV reads growing crop value from persisted stand state
  (`scoring.ts#growingCropValueCents`, FORCED_LIQUIDATION_HAIRCUTS).
- **Exact source symbols:** `engine/crop-nutrients.ts#applyCropNutrientUptake`,
  `#settleCropNutrientsAtHarvest`; `engine/nutrient-demand.ts#cumulativeBetaUptake`,
  `#nutrientDemandForGddInterval`, `#cropUptakeBaseline`;
  `engine/agronomy.ts#createAgronomySystem`; `engine/yield.ts#yieldPotential`,
  `#harvestedYield`; `engine/crop-zones.ts#legumeNCreditForCrop`.

## Cross-checks required by the prompt (source-verified, out of narrow scope)

- `engine/varieties.ts#varietiesForCrop` (:190), `#rankVarieties` (:198) and
  `catalog/seed-populations.ts#seedRateSeedsPerAcre` (:203),
  `#seedPopulationForCrop` (:229) are live and distinct; they gate seed/variety
  choice and population, not `fertilizer-n`, so they do not change this verdict.

## Notes

- The scoped numbers are consistent: corn N reference 148 lb/ac
  (`catalog/data/crops/corn.json:103`) and removal 0.9 lb/bu
  (`nutrient-demand.ts:298`), with uptake baseline 200 bu/ac (:154) below the
  catalog ceiling 220 bu/ac (`corn.json:60`).
- The stage's "effective" claim is formula-level (source-verified); it does not
  assert a measured yield delta without a runtime probe.
