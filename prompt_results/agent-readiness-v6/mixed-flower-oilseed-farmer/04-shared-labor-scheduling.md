# 04 — Shared labor and scheduling

## Scope

`runScheduler`, `createLaborSystem`, and normal work orders for both blocks; verify capacity contention, queueing, and that a cut-flower work order cannot silently be bound as a grain harvest or vice versa.

## Context

Seed `--seed 1` (not run); ruleset `standard`; opening `F-001` (two zones), owner plus optional hired crew; horizon 365 days. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Check | Tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alerts | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Shared crew systems | — | standard systems wired in `createStandardSystems` | `createLaborSystem` | daily labor hours, wages accrual, night domain passes | Night tick (`clock.phase === 'night'`) | `state.labour.workers`, daily-hours seam, `flowerCutLabour` | `get_observation` readiness | `postLedgerEntry` wages | `src/farmbench/engine/labor-system.ts#createLaborSystem`, `#dailyLaborCycle` | source-verified |
| Scheduler capacity | `run_scheduler` (read-ish) and tick | scheduler system | `runScheduler` | reserves crew/machine slots from orders | called per tick with capacity resources | `state.workOrders` statuses (`proposed/queued/active/paused_*`) | `get_work_orders`, capacity observation | job costs on completion | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified |
| Work-order binding for flower harvest | `harvest_field` (`fieldId`, `zoneId`/`zones[]`, optional header/machine settings) | `fieldWorkToolEntries`, order 17, phase `*`; no state gate | `createHarvestWorkOrder` → zoned or whole-field | creates `harvest_crop` order with `cropId` and zone list | `applyCropWorkOrderCompletion` → `applyHarvestCompletion` | order `effectData.cropId`; `FIELD_CROP_WORK_PENDING` blocks a second order on same zone | `get_field_status` cut counter; readiness error `CROP_NOT_MATURE` | cut labour ledger | `src/farmbench/tools/registry/field-work.ts#harvest_field`; `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | source-verified |
| Flower readiness gate | `harvest_field` | `createHarvestWorkOrder` | `flowerStandHarvestReady` (stage flowering, cut window, cuts remaining) | none until activation | re-checked at completion before settlement | uses persisted `flowerCutting` counters | `CROP_NOT_MATURE` with `day` for flower stands | none | `src/farmbench/engine/flower-contract.ts#flowerHarvestReady`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | source-verified |
| Grain vs flower cannot cross-bind | `harvest_field` | same tool, per-zone crop id | order effect carries the selected zone's `cropId`; completion looks up that crop | `applyCropWorkOrderCompletion` dispatches by `crop.id` | scheduler | `effectData.cropId` must match stand crop | `CROP_NOT_MATURE`/`NO_CROP` | n/a | `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Flower cut labour | completion | no separate tool; runs in `applyFlowerHarvestCompletion`/zone commit | `postFlowerCutLabour` (requires employed worker + `cut_gloves` PPE) | posts wage liability and hours | completion tick | posting key `cropId:year:cut:scope` (field or field:zone) dedupes | notices `WORKER_NOT_EMPLOYED` / `PPE_REQUIRED` with enabling tools | labor debit / cash or wages payable | `src/farmbench/engine/labor.ts#postFlowerCutLabour`; `src/farmbench/engine/crop-zone-commit.ts` | source-verified |
| Worker performance | `get_labor_performance` / payroll | labor-performance registry | `performanceScore` | computes score from posted hours/output | Night | `workers[].performance` | observation | payroll | `src/farmbench/engine/worker-performance.ts#performanceScore` | source-verified |
| Owner-only path | harvest without operator | allowed when no hired crew; fallback only if crew employed + PPE stocked | `applyFlowerHarvestCompletion` | hires/fires crew affect fallback | n/a | no crew → cash labour fallback | no worker required | labour debit | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (crewEmployed/ownerCrewFallback) | source-verified |

## Findings

- No new finding. Cut-flower and grain work orders are both normal scheduler orders; the per-zone `cropId` and distinct readiness gates (flowering vs mature) prevent a flower order being settled as a grain harvest and vice versa.
- Capacity contention is shared: crew/machine slots come from the same `runScheduler` pass for both blocks; queueing is the ordinary status model.

## Status

- **Fully functional** at source level for shared labour and scheduling.
- Evidence class: `source-verified` only. Runtime probe: not performed.

