# Stage 3 - Nutrition

## Verdict

**Fully functional.** `corn_early` has explicit nutrient uptake shapes, baselines and removals that mirror corn; application, uptake, N stress, fruit-set and harvest removal all move the soil pool. No finding specific to this stage.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Reference | Catalog `nitrogen_reference_lb_ac: 150`, no automatic credit | `src/farmbench/catalog/data/crops/corn_early.json` | source-verified |
| Uptake curve | `corn_early` shares corn's beta shapes (`SHARED_CORN_SHAPES`) | `src/farmbench/engine/nutrient-demand.ts#SHAPES` (line 47) | source-verified |
| Uptake baseline | target yield 200 bu/ac, 258 kg/ha N, 112 kg/ha P2O5, 224 kg/ha K2O | `nutrient-demand.ts#UPTAKE_BASELINES` (line 160) | source-verified |
| Removal | 0.9 lb N, 0.4 lb P2O5, 0.3 lb K2O per bushel | `nutrient-demand.ts#NUTRIENT_REMOVALS` (line 303) | source-verified |
| Application | Fertilizer tool adds catalog nutrients to soil | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | source-verified |
| Daily uptake | Agronomy debits N/P/K by stand demand | `src/farmbench/engine/agronomy.ts#applyCropNutrientUptake` | source-verified |
| N stress | N sufficiency -> `nitrogenStressFactor`; tassel fruit set has `nitrogenFruitSetFactor` (corn and corn_early are explicit) | `src/farmbench/engine/crop-nutrients.ts` (lines 100-125, 258-310) | source-verified |
| Harvest removal | Grain removal settles against soil at harvest | `src/farmbench/engine/crop-completion-harvest.ts#settleCropNutrientsAtHarvest` | source-verified |
| Losses | Denitrification and leaching draw the same soil pool | `src/farmbench/engine/soil.ts` | source-verified |

## Trace

The hybrid inherits corn's fertility math by explicit record, not by accident: the shapes, baseline and removal rows name `corn_early`. N stress reduces quality and tassel fruit set, removal debits the pool at harvest, and wet-ground N is exposed to denitrification. The 150 lb/ac catalog reference is a published figure independent of the 195 bu/ac ceiling; the uptake baseline's 200 bu/ac target is a corn-derived shape parameter, not a recommendation, so the lower ceiling does not silently cut the published N reference.

## Findings

None specific to this stage.
