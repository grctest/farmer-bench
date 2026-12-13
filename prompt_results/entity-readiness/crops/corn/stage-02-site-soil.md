# Stage 2 - Site and soil

## Verdict

**Fully functional.** Soil class, pH, trafficability, compaction, stone and microclimate are read by the crop decision path, and continuous-corn and legume-rotation effects reach harvest through field history.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `get_field_status` publishes soil, trafficability reason, history and forecast; planting/scouting tools read the same state | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/registry/field-work.ts` | source-verified |
| Soil class | `soilClassMultiplier` enters `yieldPotential` | `src/farmbench/engine/yield.ts#yieldPotential` | source-verified |
| pH | `phQualityFactor(soil.ph)` enters the daily quality product | `src/farmbench/engine/agronomy.ts` | source-verified |
| Trafficability | `isTrafficable`/`soilTrafficabilityReason` gate field work and are published | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `src/farmbench/engine/agronomy.ts` | source-verified |
| Compaction/stone | Soil compaction state and stone state feed root/harvest penalties | `src/farmbench/engine/soil.ts`, `src/farmbench/engine/harvest.ts` (`stoneStatePct`) | source-verified |
| Microclimate | Per-field weather profile, frost-pocket offset and hail swath are settled per field | `src/farmbench/engine/agronomy.ts#settleFieldWeatherAndSoil`, `src/farmbench/engine/weather.ts#fieldWeatherProfileForField` | source-verified |
| Continuous corn | Second year -5%, third -10%, fourth+ -15% from bounded field history | `src/farmbench/engine/yield.ts#continuousCornYieldFactor`, `#consecutiveCornSeasons`, `#continuousCornFactorForHistory` (applied by `#harvestedYield`) | source-verified |
| Rotation credit | A soybean harvest banks its legume N credit in the field's soil for the following crop; field history is read before the current season is appended | `src/farmbench/engine/crop-completion-harvest.ts` (`legumeCreditLbAc`, `applyHarvestFieldChanges`) | source-verified |
| Neighbour/apiary visibility | Spray planning surfaces bloom-spray/hive risk (`bloomSprayHiveRisk`) and neighbour sensitivity is part of siting/observation | `src/farmbench/engine/bees.ts#bloomSprayHiveRisk`, `src/farmbench/engine/community.ts` | source-verified |

## Trace

Ground quality is not a label: soil class scales yield potential, pH scales daily quality, trafficability gates the work order, and microclimate changes the weather the stand actually sees. Rotation is enforced from history rather than from a caller claim: the continuous-corn factor is computed from the recorded sequence before the current season is written, and the soybean N credit is banked in soil, so a corn-after-corn year is genuinely penalized and a corn-after-soybean year genuinely credited.

## Findings

None specific to this stage.
