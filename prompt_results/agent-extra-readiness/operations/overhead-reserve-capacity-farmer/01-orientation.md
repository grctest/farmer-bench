# 01 — Orientation: can the agent see capacity before ordering?

**Result: works.** `get_action_capacity` is exposed in every phase and reports
the crew, machine and truck counts plus the overhead reserve before any order
is placed.

## What the agent sees first

On a fresh `--seed 1` session at day 1 morning, `get_action_capacity`
(`src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, order 9,
`phase: '*'`) returns:

- `crew: 1`, `effectiveCrew: 1`, `bindableCrew: 1`, `schedulableCrew: 1`
- `machines: 10`, `boundMachines: 0`, `schedulableMachines: 10`
- `trucks: 1`
- `windowHours: 6`, `crewHours: 6`
- `overheadReserveHours: 1.36`, `overheadReserveHoursPerDay: 1.36`
- `availableCrewHours: 5.66`

See `probes/probe-01-orientation-and-reserve.seed1.out`.

## Live caller chain

- Tool: `get_action_capacity` in
  `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`.
- It calls `capacityResourcesForState`
  (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`),
  `phaseCapacity`, `resolveOverheadReserveHours`,
  `crewSlotsAfterReserves`, `ownerHoursForState`, `parlorHoursForState` and
  `overheadReserveHoursForState`.
- The same derivation feeds `createSchedulerSystem` →
  `runScheduler` (`src/farmbench/engine/scheduler/index.ts#runScheduler`,
  lines ~715–726), so the report is not a parallel calculation.
- The observation slice also publishes `capacity` with
  `machineSlots/crewSlots/truckSlots/truckSlotsBound/truckSlotsFree`
  (`src/farmbench/engine/observe-views.ts`, `capacity` around line 7929).

## What is missing at orientation

- `schedulableCrew` is the raw crew count after the reserve, not free slots
  after bound operators (finding F1, see [02-capacity-report.md](02-capacity-report.md)).
- No `truckSlotsFree`/`truckSlotsBound` in the tool readout even though the
  observation computes them (F2).
- The tool description promises "capacity after overhead, standing-duty,
  milking and enabled one-off chore reserves", but the `crewHours` field is
  pre-reserve (`capacity.crewHours - milkingHoursReserved`); the reserve only
  appears in `availableCrewHours` (F5).

## Evidence classes

`source-verified` (tool + capacity derivation), `runtime-probed`
(`probe-01`), `docs-verified` (`lat.md/scheduler.md#Capacity`).