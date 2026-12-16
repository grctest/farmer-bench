# Stage 4 — Legal transitions

Question: does each documented operation move an order along a permitted edge?

## What works

- **source-verified** `ALLOWED` (work-orders.ts:562-581) is the single transition table:
  proposed → reserved/queued/cancelled; reserved → active/queued/cancelled; queued →
  reserved/active/cancelled; active → queued/paused_*/complete/cancelled/failed; paused_* →
  active/cancelled/failed; terminal → none.
- **source-verified** `reserveWorkOrder` (728), `activateWorkOrder` (753), `queueWorkOrder`
  (790), `pauseWorkOrder` (824), `cancelWorkOrder` (869) and `failWorkOrder` (881) each call
  `assertTransition` before writing.
- **source-verified** the scheduler tick and the tool registry drive these functions
  (`engine/scheduler/index.ts:1126,1866,1967,2263`; `tools/registry/scheduler.ts:852-892,1445`).

## Gaps

- `resumeWorkOrder` (837) and `advanceWorkOrder` (1146) bypass `assertTransition` and hand-check
  status, so the table is not the only authority for legal edges.

## Fix

- Route resume and advance through `assertTransition` (paused_* → active, active → active for
  progress) so one table decides every edge.
