# 6. Queue path — holds place without seed spend

**Verdict: PASS (source-verified)**

## Evidence

- `registry-work-orders.ts:2167-2181` — capacity failures call `queueWorkOrder(order, "phase_capacity")`.
- `planting.ts:88-97, 1268-1274` — QUEUED is not a bound order, so no seed/cash is deducted (CB-04).

## What works

- A queued order retains its seed until the scheduler binds a slot.

## What is broken or missing for an AI agent

- Result code is `OK` with a queued detail rather than `QUEUED` (CB-03).

## Fix

- Apply CB-03.

