# 05 — Schedulable slots: is the machine/truck slot cap enforced?

**Result: partial.** The machine and truck caps are enforced inside dispatch,
but the published `schedulableCrewSlots` helper is dead in the live path and
advertises a slot count the scheduler does not use.

## What is enforced (and how)

- Machine cap: `availableSlotsFor(resources, usedMachines, usedOperators,
  crewSlots)` = `max(0, min(machines - usedMachines, crewSlots - usedOperators))`
  (`src/farmbench/engine/scheduler/capacity.ts#availableSlotsFor`).
  `runScheduler` and `activateOperationWorkOrder` call it.
- Truck cap: `boundTruckSlots(workingOrders, state) >= truckSlots` in the
  active loop and the queued-promotion loop
  (`src/farmbench/engine/scheduler/index.ts`), plus
  `truckDoubleBookingRefusal` in
  `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
  (refuses a second live truck bind with `TRUCK_ALREADY_BOUND`).
- Machine-slot queueing is verified in `probe-02` Part B: 4 queued till
  orders on 1 crew / 10 machines yield 1 active, 3 queued and three
  `CAPACITY_SHORTFALL` notices.

## The published `schedulableCrewSlots` is a dead seam

`src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` is exported
and re-exported through `src/farmbench/public/engine.ts` and
`src/farmbench/public/engine-operations.ts`. Grepping `src/` yields **no
caller**: the only usages are unit tests
(`tests/unit/engine/task-assignments.test.ts`,
`tests/unit/engine/p2-capacity-night-controls.test.ts`).

Its arithmetic also disagrees with live dispatch:

```
schedulableCrewSlots(effectiveCrew, reserve) = max(1, effectiveCrew - 1)  // reserve > 0
crewSlotsAfterReserves(...).slots            = crewHours > 0 ? effectiveCrew : 0
```

`probes/probe-05-schedulable-helper-vs-dispatch.seed1.out` (seed 1 + 2 hired
hands):

- `resources.crew = 3`, reserve = 2.36 h/day
- `schedulableCrewSlots(3, reserve) = 2`
- `crewSlotsAfterReserves.slots = 3`, `dispatchSlots = 3`

So an agent or dashboard that trusts the documented helper
(`lat.md/scheduler.md#Capacity`: "`availableCrewHours` and
`schedulableCrewSlots` convert resources into schedulable slots") will
under-count schedulable operator slots by one on any crewed farm, and the
test that asserts "dispatch cannot bind more operators than
`schedulableCrewSlots`" only holds there because the test itself slices the
machine list to the reported count.

## The binding-truth view is not surfaced

`src/farmbench/engine/scheduler/capacity.ts#capacityTruthView` computes
`dispatchSlots = availableSlotsFor(resources, boundMachineIds(...).length,
boundOperatorIds(...).length, afterReserves.slots)`. Its only live caller is
`capacityWithChoreReserve` (`capacity.ts` line ~814), which reads
`.choreReserveHours` only. `dispatchSlots` and `governingConstraint` are
reported to the UI on equipment cards, but no tool or observation returns the
number the scheduler will bind (F4).

## Evidence classes

`source-verified`, `runtime-probed` (`probe-02`, `probe-03`, `probe-05`),
`test-verified`.
## Post-fix (2026-12-31)

Resolved: `get_action_capacity` now nets `boundOperators` into `schedulableCrew`/`schedulableBindableCrew`, publishes `truckSlots`/`truckSlotsBound`/`truckSlotsFree` and `dispatchSlots`, and distinguishes `phaseCrewHours` from `availableCrewHours`; `schedulableCrewSlots` now matches dispatch. See [README.md](README.md) and [findings-and-fixes.md](findings-and-fixes.md#implementation-status-post-fix-verification-2026-12-31).
