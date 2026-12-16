# Stage 1 — Orientation

Question: does the agent see available machine/labor capacity before placing an order?

## What works

- **source-verified** `engine/observe-views.ts:5304` builds the capacity view from
  `capacityResourcesForState(state)` and `:2104` compares `phaseCapacity(state.clock, ...).fieldHours`
  against `> 0`, so the observation publishes the same phase budget the dispatcher uses.
- **source-verified** `runner/dispatcher.ts:427-430` reports
  `phaseCapacity(session.run.state.clock, capacityResourcesForState(session.run.state, capacityResources))`.
- **source-verified** active order views filter terminal orders and expose bound machine/operator
  ids (`boundMachineIds`/`boundOperatorIds` are used by the activation gate itself).

## Gaps

- Free vs. bound slots per resource (machine, crew, truck) are not published as a single
  before-you-order block; the agent must infer from the order list and the capacity object.

## Fix

- Add `capacitySnapshot: { machinesFree, crewSlotsFree, truckSlotsFree, fieldHours }` to
  `observe-views.ts`, computed once from `phaseCapacity` minus bound holding orders.
