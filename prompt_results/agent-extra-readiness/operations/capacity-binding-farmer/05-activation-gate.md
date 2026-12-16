# Stage 5 — Activation gate

Question: does `maybeActivateCropWorkOrder` activate only when a slot is bound?

## What works

- **source-verified** `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` (:2616) wraps
  `activateCropWorkOrderCore` (:2486), which resolves machine/operator args, calls
  `activateOperationWorkOrder` with state-derived capacity (:2548-2558), and returns the
  activation view.
- **source-verified** `activateOperationWorkOrder` refuses `MACHINE_BUSY` when the machine or
  configured attachment is held by another order, `OPERATOR_BUSY` when the operator is bound,
  and queues (not activates) when slots are saturated (activation.ts:1029-1065).
- **source-verified** it also enforces machine serviceability, delivery, operator existence,
  certifications, daily shift caps, PPE, REI and CDL gates before activation
  (activation.ts:191-700).
- **source-verified** capability/power refusals are returned as codes rather than minting a
  stand or cash (`registry-work-orders.ts:2562-2600`).

## Gaps

- `maybeActivateCropWorkOrder` always activates with `requireRunnable: true` from the planting
  tool, so the "maybe" is only about the queue outcome; there is no path that leaves a newly
  created order `proposed`.

## Fix

None required.
