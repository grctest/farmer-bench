# Stage 1 - Orientation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The observation publishes live work orders with `id`, `operation`,
  `fieldId`, `status`, `progressPct`, `pausedReason`, `priority`, `dueDay` and
  `machineId` (`src/farmbench/engine/observe.ts#WorkOrderObservation`,
  observe.ts:1949-1959) and the id list (`workOrderIds`, observe.ts:4387).
- Terminal orders are filtered out before publication (observe-views.ts:4806),
  so the queue the agent reads is the queue the scheduler can still run.
- Paused orders surface a paused rail with auto-cancel TTL in the work-orders
  desk (`lat.md/web-client.md#Work orders desk`).

## What is broken or missing

- `enterpriseId` is not part of `WorkOrderObservation`, so the agent cannot see
  which enterprise owns a queued order even though the comparator groups by it
  (`enterpriseId ?? fieldId`, work-orders.ts:1572). It must infer from
  `fieldId`, which is wrong for herd or hauling orders that share a field.
- No observation field reports queue position or estimated wait per order.

## Fix

- Add `enterpriseId` (and optionally `queueRank`) to `WorkOrderObservation` in
  observe.ts:1949-1959, sourced from the persisted order, so the agent and the
  comparator share one identity.
