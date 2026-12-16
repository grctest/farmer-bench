# Stage 1 - Orientation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `get_machinery_status` and the observation's machinery view publish condition, engine hours, fuel, `outOfService`, service state and lay-up fields
  (`src/farmbench/engine/observe-views.ts` machine projection;
  `lat.md/machinery-labor.md#Machinery wear`).
- `get_action_capacity` publishes capacity-derived slots
  (`capacityTruthView`, `src/farmbench/engine/scheduler/capacity.ts`,
  capacity.ts:1015-1024, 1032).
- `machineGrounded` is exposed in machinery observations
  (`src/farmbench/engine/machinery-system.ts`, machinery-system.ts:2806).
- The asset watch lists paused orders with their reason and affected assets
  (`src/farmbench/engine/observe-views.ts#projectAssetWatch`).

## What is broken or missing

- Slot count and machine condition are separate reads: there is no row saying
  "machine M-003 is grounded, so machines went from 2 to 1". The agent must
  infer it from `outOfService` plus the aggregate slot number.
- `get_action_capacity` does not list which machines are grounded or
  undelivered (see the capacity-rebind audit).

## Fix

- Add `groundedMachineIds`, `undeliveredMachineIds` and `outOfServiceMachineIds` to the capacity readout, with the resulting slot arithmetic.
