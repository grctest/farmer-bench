# Stage 5: Compaction pricing — compaction-trafficability-farmer

## Stage verdict

Not functional for wet-ground uplift (source-verified)

## Scope

`compactionUplift` from implement weight, tyre pressure, traffic lane and wetness into persisted compaction; `compactionYieldFactor` into quality; state increment versus cost distinction.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `plant_field`, `start_work_order operation=till`, `configure_machine` registered; no direct compaction tool | source-verified |
| Provider schema / fallback / aliases | `implementWeightKg`, `tyrePressureKpa`, `trafficLaneId` admitted by closed schemas | source-verified |
| Dispatcher validation | Handler validates weight `0..20000` kg and tyre pressure `40..300` kPa | source-verified |
| Handler | Planting/tillage book the physics into `effectData`/machine fallback | source-verified |
| Engine mutation | `compactionUplift` increments `field.compaction` in `applyCropWorkOrderCompletion` and `applyFieldOperationCompletion`; `compactionYieldFactor` multiplies harvest quality | source-verified |
| Scheduler / Night caller | Both completion paths run on work-order completion/Night | source-verified |
| Persisted state / invariants | `field.compaction` persists; graded quality uses persisted compaction | source-verified |
| Observation / alert | `get_field_status` publishes `compaction`; no live wetness-adjusted uplift readout | source-verified |
| Ledger / NAV / scoring | `compactionUplift` is a state increment, not a price; costs come only from operation/fuel/wear settlement | source-verified |

## Positive path

A heavy, high-pressure implement on a confined traffic lane produces a bounded compaction increment that drags quality at harvest.

## Negative / guard path

**H-59-2:** both callers pass `saturation: field.soil.saturation` (static texture value 0.24–0.51) and omit the `waterFilledPoreSpace` parameter, so `compactionUplift`'s `wetness > 0.85` branch is unreachable; the explicit `field.soil.saturation > 0.85 ? 0.15 : 0` increments in both completion paths are also unreachable. Waiting out a wet spell cannot avoid a wet-pass compaction penalty that never occurs.

## Exact source citations

- src/farmbench/engine/soil-grading.ts#compactionUplift#compactionYieldFactor#soilGradingQualityFactor
- src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion
- src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion
- src/farmbench/engine/soil.ts#waterFilledPoreSpace#SoilState#createSoil
- src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **H-59-2 (High)** — wet-ground compaction uplift is unreachable from both production callers.
