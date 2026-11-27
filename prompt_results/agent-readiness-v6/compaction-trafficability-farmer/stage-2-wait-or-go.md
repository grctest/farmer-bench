# Stage 2: Wait-or-go — compaction-trafficability-farmer

## Stage verdict

Not functional for soil-driven refusal (source-verified)

## Scope

`plant_field` and `harvest_field` (`*`, mutations blocked during non-interactive Night), `spray_field` (`M/A/E`), `start_work_order` (`M/A/E`): default refusal/pause on untrafficable ground, explicit `trafficOverride:true`, mud wear/fuel, and `activate_work_order`/resume recovery.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `plant_field`/`harvest_field` in `fieldWorkToolEntries` (`*`), `spray_field` (`M/A/E`), `start_work_order`/`activate_work_order` in `schedulerToolEntries` (`M/A/E`) | source-verified |
| Provider schema / fallback / aliases | `trafficOverride` present in closed schemas; `machine_id`/`operator` activation keys admitted | source-verified |
| Dispatcher validation | Night mutation refusal; closed required alternatives for plant/harvest | source-verified |
| Handler | `createPlantingWorkOrder` checks `!field.trafficable && !trafficOverride`; `createOperationWorkOrder` applies the same flag to spray/harvest via `workWindowGate` | source-verified |
| Engine mutation | `runScheduler` pauses non-overridden orders on `!field.trafficable`; override posts extra mud wear/fuel through machinery helpers | source-verified |
| Scheduler / Night caller | `runScheduler` at lines 525/678/991/1048 reads the same static flag; no Night pass sets it from soil | source-verified |
| Persisted state / invariants | `field.trafficable` persists as `true` from creation; work-order pause/resume states persist | source-verified |
| Observation / alert | Work-window alerts can say `TRAFFICABILITY`, but the field flag never becomes false from wetness | source-verified |
| Ledger / NAV / scoring | Override mud cost posts once when the path is actually reached | source-verified |

## Positive path

A field explicitly marked untrafficable (external state) is refused by default, and `trafficOverride:true` books the work with priced extra mud wear/fuel.

## Negative / guard path

**H-59-1:** no in-engine path recomputes `field.trafficable` from soil water/frozen state, so a wet spell does not produce refusal or pause; the override path is effectively unreachable from weather. Operations that are otherwise gated by `isTrafficable(field.soil)` are limited to the agronomy tile-reopen branch.

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries#plant_field#harvest_field#spray_field
- src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries#start_work_order#activate_work_order
- src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder
- src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder
- src/farmbench/engine/work-windows.ts#workWindowGate
- src/farmbench/engine/scheduler/index.ts#runScheduler
- src/farmbench/engine/scenario.ts
- src/farmbench/engine/soil.ts#isTrafficable

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **H-59-1 (High)** — soil-driven wait-or-go is dead because the gate flag is static.
