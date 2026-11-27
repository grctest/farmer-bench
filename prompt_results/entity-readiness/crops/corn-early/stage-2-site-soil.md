# Stage 2 — Site and soil: best and worst ground (`corn_early`)

**Stage verdict:** Fully functional (technical support). Soil texture/pH/trafficability/compaction/stone/rain/hail variation and rotation memory are read by the live crop path and published before the agent commits. Economic result: not verifiable.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| Texture drives field capacity, wilting point, infiltration, conductivity | source-verified | `engine/soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour` (see `lat.md/crops.md:11`) | Pass |
| Soil class yield multipliers and stone/compaction factors reach potential yield | source-verified | `engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT:61`, `#soilClassYieldMultiplier:79`, `#compactionYieldFactor:125`, `#stoneQualityFactor:162`; consumed `engine/crop-completion.ts:581, 587-596` | Pass |
| `phQualityFactor` gates daily nutrient quality | source-verified | `engine/soil.ts#phQualityFactor:687`; applied `engine/agronomy.ts:1301-1303` | Pass |
| `isTrafficable` / `soilTrafficabilityReason` gate field work and explain blocks | source-verified | `engine/soil.ts#isTrafficable:630`, `#soilTrafficabilityReason:462`; `engine/agronomy.ts:779-793`; `observability.ts:269` | Pass |
| Drainage/waterlogging and per-field hail/frost microclimate vary | source-verified | `engine/weather.ts#fieldWeather:…`, `engine/agronomy-field-weather.ts#frostPocketOffsetForProfile:105`, `engine/spatial/weather-field.ts#hailSwathForDay`; `engine/yield.ts#waterloggingStressFactor:138` | Pass |
| `MULCH_BONUS_CROPS` includes `corn_early`; rotation interval 1 | source-verified | `engine/timing-curves.ts#MULCH_BONUS_CROPS:825-834`; `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:525-541` | Pass |
| Preceding `corn` penalised via continuous-corn factor | source-verified | `engine/yield.ts#consecutiveCornSeasons:46-59`, `#continuousCornYieldFactor:295-309`, `#harvestedYield:75-86`; applied `crop-completion.ts` harvest settlement | Pass |
| Preceding soybean/alfalfa/cover returns legume N credit and rotation quality bonus | source-verified | `engine/crop-zones.ts#legumeNCreditForCrop:981-983`; `engine/crop-quality.ts#rotationWeedPressure:592-613`, `#refinedRotationQualityFactor:330`; `engine/agronomy.ts:1314-1317` | Pass |
| Elevation/frost-pocket data visible to justify seed premium | source-verified | `tools/registry/quotes.ts#get_field_microclimate:843-926`; `get_field_status` soil/drainage rows `observability.ts:256-289`; explicit maturity/frost margin missing (CE-06) | Partial |

## Full trace

**Public tool / action + exact schema.** `get_field_status` (observe, `*`, read-only) accepts `field_ids`/`fieldId` and `include_zones`, limit ≤ 25; emits texture, OM, N/P/K, pH, soilClass, drainage, water-filled pore space, `trafficabilityReason`, stoneLoad, compaction, limeStatus, rain/hail/season precipitation, tile status, erosion, fieldHistory (last 4), tillageSystem (`observability.ts:191-362`). `get_field_microclimate` (observe, read-only) accepts `fieldId`/`field_id` and publishes elevation, frostPocketOffsetC, drydown, hail multiplier and local vs regional weather (`quotes.ts:843-926`, `engine/observe-views.ts:1437-1458`). `set_tillage_system`, `terminate_crop`, `apply_soil_amendment` are the enabling mutations; `plant_field` uses generated closed schema with required `field_id`, `crop`, `seed_units` alternatives (`tools/registry.ts:262-266`).

**Registration / availability predicate.** Registered once in `TOOL_REGISTRY`; `get_*` tools are read-only by name (`registry.ts#toolViewFor:539-557`); no domain prerequisite hides them for a fresh farm. `plant_field` is available in all phases (`field-work.ts:93`).

**Handler.** `getFieldStatus.invoke` maps each field through the soil/stand projection (`observability.ts:221-362`). `createAgronomySystem.run` computes per-tick soil water/temp, trafficability and crop quality (`engine/agronomy.ts:629-1412`).

**Engine mutation.** At planting, `soilClassMultiplier` (`engine/soil-grading.ts:79`), `plantingSeedbedFactor`, `plowPenaltyFactor`, and `establishmentBonus` (with `MULCH_BONUS_CROPS.has(crop.id)` at `crop-completion.ts:566-569`) set stand `yieldPotentialPerAcre` (`:577-603`). At each tick, `nutrientQuality = cropNutrients.nutrientQuality * phQualityFactor(soil.ph)` (`agronomy.ts:1301-1303`) and `managementQuality` folds `refinedRotationQualityFactor` and zoned rotation pressure (`:1314-1319`). At harvest, compaction/stone/lime status are persisted on the lot report (`crop-completion.ts:1231-1236`).

**Scheduler / Night caller.** `createAgronomySystem` is slot `agronomy` in `CANONICAL_SYSTEM_ORDER` (`engine/tick.ts:26-41`), run by `runTick` (`:80`) every phase; night closes the daily quality integral (`phenology.ts#advanceCropStandTick:321-411`).

**Persisted state + invariants.** Soil texture/pH/N/P/K/compaction/stone/lime and field history live on `FieldState`/`SoilState` and are hashed. `assertStateInvariants` (`engine/state/invariants.ts:89`) checks soil and crop-stand bounds on every tick and snapshot read.

**Observation / alert.** `soilTrafficabilityReason` explains a blocked field; `get_field_microclimate` names `get_field_microclimate` as the enabling tool for frost-pocket reads. CE-06: no explicit maturity/frost-escape margin in the status view.

**Ledger / NAV settlement.** Soil class/pH/rotation multipliers change `yieldPotentialPerAcre` and thus lot quantity and value (`crop-completion.ts:1152-1184`). Scoring prices soil N/P/K/compaction/stone via `environmentalQualityBreakdown` (`engine/scoring.ts:813` per `lat.md/scoring.md:19`). Soil class multiplier itself posts no ledger entry.

**Exact source symbols.** `engine/soil.ts#phQualityFactor:687`, `#isTrafficable:630`, `#soilTrafficabilityReason:462`; `engine/soil-grading.ts#soilClassYieldMultiplier:79`; `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:525`, `#rotationWeedPressure:592`; `engine/yield.ts#consecutiveCornSeasons:46`, `#continuousCornYieldFactor:295`; `engine/timing-curves.ts#MULCH_BONUS_CROPS:825`; `tools/registry/observability.ts#getFieldStatus:182`; `tools/registry/quotes.ts#get_field_microclimate:843`.

**Gate assessment.** Exposed/Reachable/Executed/Effective/Observable/Settled/Repeatable: Pass for all applicable gates at source level; repeatability not probed at runtime.
