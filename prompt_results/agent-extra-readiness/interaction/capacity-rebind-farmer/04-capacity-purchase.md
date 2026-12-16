# Stage 4 - Capacity purchase

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `buy_machine` (`src/farmbench/tools/registry/machinery.ts`) appends to
  `state.machinery.machines`, the exact array `capacityResourcesForState`
  filters (capacity.ts:372-379).
- `hire_worker` / `manage_workforce hire`
  (`src/farmbench/tools/registry/labor.ts`,
  `src/farmbench/tools/registry/workforce.ts`) add employed workers to
  `state.labour.workers`, which sets `crew = 1 + employed` (capacity.ts:348-351,
  389).
- Purchases post balanced ledger entries, so the cash side is settled rather
  than asserted.

## What is broken or missing

- A machine that is undelivered, out of service or laid up activates the
  `machinery` domain (it is in the array) but contributes no slot; the agent
  sees the domain grow and capacity stay flat with no explanatory row.
- Hiring raises the crew count even if the hand is immediately unavailable
  (injury/illness) - availability is enforced at assignment time, not capacity
  time, so `get_action_capacity` can overstate usable slots.

## Fix

- Add `groundedMachineIds`, `undeliveredMachineIds` and `unavailableWorkerIds`
  to the capacity readout so a purchase that adds no usable slot is explained.
