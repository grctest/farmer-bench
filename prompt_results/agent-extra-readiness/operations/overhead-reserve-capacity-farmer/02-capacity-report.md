# 02 — Capacity report vs what the scheduler can bind

**Result: partial.** The tool reports the resource counts and the reserve
correctly, but the reported crew and truck slots are not netted against the
bindings the scheduler is already holding.

## What the report says

`get_action_capacity` returns
(`src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`):

- `schedulableCrew: crewAfterReserve.slots` — the full crew count whenever
  productive crew hours remain (`crewSlotsAfterReserves` returns
  `slots = crewHours > 0 ? effectiveCrew : 0`).
- `schedulableMachines: resources.machines - boundMachines.size` — this one
  **is** netted for machines (a `Set` of distinct `machineId`s over
  `reserved`/`active`/`paused_*` orders).
- `trucks: resources.trucks` — the fleet count, never netted.
- No `dispatchSlots` / `truckSlotsFree` field.

## What dispatch actually binds

`runScheduler` (`src/farmbench/engine/scheduler/index.ts#runScheduler`):

- `crewAfterReserve = crewSlotsAfterReserves(...)`, `bookingCrewSlots =
  crewAfterReserve.slots`.
- `remainingSlots = availableSlotsFor(effectiveResources,
  usedMachineIds.size, usedOperatorIds.size, bookingCrewSlots)` — the shared
  formula in `src/farmbench/engine/scheduler/capacity.ts#availableSlotsFor`.
- Truck cap: `boundTruckSlots(workingOrders, state) >= truckSlots` keeps a
  truck order queued; `boundTruckSlots` lives in
  `src/farmbench/engine/scheduler/index.ts#boundTruckSlots`.

So the machine count matches, but the operator slot count and the truck slot
count are overstated by the number already bound.

## Probe evidence

`probes/probe-02-overload-and-net.seed1.out`, Part A:

- after activating `WO-001` on `row_crop_tractor_150` + `W-owner`:
  - `get_action_capacity.schedulableCrew = 1`
  - `capacityTruthView.dispatchSlots = 0`
- `get_action_capacity.schedulableMachines = 9` matches the bound count.

`probes/probe-03-truck-slots.seed1.out`:

- one `grain_truck_25t` bound to a live haul order:
  - `get_action_capacity.trucks = 1`
  - observation `truckSlots / truckSlotsBound / truckSlotsFree = 1 / 1 / 0`
  - a second queued haul order is held queued by dispatch.

## Impact for an AI agent

An agent that reads `schedulableCrew` will believe it can bind another hand
when no operator slot exists; it will retry activation, get `OPERATOR_BUSY` or
a `phase_capacity` queue, and waste a phase. After ordering a haul the same
agent still sees `trucks: 1` and will schedule a second haul that cannot
dispatch until the first clears.

## Fix

See findings F1 and F2 in [findings-and-fixes.md](findings-and-fixes.md):
compute `usedOperators = boundOperatorIds(state.workOrders).length` and
`truckSlotsBound = boundTruckSlots(state.workOrders, state)` in the
`schedulerToolEntries` `get_action_capacity` invoke and publish
`schedulableCrew = max(0, crewAfterReserve.slots - usedOperators)`,
`truckSlotsBound`, `truckSlotsFree`, and `dispatchSlots` via the shared
`availableSlotsFor` formula.

## Evidence classes

`source-verified`, `runtime-probed` (`probe-02`, `probe-03`).
## Post-fix (2026-12-31)

Resolved: `get_action_capacity` now nets `boundOperators` into `schedulableCrew`/`schedulableBindableCrew`, publishes `truckSlots`/`truckSlotsBound`/`truckSlotsFree` and `dispatchSlots`, and distinguishes `phaseCrewHours` from `availableCrewHours`; `schedulableCrewSlots` now matches dispatch. See [README.md](README.md) and [findings-and-fixes.md](findings-and-fixes.md#implementation-status-post-fix-verification-2026-12-31).
