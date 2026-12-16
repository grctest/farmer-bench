# Stage 5 — Illegal transitions

Question: are off-list transitions refused as domain errors rather than crashes?

## What works

- **source-verified** `assertTransition` (work-orders.ts:1819-1827) throws
  `FarmBenchError('LIMIT_REACHED', 'invalid work order transition: X -> Y')`, and
  `tools/tool-codes.ts#classifyToolError` maps `FarmBenchError` to its own code with
  `harness: false` (tool-codes.ts:912-928), so reserve/activate/queue/pause/cancel/fail
  refusals are clean domain errors.

## Gaps

- **Confirmed suspected seam.** Other lifecycle guards throw `TypeError`, which
  `classifyToolError` maps to `HARNESS_ERROR` (`harness: true`):
  - `resumeWorkOrder` on a non-paused status (work-orders.ts:847)
  - `resumeWorkOrder` without a machine (work-orders.ts:850)
  - `advanceWorkOrder` on a non-active status (work-orders.ts:1160)
  - `completeWorkOrder` below 100% (work-orders.ts:1525)
  - `commitZone` on an incomplete zone (work-orders.ts:1379)
  The dispatcher classifies handler exceptions at dispatcher.ts:1558, so an agent's illegal
  resume is recorded as a harness fault.
- `assertTransition` uses `LIMIT_REACHED` for a lifecycle violation, which reads like a
  capacity limit rather than an invalid transition.

## Fix

- Replace those `TypeError`s with `FarmBenchError('VALIDATION_ERROR', ...)` (or a dedicated
  `WORK_ORDER_INVALID_TRANSITION` code) and use the same code in `assertTransition`.

## Evidence

source-verified (throw sites + `classifyToolError`); committed-artifact (prompt's stated seam).
