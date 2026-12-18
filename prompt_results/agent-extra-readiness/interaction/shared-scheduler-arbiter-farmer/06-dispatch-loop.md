# Stage 6 — Dispatch loop

**Question:** does `runScheduler` call the sort/preempt/select helpers, and are
chosen orders actually settled (real mutation, not a notice)?

## Entry point and tick placement

`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (lines 2282–
2711) returns the system named `scheduler`. `lat.md/simulation.md#Tick ordering`
places it in `CANONICAL_SYSTEM_ORDER` between climate and agronomy (line 21);
`runTick` advances the clock first and passes the just-closed phase as
`completedClock`. The system calls `runScheduler` at lines 2528–2536.

## `runScheduler` trace (`index.ts:655–1580`)

1. Derive resources/reserve once (`capacityResourcesForState`,
   `resolveOverheadReserveHours`, `crewSlotsAfterReserves`, 676–716) so the
   capacity snapshot agrees with `get_action_capacity`.
2. `resumeWeatherPausedOrders` reactivates gated pauses using `sortWorkOrders`
   (717–726, implementation 1695–1972).
3. **Sort active:** `const active = sortWorkOrders(orders.filter(...active))`
   (738–740); build squad last-run map (749–762); produce `dispatchOrder`
   (807–822) — direct `active` when ≤1 squad, otherwise
   `capacity.ts#orderSquadSlotClaims` to give every squad a floor.
4. **Active loop** (824–1205): rejects shared bindings, truck-slot overflow,
   exhausted/unqualified operators, unknown/blocked field, broken machine,
   failed capability verdict, stop-rule breach; then claims slots, apportions
   crew hours, applies fatigue slip and
   `advanceWorkOrder` (1119–1133), commits zones (1139–1183), and posts
   `WORK_ORDER_COMPLETE` / `WORK_ORDER_PAUSED` effects.
5. **Queued loop** (1240–1509): `selectNextQueuedOrder` (1241), field/truck
   gates, `availableSlotsFor`, operator qualification, `preemptQueuedOrder`
   (1309) → `preemptForHigherPriority` (1676), then
   `reserveWorkOrder` → `activateWorkOrder` (1416–1417), seed inventory and
   expense settlement for planting (1440–1504).
6. Reconcile `nextOrders`, apply effects, charge worked operator hours,
   `assertStateInvariants`, return `SchedulerResult` (1512–1579).

`createSchedulerSystem` then, for each progressed order, calls
`recordCompletedWorkOrder` (2540), `postWorkOrderCosts` for fuel/wear
(2556–2577), `applyFieldOperationCompletion` (2616) and
`applyCropWorkOrderCompletion` (2689), with fail-closed settlement via
`failCropSettlement` (2681–2705). Terminal crop catalog faults never turn a
completed order back into `failed` (see `failCropSettlement`, 143–176).

## What works

- All three named helpers are live: `sortWorkOrders` (738, 1734, 1769, 1871),
  `selectNextQueuedOrder` (1241), `preemptForHigherPriority` via
  `preemptQueuedOrder` (1309/1676).
- Chosen orders are **settled**, not merely announced: bindings,
  `progressPct`/coverage, ledger entries, seed inventory, operations log and
  crop completion are all real state mutations.
- Idempotency guards exist at each seam (commit bits, `seedSettled`,
  once-keyed notices, reversal on blocked bale at 2632–2643).

## What is broken / missing for this lens

- When no slot is free, the selected order is left queued and the engine emits
  a `CAPACITY_SHORTFALL` notice with `enablingTool: 'hire_contractor'`
  (1386–1402). That notice is advisory; the order does not progress. This is
  honest, but it means "fair arbitration" can be dominated by a 1-slot fleet —
  an agent must hire or buy capacity for a second enterprise to make progress.
- The winner of selection is not emitted as an effect, so an agent cannot
  directly observe *why* an order was chosen from the dispatch trace; it must
  infer from the `fairness` read (stage 1) and the resulting status change.

## Fix

- Emit a bounded `WORK_ORDER_SELECTED` effect carrying
  `{ orderId, reason: 'priority' | 'starvation' | 'enterprise-age' }` from the
  queued loop so the arbitration decision is auditable in the session trace.
- Document the `CAPACITY_SHORTFALL` path in `lat.md/scheduler.md#Capacity` as
  the point where fairness yields to fleet size, with the priced remedy
  (`hire_contractor`) already named by the notice.
