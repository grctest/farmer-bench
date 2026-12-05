# 5. Uptake and export — Fully functional (source-verified; runtime not re-probed)

Seed/ruleset/horizon: not re-probed / single / 365d. Source-verified.

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| harvest_field `*` | field-work:599 | createHarvestWorkOrder→applyCropWorkOrderCompletion:1617→applyHarvestCompletion | settleCropNutrientsAtHarvest (crop-nutrients:331) | scheduler completion; agronomy tick applyCropNutrientUptake:1323 | soil pools after export/residue return | nutrient status, lot grade | lot value/inventory | engine/crop-nutrients.ts#applyCropNutrientUptake:192 #settleCropNutrientsAtHarvest:331; engine/crop-completion.ts:1463, crop-completion-harvest.ts:603 | source-verified | pass |
| beta uptake | — | cropUptakeShapes (nutrient-demand:407), cumulativeBetaUptake:617, betaUptakePeak:683, nutrientDemandForGddInterval:678 | daily draw limited by GDD interval, Liebig min, burn factors | createAgronomySystem:1151 per tick | soil pools debited capped at pool (crop-nutrients OM mineralization cap, lat crop-operations:25) | sufficiency reads | none direct | engine/nutrient-demand.ts#cropUptakeShapes:407 #cumulativeBetaUptake:617 #betaUptakePeak:683 | source-verified | pass |

Export capped: boundedExport = min(extraExport, soil pool) per nutrient (crop-nutrients:372-385); unknown profile throws (343-345) rather than zero. Legume fixation: alfalfa fixation fraction reduces exported N (346-351); soybean fixation in demand baseline (lat nutrient-herd-detail:17). Same persisted pools reach observations (get_nutrient_status) and sale quality (protein: barleyProteinPctFromNitrogen, lat crop-operations:25). Mass balance: soil.ts#nutrientMassBalance reconciles (lat crops#Soil). No double ledger found.
