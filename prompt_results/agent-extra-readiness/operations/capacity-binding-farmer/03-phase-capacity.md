# Stage 3 — Phase capacity

Question: is `phaseCapacity` the actual per-phase limit applied to orders?

## What works

- **source-verified** `capacity.ts#phaseCapacity` (capacity.ts:457-504) converts the phase
  window and daylight into `fieldHours`, `crewHours`, `machineHours` and `truckHours`; Night is
  zero unless `nightLights` is set.
- **source-verified** activation enforces it: `registry-work-order-activation.ts:1019` computes
  `phaseCapacity(gatedState.clock, effectiveResources)` and
  `crewSlotsAfterReserves(...)`, then queues the order when bound machines or operators reach
  the slots (activation.ts:1040-1065, `queueWorkOrder(order, 'phase_capacity')` returning
  `OK` with `queuedReason: 'phase_capacity'` and `enablingTool: 'end_phase'`).
- **source-verified** the scheduler tick uses the same function for dispatch budgeting
  (`scheduler/index.ts:711,2310`), and the herd path at `herd-work.ts:216`.

## Gaps

- The dispatcher's tool-level capacity view (`dispatcher.ts:427`) is advisory; the binding
  check happens later inside activation. A caller passing an explicit `capacityResources`
  context can therefore see one budget and be bound against another (the activation path
  re-derives with `capacityResourcesForState`).

## Fix

- Pass the same resolved `CapacityResources` from the dispatcher into
  `activateOperationWorkOrder` so the preview and the gate cannot disagree.
