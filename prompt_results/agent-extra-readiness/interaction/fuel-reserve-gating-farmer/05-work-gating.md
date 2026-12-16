# Stage 5 - Work gating

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Dispatch runs `machineCapabilityVerdict` for each candidate machine
  (`src/farmbench/engine/scheduler/index.ts`, index.ts:1222-1240) and refuses a dry machine with `FUEL_EMPTY` (machine-capability.ts:290-305); the same verdict gates activation (`activateOperationWorkOrder`) and Night resume (`resumeWeatherPausedOrders`).
- The order stays queued; it is not failed. `preemptQueuedOrder` or the next tick retries it.
- `get_work_order_resume` and the paused-order rail name the blocking reason, and `refuel` is the enabling tool in the refusal data.
- A cold machine also refuses with `COLD_START_REFUSED` and `refuel` (machine-capability.ts:275-288).

## What is broken or missing

- A queued order blocked on fuel is indistinguishable from one blocked on trafficability in the queue count; the refusal is returned to the caller but not persisted on the order, so the next observation does not say "waiting for fuel".
- There is no automatic refuel/procurement suggestion tied to the blocked order beyond the code.

## Fix

- Persist `lastGateCode`/`lastGateTick` on the order on each refused dispatch and surface it in the paused/blocked rail with the enabling tool.
