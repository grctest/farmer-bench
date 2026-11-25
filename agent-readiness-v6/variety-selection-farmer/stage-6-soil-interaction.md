# Stage 6: Soil interaction — variety-selection-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`get_field_status` and `get_soil_report`/`get_soil_status` before planting; `soilClassYieldMultiplier`, `limeStalenessYieldFactor`, `compactionUplift`, `compactionYieldFactor`, `stoneDamageProbability` into establishment, cost, quality and yield; fixed soil-class ceiling kept separate from pH sufficiency.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status`, `get_soil_status`, `get_field_microclimate`, `get_drainage_risk` in `observabilityToolEntries` (`*`); `get_soil_report` in `observeToolEntries` (`*`) | source-verified |
| Provider schema / fallback / aliases | Fallback keys include `fieldId`/`field_id` and zone keys; all are read-only projections | source-verified |
| Dispatcher validation | Read-only reads need only a valid field id; no mutation gate | source-verified |
| Handler | Field-status rows publish `soilClass`, `stoneLoad`, `compaction`, `lime` and soil/water; soil report publishes class, pH and grading factors | source-verified |
| Engine mutation | At stand completion `soilClassYieldMultiplier` scales `annualYieldPotentialPerAcre`; `compactionUplift` increments persisted `field.compaction`; `soilGradingQualityFactor` folds compaction, stone, lime staleness and WFPS into harvest quality | source-verified |
| Scheduler / Night caller | `applyCropWorkOrderCompletion` on work-order completion; Night soil/tillage passes update compaction separately | source-verified |
| Persisted state / invariants | `field.soilCeiling` records class/ceiling; `field.compaction`, stone and lime state persist | source-verified |
| Observation / alert | `buildObservation` publishes soil class, compaction, stone and lime status; no separate soil-stress history view of `soilMemoryYieldFactor` inputs | source-verified |
| Ledger / NAV / scoring | No direct settlement from reads; class/stone/compaction feed yield and grade at harvest, which set cash and NAV | source-verified |

## Positive path

A strong soil class raises the yield ceiling while pH sufficiency is a separate quality channel; a stony field prices root-crop bruise dockage; a compacted field drags quality at harvest.

## Negative / guard path

`compactionUplift` callers pass static `field.soil.saturation` rather than dynamic water-filled pore space, so the wet-ground branch (>0.85) is unreachable for all catalog textures (0.24–0.51); this is recorded under C-59-H1 in the compaction audit and noted here because it changes variety × field fit. `soilGradingQualityFactor` is called with `soilClass: undefined` at harvest, intentionally avoiding a double count with the yield-potential class multiplier.

## Exact source citations

- src/farmbench/tools/registry/observability.ts#observabilityToolEntries#get_field_status#get_soil_status
- src/farmbench/tools/registry/observe.ts#get_soil_report
- src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier#SOIL_CLASS_YIELD_MULT#compactionUplift#compactionYieldFactor#stoneDamageProbability#LIME_STALE_SEASONS#limeStalenessYieldFactor#soilGradingQualityFactor
- src/farmbench/engine/yield.ts#yieldPotential#soilMemoryYieldFactor
- src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion

## Evidence labels

**source-verified** for all traced rows; **historical** for prior leads. No **runtime-probed** claim.

## Stage-specific findings

- No new finding unique to this stage; the unreachable wet-compaction branch is tracked as C-59-H1 in the companion compaction audit.
