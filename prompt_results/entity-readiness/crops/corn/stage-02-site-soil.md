# Stage 2 - Site and soil: best and worst ground

Scenario: seed `corn-audit-01`, ruleset `realism_v1`, standard/full, opening
`buildStartingState` (F-001, 40 ac, class-B loam pH 6.5), horizon 365 days.
No runtime probe was authorized: **not re-probed**.

## Verdict: Partially functional

Ground quality is real and reaches both planting paths: soil-class yield
multipliers, pH quality, trafficability, compaction, frost pocket and hail
swath all have live readers. Rotation memory is implemented but cannot fire in
the shipped opening (no prior field history), and the zoned harvest path skips
the soil-grading/lime settlement the whole-field path applies (FB-CORN-01).
Corn's frost identity is asymmetric with `corn_early` (FB-CORN-04).

## Evidence matrix

| # | Claim | Evidence class | Basis |
|---|---|---|---|
| 1 | Soil-class yield multipliers A+ 1.0, A 0.97, B+ 0.92, B 0.85, C 0.72 | committed-artifact + source-verified | `catalog/data/realism/grading.json`; `engine/soil-grading.ts#soilClassYieldMultiplier` |
| 2 | Soil class multiplies the stand's yield potential at planting | source-verified | `engine/crop-completion.ts` (`applyPlantCompletion` -> `yieldPotential`), `engine/crop-zones.ts#plantZone` |
| 3 | `phQualityFactor` is applied to every corn tick's nutrient quality | source-verified | `engine/agronomy.ts` (`nutrientQuality: cropNutrients.nutrientQuality * phQualityFactor(...)`) |
| 4 | pH optimum band and the 0.7 floor | source-verified | `engine/soil.ts#phQualityFactor`, `#PH_OPTIMAL_BAND` |
| 5 | Trafficability is frozen (<2 C) or saturated (water fraction/WFPS) and gates planting and harvest | source-verified | `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `tools/registry-work-order-planting.ts`; `tools/registry-work-order-harvest.ts` |
| 6 | The reason string is published in `get_field_status` | source-verified | `tools/registry/observability.ts` (`trafficabilityReason`) |
7 | Compaction reduces physical quality (up to 20% at full compaction) | source-verified | `engine/agronomy.ts` (`physicalQualityRaw`), `engine/crop-completion.ts` (`compactionAfterPass`) |
| 8 | Frost pocket offset enters the kill gate through `frostPocketOffsetForProfile` | source-verified | `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `engine/weather.ts#frostPocketOffsetForProfile`, `engine/crop-kill-gates.ts#evaluateCropKillGates` |
| 9 | Per-field hail swath is seeded from field geometry and microclimate | source-verified | `engine/weather.ts#hailSwathIntensity`, `#hailDamageForField`; consumed in `engine/agronomy.ts` |
| 10 | Continuous corn applies 5%/10%/15% for 2nd/3rd/4th+ corn seasons | source-verified | `engine/yield.ts#CONTINUOUS_CORN_YIELD_PENALTY_PCT`, `#continuousCornYieldFactor`, `#consecutiveCornSeasons`, `#harvestedYield` |
| 11 | The opening state has no prior field history, so the continuous-corn factor is exactly 1 on the first season | source-verified | `engine/scenario.ts#buildStartingState` (no `fieldHistory` seeded) |
| 12 | A preceding soybean harvest banks 40 lb/ac N credit; alfalfa/cover N credits are catalog-backed | source-verified + committed-artifact | `engine/crop-completion-harvest.ts`; `engine/crop-zone-commit.ts`; `catalog/data/crops/soybean.json`; `engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` |
| 13 | Rotation quality grants a +2% legume-predecessor credit (except canola) and charges consecutive-crop penalties | source-verified | `engine/crop-quality.ts#refinedRotationQualityFactor`, `#ROTATION_INTERVAL_YEARS` |
| 14 | Sensitive-neighbour drift risk is priced at spray time; a downwind apiary is not part of that read | source-interface-verified | `engine/community.ts#driftComplaintRisk`, `#nearestSensitiveNeighbour`; `tools/registry/community.ts` `get_drift_risk` |
| 15 | Corn is absent from `FROST_CROP_HARDINESS_C` while `corn_early` is +2 C | source-verified | `engine/weather.ts#FROST_CROP_HARDINESS_C` |
| 16 | Corn is absent from the stone-sensitive settlement sets | source-verified | `engine/soil-grading.ts#isStoneSensitiveCrop`, `#STONE_SENSITIVE_CROPS`, `#SMALL_GRAIN_STONE_SENSITIVE_CROPS` |
| 17 | Runtime soil/ground behaviour | runtime-probed: **none** | not re-probed |

## Complete trace

| Trace element | Record |
|---|---|
| Public tool / action and exact schema | `get_field_status` (observe 1.5, `*`); `get_soil_report` (observe 20); `soil_test` (field_work); `plant_field`; `harvest_field`; `set_tillage_system`; `get_erosion_status`; `get_nutrient_status`. |
| Registration / availability predicate | All assembled in `TOOL_REGISTRY`; planting and harvest are `field_work`; trafficability is checked inside the handlers, not as a tool predicate. |
| Handler | `observability.ts` field-status entry; `registry-work-order-planting.ts#createPlantingWorkOrder`; `registry-work-order-harvest.ts#createHarvestWorkOrder`; `crop-operations.ts#applyFieldOperationCompletion`. |
| Engine mutation | `field.trafficable`, `field.compaction`, `field.residueKgHa`, `field.soil`, `field.phosphorusStratification`, `field.erosionLossKgHa`, `field.cropStand.yieldPotentialPerAcre`. |
| Scheduler / Night caller | `engine/agronomy.ts#createAgronomySystem` (per tick), `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (Night erosion, tile, runoff), `scheduler/index.ts#createSchedulerSystem`. |
| Persisted state / invariants | `FieldState.soil` (`SoilState`), `compaction`, `stoneLoad`, `drainage`, `microclimate`, `fieldHistory`; invariants `assertSoils`, `assertCropStands`, `assertStorageAssignments`. |
| Observation / alert | `get_field_status`: `soil`, `soilClass`, `trafficable`, `trafficabilityReason`, `compaction`, `stoneLoad`, `waterFilledPoreSpace`, `predictedMaturityDay`, `frostEscapeMarginDays`, `frostRisk`; `get_drift_risk` for neighbours. |
| Ledger / NAV settlement | Soil-class/pH/compaction act as yield multipliers through the harvested lot and `scoreFarmRun`; lime and tillage post ledger entries in `applyFieldOperationCompletion`. |
| Exact source symbol | `engine/soil.ts#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason`; `engine/soil-grading.ts#soilClassYieldMultiplier`, `#soilGradingQualityFactor`, `#limeStaleStatus`; `engine/yield.ts#continuousCornYieldFactor`, `#consecutiveCornSeasons`; `engine/weather.ts#FROST_CROP_HARDINESS_C`, `#frostPocketOffsetForProfile`; `engine/crop-quality.ts#refinedRotationQualityFactor`. |
| Evidence class | source-verified + committed-artifact; runtime **not re-probed**. |

## Findings

- **FB-CORN-04 (High)** - `FROST_CROP_HARDINESS_C` has `corn_early: 2` but no
  `corn`, so `frostHardinessForCrop('corn')` returns the 0 C default and
  `isFrostTenderCrop('corn')` is false. Consequences: the planting frost gate
  (`water-rights.ts#frostPlantingGate` via `FROST_TENDER_CROPS`) and the harvest
  frost grade gate (`weather.ts#frostHarvestGate`) silently skip corn, while
  `corn_early` gets both. A mature corn stand is also exempt from the kill gate,
  so a hard pre-harvest freeze has no grade or cash consequence on corn.
- **FB-CORN-01 (High)** - the zoned harvest settlement
  (`engine/crop-zone-commit.ts#settleZonedHarvest` -> `crop-zones.ts#harvestZone`)
  omits the whole-field `soilGradingQualityFactor`/lime-staleness leg (and the
  worker-skill and pest value legs) that `crop-completion-harvest.ts#applyHarvestCompletion`
  applies. See stage 9 for the full divergence list.
- **FB-CORN-21 (Low)** - spray drift risk reads neighbours only
  (`community.ts#driftComplaintRisk`), not downwind apiaries, although a
  bloom insecticide beside foraging colonies is priced later at harvest
  (`crop-completion-harvest.ts#harvestBeeHazardFactor`). There is also no burn
  operation in `WORK_ORDER_OPERATIONS`, so a burn-adjacent apiary has no
  mechanic at all.

Rotation memory is source-correct but not exercisable in the 365-day opening:
`buildStartingState` seeds no history, so `consecutiveCornSeasons` is 1 and the
5-15% ceiling penalty only appears on a 730-day run or a save with history.
