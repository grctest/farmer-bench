# Stage 5 — Uptake and export

The agent relies on stage-shaped uptake curves, nitrogen fixation, protein response, and harvest export capped by available soil pools.

## Intended behavior

`lat.md/nutrient-herd-detail.md#Uptake shapes` says `cropUptakeShapes` / `CropUptakeBaseline` drive `applyCropNutrientUptake`. `lat.md/crop-operations.md#Nutrient uptake and settlement` says uptake, protein response and return settle nutrients back into soil; `lat.md/crops.md#Yield and harvest` states harvest nutrient export is capped by the available soil pool so a higher realized yield cannot overdraw it.

## What works now

- **Beta-shaped, GDD-distributed uptake is live.** `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, line 163) uses `cropUptakeBaseline`, `cropUptakeShapes`, `cropNutrientYieldScale`, `nutrientDemandForGddInterval` and `cumulativeBetaUptake` (`src/farmbench/engine/nutrient-demand.ts:326,331,504,470`), applies nitrogen fixation via `cropNitrogenFixationFraction` (`:424`, soybean baseline 0.6), computes Liebig sufficiency, burn factors and `nitrogenFruitSetFactor`, then draws real N/P/K from the soil via `applyNutrientFlux` (`:231-239`). It runs every tick in `src/farmbench/engine/agronomy.ts:655`.
- **Mineralization/denitrification are live per day.** `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:344`) calls `dailyNitrogenMineralizationKgHa` (`:610`) and `dailyDenitrificationLossKgHa` (`:661`) and folds both into the N pools (`:375-415`). Probe: an unfertilized field's soil N rose 52.5 → 522 kg/ha over a bare season, confirming active organic-N mineralization.
- **Harvest export is settled and capped.** `settleCropNutrientsAtHarvest` (`src/farmbench/engine/crop-nutrients.ts:283`) computes removal from realized yield, caps the extra export at `max(0, soil.nitrogenKgHa)` etc. (`:318-331`) and returns the residue fraction to the organic pool (`:337-357`). It is called in the real harvest-completion path at `src/farmbench/engine/crop-completion.ts:755`.
- **Protein response is exposed for malting barley.** `get_malting_n_guidance` (`src/farmbench/tools/registry/observability.ts:1111`) publishes `barleyProteinPctFromNitrogen`'s response surface, the 9–12.5% protein band and timing uplifts (pre 1.0 / side 1.2 / top 1.6). Probe: with 51.6 lb/ac soil N, protein ran 9.32% at 0 lb N to 11.08% at 80 lb N, with a `rateBandLbAc`.

## What is broken or missing now

- **`betaUptakePeak` is dead** (NM-5, Medium). It has no callers (`src/farmbench/engine/nutrient-demand.ts:536`); the agent cannot query when corn N demand peaks, even though `lat.md/nutrient-herd-detail.md#Uptake shapes` names it as the basis for split-N timing.
- **`nitrogenFruitSetFactor` only affects pumpkin/dry bean.** It returns 1 for corn and soybean (`src/farmbench/engine/crop-nutrients.ts:91`), so there is no corn grain-protein response to N — only the malting-barley tool exposes a protein surface. A corn-focused steward has no tool linking N rate to grain quality/price.
- **No agent-visible uptake/sufficiency read-out.** `get_field_status` publishes `cropQuality` and `gddAccrued` but no `soilNutrientUptakeKgHa`, `nutrientQuality` or sufficiency factor; `buildObservation` has no nutrient view (NM-6). The agent cannot observe whether its N program is meeting demand until harvest.
- Probe caveat: when the test season planted corn far outside the optimum window, `yieldPotentialPerAcre` collapsed toward 0 (`PLANTING_SLOPES.corn.optimalDay = 121`, `src/farmbench/engine/timing-curves.ts:33`) and harvest produced a zero-quantity `high moisture` lot. That is a planting-window issue, not a nutrient bug; it does mean a nutrient-only audit must plant in-window to observe any export at all.

## Exact fixes

1. Add a `get_crop_nutrient_status` read-only tool that reports `cropUptakeShapes`, `betaUptakePeak`, `cropUptakeBaseline`, current `soilNutrientUptakeKgHa` and the Liebig sufficiency/burn factors for a field's stand, citing `[[nutrient-herd-detail#Nutrient management and herd detail#Uptake shapes]]` (NM-5, NM-6).
2. Publish a provisional corn grain-protein/N response in `get_corn_mrtn_n_rate_band` analogous to `get_malting_n_guidance`, sourced from `barleyProteinPctFromNitrogen` only if a calibratable corn response is added — otherwise keep it explicitly deferred rather than inventing a coefficient.
3. Include `nutrientQuality` and `soilNutrientUptakeKgHa` in the `get_field_status` crop row so the agent can see sufficiency mid-season.
