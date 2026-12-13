# Stage 2 - Site and soil

## Verdict

**Fully functional.** Soil class, pH, trafficability, compaction/stone and microclimate are read by the crop path, `corn_early` earns the mulch credit, and continuous-corn and legume rotation effects use the same history authority as corn.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Soil class / pH / trafficability | `soilClassMultiplier` in yield potential; `phQualityFactor` in daily quality; `isTrafficable`/`soilTrafficabilityReason` gate work and are published | `src/farmbench/engine/yield.ts#yieldPotential`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/soil.ts` | source-verified |
| Mulch credit | `MULCH_BONUS_CROPS` contains `corn_early` | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` | source-verified |
| Rotation penalty | `consecutiveCornSeasons` treats `corn` and `corn_early` as the same crop sequence; second year -5%, third -10%, fourth+ -15% | `src/farmbench/engine/yield.ts#consecutiveCornSeasons`, `#continuousCornYieldFactor` | source-verified |
| Legume credit | A soybean harvest banks its N credit in soil for the next crop | `src/farmbench/engine/crop-completion-harvest.ts` (`legumeCreditLbAc`) | source-verified |
| Microclimate | Per-field weather profile, frost-pocket offset and hail swath are settled per field; the frost escape the hybrid sells is therefore field-dependent | `src/farmbench/engine/agronomy.ts#settleFieldWeatherAndSoil`, `src/farmbench/engine/weather.ts#fieldWeatherProfileForField` | source-verified |
| Visibility | Field status publishes soil, trafficability reason, stage, stress, forecast and predicted flowering, so the agent can compare a warm low-risk field against a frost pocket | `src/farmbench/engine/observe-views.ts` | source-verified |

## Trace

Ground quality is shared with corn because it is the same species and the same soil engine; the continuous-corn sequence deliberately spans both ids, so planting `corn_early` after `corn` is still a corn-after-corn penalty. The hybrid-specific angle is frost exposure: the per-field microclimate is applied, and the earlier maturity (1,250 GDD) matters most on frost-prone fields - the agent can see the field's weather profile and predicted flowering, but the actual benefit is a run-time weather outcome.

## Findings

None specific to this stage.
