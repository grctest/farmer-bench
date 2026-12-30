# 01 — Orientation before a scheduling pass

## Question

Does the agent see queued orders, priorities, coverage `cellM` and per-zone progress before a scheduling pass?

## What is exposed

The capability map in `lat.md/scheduler.md#Scheduling loop` and the public `get_observation` / `get_work_orders` tools are the two reads that carry work-order truth.

- `get_observation` returns non-terminal `state.workOrders` entries through the observation builder in `src/farmbench/engine/observe-views.ts` (this is the `WorkOrderObservation` map; `workOrderCoverageSlice` and `zoneWorkOrderSlice` are spread in at the bottom of that map). The probe sees these keys: `acres`, `areaRateAcH`, `automation`, `basePriority`, `bumpCap`, `bumpsRemaining`, `coverageNote`, `createdDay`, `createdTick`, `createdYearIndex`, `daylightLegal`, `domain`, `doneAcres`, `dueDay`, `enterpriseId`, `fieldId`, `id`, `lastProgressHours`, `lastProgressTick`, `machineId`, `nextBumpPriority`, `operation`, `operatorId`, `overdueBumps`, `pausedDay`, `pausedReason`, `pausedYearIndex`, `priority`, `progressPct`, `remainingDistanceKm`, `startedTick`, `status`, `totalDistanceKm`, `zoneProgress`.
  - `priority` is exposed (plus `basePriority`/`overdueBumps`), `zoneProgress` is exposed (`src/farmbench/engine/realism/zone-observation.ts#zoneWorkOrderSlice`), `doneAcres` and `coverageNote` are exposed (`src/farmbench/engine/observe-views.ts#workOrderCoverageSlice` → `src/farmbench/engine/scheduler/work-orders.ts#workOrderCoverageNote`).
  - `cellM` is **not** in the observation entry, and neither are `coverage.doneRuns` or `coverage.maskDetail` (probe: `observationExposesCellM: false`).
- `get_work_orders` (`src/farmbench/tools/registry/observe.ts#get_work_orders`) returns the raw `WorkOrderState` records, whose `coverage` object carries `cellM`, `doneAcres` and `doneRuns` (probe: `rawWorkOrderCoverageKeys: ["cellM","doneAcres","doneRuns"]`), plus `zoneProgress` and `maskDetail` once a masking pass has run. So an agent that wants the resolution must call `get_work_orders`, not `get_observation`.
- The live scheduler routes cap-fallback notes into `state.notices` with code `WORK_ORDER_MASK_FALLBACK` (`src/farmbench/engine/scheduler/index.ts#runScheduler`, the `advanceWorkOrder(..., onNote)` call). The note message embeds `WORK_ORDER_MASK_FALLBACK_NOTE`. `get_notices` reads it (probe: `maskNoticeCount: 1`, `"(161874 cells over cap)"`).
- Terminal orders are filtered out of `get_observation` (`TERMINAL_WORK_ORDER_STATUSES` filter in `observe-views.ts`); a completed cap-fallback order is visible only through `get_work_orders` and retained notices.

## Orientation gaps for an AI agent

1. `get_observation` shows `zoneProgress` and a `coverageNote`, but not `cellM` or `doneRuns`. An agent scanning one observation call cannot tell whether a queued order will run a 1 m or 10 m mask before it activates it, nor how many runs it currently holds.
2. `start_work_order` does not persist a caller `dueDay` (accepted by the schema, silently dropped, no `ignoredArgs` echo) and rejects `priority` at the schema layer, so the queue keys an agent can set before the pass are effectively "created tick" (implicit) and priority via a separate `reorder_work_order` call. This is proved in [02-sort.md](02-sort.md).
3. Before the first `advanceWorkOrder` there is no `maskDetail`, so the cap state is not knowable in advance; it is only discoverable after a masking pass emits the notice.

## Verdict for this stage

**Pass with a minor observability gap.** Priority, status, per-zone progress and a bounded cap explanation are visible through the public surface; `cellM` and `doneRuns` require `get_work_orders` rather than `get_observation`.

## Evidence

- `probes/probe-dispatcher.seed1.ts` → `probes/probe-dispatcher.seed1.out` (sections `orientation`, `startWorkOrderPriorityArg`, `startWorkOrderDueDayArg`).
- Source: `src/farmbench/tools/registry/observe.ts#get_work_orders`, `src/farmbench/engine/observe-views.ts#workOrderCoverageSlice`, `src/farmbench/engine/realism/zone-observation.ts#zoneWorkOrderSlice`, `src/farmbench/engine/scheduler/work-orders.ts#workOrderCoverageNote`.

