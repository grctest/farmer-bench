# Stage 5 — Queue selection

Question: does `selectNextQueuedOrder` pick the next eligible order instead of skipping it?

## What works

- **source-verified** `work-orders.ts#selectNextQueuedOrder` (:1725-1750) first returns the longest-waiting queued order once it has waited `STARVATION_WAIT_TICKS` (40), otherwise the head of `sortWorkOrders(queued)` and, among ties, the longest-waiting of the head's priority/enterprise group.
- **source-verified** the scheduler calls it in the queued loop (`scheduler/index.ts:1247`) and removes the picked order from `pendingQueued`; if the order is ineligible (field missing/blocked, truck slot full), the loop `continue`s to the next pick, so an ineligible order does not block the queue.
- **committed-artifact** `tests/unit/engine/queue-discipline.test.ts:187-188` and
  `p2-capacity-night-controls.test.ts:205` assert selection behavior.

## Gaps

- An ineligible order is silently skipped with no notice, so the agent does not see that its queued order was passed over or why.
- `selectNextQueuedOrder` ignores operator qualification; eligibility is re-checked later in the loop, so a low-priority qualified order may wait behind a high-priority unqualified one that is repeatedly selected and skipped (bounded by the loop, but the order is re-sorted each pass).

## Fix

- Emit a bounded `WORK_ORDER_DISPATCH_SKIPPED` notice with the reason from the loop, and optionally filter by `operatorQualifiedForOperation` before selection.
