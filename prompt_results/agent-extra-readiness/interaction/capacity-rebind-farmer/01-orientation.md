# Stage 1 - Orientation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `get_action_capacity` is a registered scheduler tool
  (`src/farmbench/tools/registry/scheduler.ts`, entry at scheduler.ts:193) and
  the observation carries a `capacity` slice (`observe.ts`, `capacity` field in
  `Observation`).
- `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView`
  (capacity.ts:1032) reports crew hours, chore reserve, raw slots and
  `dispatchSlots` - the binding truth after live bindings and reserve
  (capacity.ts:1015-1024) - so the agent sees what dispatch can actually bind.
- `ownerHoursForState` publishes owner budget/used/cap/overtime
  (capacity.ts:549-567), and `get_action_capacity` surfaces chore hours.
- Tool registration enables purchase actions (`buy_machine`, `hire_worker`) in
  their own domains.

## What is broken or missing

- The readout is aggregate. There is no per-asset contribution ("machine X gives
  one slot, worker Y gives 0.8 effective hours"), so the agent cannot tell which
  purchase would bind.
- `availableSlotsFor` and the crew-hours formula are not described in the tool
  schema; an agent must read code or docs to know that fatigue multiplies owner
  hours.

## Fix

- Add an additive `contributions` array to `CapacityTruthView` (machine ids,
  worker ids, fatigue factor, reserve hours) and describe the slot formula in
  the `get_action_capacity` schema description.
