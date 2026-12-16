# Stage 6 - Default fallback

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES`
  (capacity.ts:81-85) is `{crew: 2, machines: 1, trucks: 1}` with no
  `overheadReserveHours`.
- In `capacityResourcesForState` it supplies only:
  - `machines` when the fleet is empty (capacity.ts:391-394);
  - `trucks` when no serviceable truck exists - explicitly a fallback, never a
    floor (capacity.ts:395-398);
  - `crew` is *not* inherited: `crew: 1 + employed` always overwrites it
    (capacity.ts:389).
- `lat.md/scheduler.md#Capacity` states the same "floor/fallback, never a
  phantom slot" contract.

## What is broken or missing

- The truck fallback is `1` when the farm owns no serviceable truck. That is a
  phantom truck slot for a farm with an out-of-service truck and no truck at
  all, which the doc says must not happen ("a phantom-slot floor would keep the
  gate inert when the owned truck is out of service"). Because `base.trucks` is
  returned when `serviceableTrucks === 0`, the comment and the code disagree:
  an owned-but-broken truck yields zero serviceable trucks but one slot.

## Fix

- Distinguish "no truck entries at all" (legacy caller: use base) from "truck
  entries exist but none serviceable" (return 0):
  `trucks: state.machinery.machines.some(isTruckMachine...) ? serviceableTrucks : base.trucks`.
  A unit test should pin the broken-truck case to zero.
