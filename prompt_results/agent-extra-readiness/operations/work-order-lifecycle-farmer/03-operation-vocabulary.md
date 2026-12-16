# Stage 3 — Operation vocabulary

Question: is `WORK_ORDER_OPERATIONS` the complete set accepted by tools?

## What works

- **source-verified** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`
  (work-orders.ts:71) publishes 25 operations from till through draw_grain, and
  `engine/state/invariants.ts:828` rejects any persisted order whose operation is outside it.
- **source-verified** `createWorkOrder` validates `input.operation` against the list
  (work-orders.ts:585+) before minting an order.
- **source-verified** `observe-views.ts:4730` uses the same constant for the qualified-operation
  view, so the agent-facing list and the engine list are the same array.

## Gaps

- `store_grain` and `draw_grain` are included, but the adjacent comment states they are
  "Reserved for a future queue-backed path; today the synchronous storage tools reject capacity
  failures ... instead of minting a work order they cannot settle." They are vocabulary
  entries with no runtime creator path, which is an advisory-only record.

## Fix

- Either remove the two reserved entries until a creator exists, or publish a
  `RESERVED_WORK_ORDER_OPERATIONS` set so the observation can label them unimplemented.
