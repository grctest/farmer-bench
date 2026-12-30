# 06 — Dispatch loop

## Scope

Trace `runScheduler`; does the live loop call the sort/preempt/select helpers, and are chosen orders actually settled?

## Contract

`lat.md/scheduler.md#Scheduling loop`: `createSchedulerSystem` wraps `runScheduler`, dispatches queued work at each tick, posts fuel and wear costs, gates crop completion, and enforces qualification/truck-slot/fatigue rules. `lat.md/simulation.md#Tick ordering` describes the four-phase clock.

## Source trace

- `src/farmbench/engine/scheduler/index.ts#runScheduler` (line 662) is invoked by `createSchedulerSystem` (index.ts:2299) which is registered as the `scheduler` TickSystem in `src/farmbench/engine/systems.ts:240`. Every `end_phase`/`end_day` tick runs it.
- Ordering inside `runScheduler`:
  1. Derive capacity once from state (`capacityResourcesForState`, `phaseCapacity`, `resolveOverheadReserveHours`).
  2. At Night, cancel stale paused orders, release stale machines, apply the overdue priority bump (`index.ts:2415-2445`).
  3. Resume weather-paused/operator-paused orders on gates.
  4. Dispatch active orders in `sortWorkOrders` order (index.ts:745).
  5. Loop over queued orders: `selectNextQueuedOrder` (index.ts:1256); on a capacity shortfall call `preemptQueuedOrder` (index.ts:1324) → `preemptForHigherPriority` (index.ts:1716); on success `reserveWorkOrder` + `activateWorkOrder` (index.ts:1432-1433).
  6. Progress each active order via `advanceWorkOrder` (workers/fuel/wear/gate effects), and the wrapper posts ledger costs and emits `WORK_ORDER_COMPLETE`.
- The chosen orders are settled, not cosmetic: the progression loop calls `advanceWorkOrder` and captures `progressed` entries; `createSchedulerSystem` posts fuel and wear entries to the ledger and gates crop completion.

## Evidence (`probe-verified`, seed 1)

Two queued `till` orders, `WO-LOW` priority 0 and `WO-HI` priority 9, one crew/two machines, `runScheduler` ticks (`fieldHours = 4`, `seed = '1'`):

```
t=0 WO-LOW:queued priority=0 progress=0%  WO-HI:active priority=9 progress=0%
t=1 WO-LOW:active progress=0%             WO-HI:complete progress=100%
t=2 WO-LOW:active progress=67%            WO-HI:complete
t=4 WO-LOW:complete progress=100%         WO-HI:complete
```

The higher-priority order is dispatched, completes, and the lower-priority order runs to settlement afterwards.

## What works

- The live loop calls every helper the docs name (`sortWorkOrders`, `selectNextQueuedOrder`, `preemptForHigherPriority` via `preemptQueuedOrder`, `runScheduler`), and chosen orders really progress and complete.
- Settlement is real (ledger fuel/wear, progress, completion effects).

## What is broken or missing

- **The generic activation path does not queue on a busy resource.** `activateOperationWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts`) checks `boundMachineIds(otherOrders).includes(machineId)` → `MACHINE_BUSY` (line 1133) and `boundOperatorIds(otherOrders).includes(operatorId)` → `OPERATOR_BUSY` (line 1147) *before* the capacity-queue branch at line 1159. With one tractor/one operator, `activate_work_order` refuses the second order and leaves it `proposed` (probe below), so the generic work-order path cannot build a queue at all. Domain tools (`plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `apply_lime`) route through `maybeActivateCropWorkOrder` → `activateCropWorkOrderCore` (`src/farmbench/tools/registry-work-orders.ts:2829,2987`) which converts a capacity failure into `queueWorkOrder(order, 'phase_capacity')` and returns `QUEUED`. The two paths disagree.
- **`proposed` orders never dispatch.** Only `active` and `queued` are considered by the loop; an order created with `start_work_order` stays `proposed` until activated. That is by design (the observation surfaces it as an alert), but it means an agent that only calls `start_work_order` will never see arbitration.
- **`runScheduler` does not re-check starvation protection after preemption** (see 07).

Probe (`seed 1`, public tool surface):

```
configure: OK
start1: OK WO-001
start2: OK WO-002
activate1: OK active
activate2: MACHINE_BUSY
obs: WO-001 active priority 0; WO-002 proposed priority 0
```

## Fix

- In `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`, when the specific machine/operator is held by another order and the order is otherwise valid, return `QUEUED` via `queueWorkOrder(order, 'resource_busy')` instead of `MACHINE_BUSY`/`OPERATOR_BUSY` (or at least accept an explicit `queue: true` argument), matching the field-tool path.
- Document in `lat.md/scheduler.md#Scheduling loop` that `proposed` orders need activation and that `activate_work_order` refuses a bound machine rather than queueing (or fix the inconsistency).

Evidence class: `source-verified` + `probe-verified (seed 1)`.
