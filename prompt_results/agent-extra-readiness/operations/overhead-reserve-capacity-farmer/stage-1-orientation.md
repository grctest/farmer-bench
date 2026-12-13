# Stage 1 - Orientation

The agent's capacity view is the `get_action_capacity` tool (`src/farmbench/tools/registry/scheduler.ts:192`), available every phase (`phase: '*'`), plus work-order state in `get_observation`.

## What the agent sees

`get_action_capacity` returns (`registry/scheduler.ts:262-340`):

- `windowHours`, `crewHours` (window crew hours minus milking), `milkingHoursReserved`, `dutyHoursReserved`, `choreHoursReserved`/`choreReservationEnabled`.
- `overheadReserveHours` (phase-resolved) and `overheadReserveHoursPerDay` (`overheadReserveHoursForState`).
- `availableCrewHours` (after roster, overhead reserve and parlor - `crewAfterReserve.crewHours`) and `schedulableCrew` (`crewAfterReserve.slots`).
- Owner hour readout (`ownerHoursForState`), `crew`/`effectiveCrew`, `machines`, `trucks`, `boundMachines`, `schedulableMachines`.
- Queue depth and paused-order detail (`queued`, `active`, `pausedWeather`, `pausedOrders` with `predictedClearTick`), plus resume telemetry and owner status.

## What works

The agent can see the reserve, the reserve-adjusted hours and the crew-slot figure before placing orders, and the same `resolveOverheadReserveHours` function feeds dispatch ([stage 3](stage-3-reserve-derivation.md)).

## What is missing

- No `trucksInUse` / `truckSlotsFree` and no operator-adjusted free crew; `schedulableCrew` is the raw crew bound. The agent cannot see the binding limit for truck operations or for a second order when the only hand is already bound - finding F1.
