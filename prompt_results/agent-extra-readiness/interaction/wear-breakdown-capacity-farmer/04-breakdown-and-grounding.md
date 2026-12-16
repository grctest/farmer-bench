# Stage 4 - Breakdown and grounding

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/machinery.ts#rollBreakdown` is rolled per worked machine on the `machinery` stream
  (`src/farmbench/engine/machinery-system.ts`, machinery-system.ts:477-484).
- On a hit the unit is stamped `outOfService: true`, `readyTick`,
  `partsStatus`, `workshopJobId`, and it is added to the broken set
  (machinery-system.ts:485-502).
- Active/reserved orders on that machine (or its implement/header) are paused
  with a reason (machinery-system.ts:524-560), and a grounded machine is
  excluded from `capacityResourcesForState` (capacity.ts:380-394), so the slot
  really disappears rather than being merely flagged.
- `machineGrounded` also gates dairy collection (dairy-operations.ts:593) and
  the resume plan refuses to rebind a grounded machine (scheduler/index.ts:2237-2249).
- Repair completion resumes exactly the paused ids persisted with the job
  (`repairResumeWorkOrderIds`, `pausedWorkOrderIdsForMachine`), so a stale list cannot resume the wrong orders.

## What is broken or missing

- The breakdown itself posts no cost: the loss is only realized when the agent pays for repair (stage 7). If the agent never repairs, the machine is a dead asset with no recurring charge, and no alert forces a decision beyond the paused order.
- `readyTick` is set from condition (`machine.condition < 20 ? 5 : 2` days, machinery-system.ts:493-496), but the parts delay (`repairPartsDelayDays`) is applied later in the repair quote, so the two downtime clocks are separate.

## Fix

- Emit a breakdown notice with the repair quote and enabling tool, and charge a storage/opportunity cost while a broken unit sits unrepaired past `readyTick`, so ignoring it is priced.
