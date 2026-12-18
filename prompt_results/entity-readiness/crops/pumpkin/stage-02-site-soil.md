# Stage 2 — Site and soil: best and worst ground

**Verdict: fully functional.** All claims source-verified.

A warm, well-drained, trafficable field is rewarded; waterlogged/crusted/
compacted/stony/acid ground and frost-pocket or hail-swath microclimates are
penalised through the same helpers the agent reads.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Soil texture → field capacity, wilting point, infiltration, conductivity | `engine/soil.ts#fieldCapacityMmForTexture`/`#wiltingPointMmForTexture`/`#infiltrationCapacityMm`/`#hydraulicConductivityMmPerHour` (lat.md/crops.md:15) | source-verified (doc) + source symbol |
| Soil-class yield multiplier read at crop decision | `engine/soil.ts#soilClassYieldMultiplier` (also re-exported in `soil-grading.ts:83`); consumed `engine/crop-completion.ts:834`, `crop-zones.ts:518` | source-verified |
| pH sufficiency factor gates establishment/yield | `engine/soil.ts#phQualityFactor:754`; consumed `agronomy.ts:2019`, `nutrient-demand.ts:772` | source-verified |
| Trafficability gate + reason | `engine/soil.ts#isTrafficable:684`, `#soilTrafficabilityReason:466`; consumed `agronomy.ts:1459`, `coop-system.ts:1040`, `machinery-system.ts:199` | source-verified |
| Compaction / stone state | field `compaction`/`stoneLoad` read in `crop-completion.ts` seedbed/bruise path; `harvest.ts#harvestToInventory:865-879` bruise on stony ground | source-verified |
| Elevation/frost-pocket and per-field rain/hail variation | `engine/weather.ts#frostPocketOffsetForProfile`, `#hailSwathIntensity`, `#hailDamageForField`; `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` | source-verified |
| Agent sees soil/trafficability reasons before committing | `engine/observe-alerts.ts#fieldDecisionProjection`; `observe-views.ts#...soilTrafficabilityReason:2391,3536` and soil-class readout `:3462`; `get_field_status` surfacing (observability.ts:2433-2441,2511-2558) | source-verified |
| Rotation interval 2 penalises a preceding pumpkin | `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS.pumpkin = 2:1694`, `#refinedRotationQualityFactor:643`; `field-history.ts#rotationAcceptance` | source-verified |
| Preceding soybean/alfalfa/cover returns legume N credit + rotation bonus | `engine/crop-zones.ts#legumeNCreditForCrop:1532`, `crop-completion-harvest.ts:842`, `crop-zone-commit.ts:644`; `nutrient-demand.ts#cropNitrogenFixationFraction`; `crop-quality.ts#refinedRotationQualityFactor` +2% legume predecessor | source-verified |
| Bloom-spray apiary/sensitive-neighbour risk visible | `engine/bees.ts#bloomSprayHiveRisk:657`, `tools/work-order-planning.ts#sprayLegalContextWithBuffer`, `community.ts#nearestSensitiveNeighbour`; published `observability.ts:815` `bloomSprayHiveRisk` | source-verified |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `get_field_status` / `get_soil_report` / `get_crop_guide` observe reads; `plant_field`, `spray_field`, `start_work_order` mutation tools. Schemas are provider-visible through `TOOL_REGISTRY`/`exportToolSchemas`; phase gating in `availableToolsForState`. |
| **Reachable** | A fresh `standard`/`realism_v1` opening has fields with soil class, texture, pH, compaction and stone; no hidden prerequisite for the reads. Planting requires a catalog crop id and seed (`registry-work-order-planting.ts`). |
| **Executed** | `createAgronomySystem` (`agronomy.ts`) calls `settleFieldWeatherAndSoil` for local frost/drainage/soil water, and `isTrafficable`/`phQualityFactor`/`soilClassYieldMultiplier` for the stand's daily quality product. `runTick` (`tick.ts#runTick:83-119`) runs agronomy in canonical order and validates invariants. |
| **Effective** | Soil-class × pH × trafficability × compaction/stone multipliers reach `yieldPotential` at planting settlement (`crop-completion.ts:834,1051-1065`) and the daily quality accumulator; frost/hail reach `evaluateCropKillGates` and `pumpkinFrostInjuryPct`. Rotation interval 2 and pathogen/weed pressure reach `refinedRotationQualityFactor`; legume N returns via `legumeNCreditForCrop`. |
| **Observable / recoverable** | `fieldDecisionProjection` and `get_field_status` publish the trafficability reason, soil-class multiplier, frost escape margin (`observability.ts:892-905`) and enabling tools (`install_tile`, `manage_work_windows`, `start_work_order`). A blocked field stays queued rather than being paid and forgotten. |
| **Settled / durable** | Soil state and rotation history persist per field; `field-history.ts#rotationAcceptance` keeps the last four seasons; invariants (`state/invariants.ts#assertStateInvariants`) validate soil/lot bounds. |
| **Repeatable** | Second pumpkin season on the same field reads the persisted history and applies interval-2 pressure; a soybean/alfalfa/cover predecessor returns the documented legume credit. |

No open finding specific to this stage.
