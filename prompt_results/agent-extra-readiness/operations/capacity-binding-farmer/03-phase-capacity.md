# Stage 3 — Phase capacity: is `phaseCapacity` the applied per-phase limit?

**Verdict: WORKS (enforced, not merely computed).**

## Works

`src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` (`:457-504`) validates resources,
derives `windowHours` from `phaseWindow`, `fieldHours` from the daylight overlap (or night-lights
overtime), and `crewHours = windowHours × ((crew-1) × workerFactor + fatigue)`,
`machineHours = windowHours × machines`, `truckHours = windowHours × trucks`.

Live enforcement chains:

1. **Dispatch.** `scheduler/index.ts#createSchedulerSystem` (`:2282`) computes `capacity =
   phaseCapacity(completedClock, resources)` at `:2306` and passes `capacity.fieldHours` into
   `runScheduler` at `:2528-2536`. Inside `runScheduler`,
   `crewSlotsAfterReserves(state, phaseCapacity(completedClock, effectiveResources), ...)`
   (`:709-716`) produces `crewHoursBudget` and `bookingCrewSlots`, which bound `availableSlots`
   (`:782-788`) and `remainingCrewHours` (`:803`). An order that cannot get a slot stays queued
   with `CAPACITY_SHORTFALL` and `hire_contractor` hint (`:1378-1403`). Truck slots are bounded at
   `:798-799`. This is the "phase limit applied to orders" the docs describe
   (`lat.md/scheduler.md#Scheduling loop`).
2. **Activation.** `tools/registry-work-order-activation.ts#activateOperationWorkOrder` derives
   `schedulableCrew` from `crewSlotsAfterReserves(state, phaseCapacity(...), ...)`
   (`:1006-1016`) and queues when busy/saturated (`:1042-1062`). The explicit zero-budget guard
   (`:1039-1045`) prevents a zero productive-hours reserve from queueing every order — consistent
   with the caveat in `lat.md/scheduler.md#Crew capacity caveat`.
3. **Tool/readout.** `tools/registry/scheduler.ts#get_action_capacity` calls `phaseCapacity` at
   `:213`; `engine/herd-work.ts:216` and `tools/registry/animal-care.ts:489` use it for herd chore
   hours.

## Broken / missing for an AI agent

- The phase limit is enforced, but its *result* is not fully observable per order: no tool
  publishes `dispatchSlots` or a per-phase "why this order was held" label
  (`capacityTruthView` is unwired to tools — F3). An agent that sees `CAPACITY_SHORTFALL` must
  infer the binding constraint from gross numbers.
- Dispatcher `createSession` calls `phaseCapacity` at `dispatcher.ts:427-430` and discards the
  value; the session-level capacity snapshot is inert (no agent-visible preview).

## Fix

Expose `capacityTruthView(state, catalog, orderReadout)` from a tool (e.g. add
`orderId`-keyed `governingConstraint` and `dispatchSlots` to `get_action_capacity`), so the phase
limit is visible as an applied decision rather than only as an input to a hidden calculation.
