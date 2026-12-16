# Stage 5 - Harvest

Verdict: **Fully functional**.

Goal: harvest creates a real work order, binds field/capacity, requires activation/completion, gates maturity, and mints one unique lot with surviving-fish quantity and grade.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `create_fish_harvest_work_order` (`crop-animal-expansion.ts:515`), `harvest_fish_pond` (`:584`), `get_fish_pond_status` (`:701`) |
| Engine | `createFishHarvestWorkOrder` (`src/farmbench/engine/animal-enterprises.ts:762`), `harvestFishPond` (`:1282`) | source-verified |
| Real operation | `createWorkOrder({operation: 'harvest', fieldId: pond.fieldId, acres: pond.acres, effectData: {kind: 'harvest_crop', cropId: 'fish'}})` (`:780-795`) | source-verified |
| Scheduler | `runScheduler` (`src/farmbench/engine/scheduler/index.ts`) dispatches the order like any harvest; `schedulerToolEntries` exposes activation |
| Work-order gate | `harvestFishPond` refuses without a persisted work order id: `WORK_ORDER_REQUIRED` with enabling tool (`:1304-1310`) | source-verified |
| Maturity/season | pond must be stocked and in season (`POND_NOT_STOCKED`, `OUT_OF_SEASON` with enabling chain tool) (`:1290-1302`) | source-verified |
| Lot | unique fish lot id; quantity from surviving fish; grade from `fishGrade` | source-verified |
| Rejection tool | `WORK_ORDER_REQUIRED` names `harvest_fish_pond`, a registered tool | source-verified |

## Gate results

- Exposed/reachable/executed: pass - the order is a first-class harvest consumed by the scheduler.
- Effective: pass - surviving head/weight and grade derive from pond state.
- Observable: pass - status + notices.
- Settled/durable: pass - the lot enters inventory once.
- Repeatable: pass - restock after harvest.

No findings at this stage.
