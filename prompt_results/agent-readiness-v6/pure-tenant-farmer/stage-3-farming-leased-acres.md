# Stage 3 - Farming leased acres

Verdict: **Fully functional**.

Goal: order inputs, plant, irrigate, harvest and activate work orders on leased fields through normal agronomy/scheduler paths, with sufficient water rights/leases and no owned-land assumption blocking production.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Field work | `fieldWorkToolEntries` (`src/farmbench/tools/registry/field-work.ts`) plant/spray/fertilise/irrigate/harvest, whole-field and zoned | source-verified |
| Inputs | `order_input` (`inputs.ts:158`) with next-morning delivery gate | source-verified |
| Work orders | `schedulerToolEntries` (`scheduler.ts`), `activate_work_order` (`:384`), `start_work_order` (`:338`) | source-verified |
| Scheduler | `runScheduler`/`createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts`) with capacity from hands/fleet | source-verified |
| Agronomy | `createAgronomySystem` (`src/farmbench/engine/agronomy.ts`) walks every field regardless of tenure | source-verified |
| Irrigation | `checkIrrigationFeasibility` (`src/farmbench/engine/water-rights.ts`) gates on rights/wells, not tenure; `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts`) is the shared order-time gate | source-verified |
| Tenure assumptions | no handler branches on `tenure` for field work; only parcel sale/mortgage paths read it | source-verified |

## Gate Results

All applicable gates pass: a leased field is a first-class field with the same production path.

No findings at this stage.
