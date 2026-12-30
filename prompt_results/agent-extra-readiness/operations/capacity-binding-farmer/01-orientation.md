# 01 Orientation

**Question:** does the agent see available machine/labor capacity before placing an order?

## What works

- `get_observation` returns a `capacity` slice whose fields are derived from the
  same model as dispatch: `machineSlots`, `crewSlots`, `truckSlots`,
  `windowHours`, `daylightHours`, `fieldHours`, `crewHours`, `machineHours`,
  `truckHours`, `overheadReserveHours`, `phases` (one board per phase),
  `serviceableTrucks`, `totalMachines`, `outOfServiceMachines` and queue depth
  (`active`, `queued`, `paused`).
  Source: `src/farmbench/engine/observe-views.ts` (~7920) and the `capacity` type
  in `src/farmbench/engine/observe.ts` (~3914); `buildObservation` attaches the
  slice (`src/farmbench/engine/observe.ts` ~5603, 6037).
- `get_action_capacity` is registered in the scheduler domain and is callable in
  every phase (`*`): `src/farmbench/tools/registry/scheduler.ts:194`. It reports
  the reserve-adjusted budget (`availableCrewHours`, `schedulableMachines`,
  `schedulableCrew`, `boundMachines`, `bindableCrew`) that dispatch actually
  books.
- The persona's opening prompt instructs the agent to call `get_action_capacity`
  before hiring or committing (`src/farmbench/providers/prompt.ts:158`).

## Evidence from the seed-1 probe

`probes/probe-orientation-capacity.seed1.ts` (seed 1, day 1, morning):

- `get_observation` → `capacity` slice present with 23 keys, including
  `machineSlots: 10`, `crewSlots: 1`, `truckSlots: 1`, 4 `phases` entries.
- `get_action_capacity` → `crew: 1, machines: 10, trucks: 1,
  crewHours: 6, availableCrewHours: 5.66, overheadReserveHours: 1.36,
  schedulableMachines: 10, schedulableCrew: 1, bindableCrew: 1`.
- Observation and the direct `capacityResourcesForState` /
  `phaseCapacity` computation agree (`parity.observationMatchesDerived: true`).

## What is broken or missing

- The observation's `capacity.machineSlots` (10) counts every serviceable
  machine, including tractor-mounted implements and the truck, while
  `crewSlots` is 1. An agent can misread "10 slots" as 10 parallel passes. This
  is documented (`lat.md/scheduler.md#Capacity`) but not explained in the
  observation slice itself.
- A **portion** of the orientation gap is structural: the only readout of *why*
  a specific order did not bind is `get_action_capacity.workOrders` /
  observation work-order `pausedReason`; there is no per-order
  `governingConstraint` in the observation even though
  `capacityTruthView` publishes one (see F5).

## Verdict

**Works with an observability caveat.** `source-verified`, `runtime-probed`,
`docs-verified`.

