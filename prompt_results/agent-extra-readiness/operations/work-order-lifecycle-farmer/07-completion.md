# 7. Completion settles exactly once

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:1200-1214` — `completeWorkOrder` returns the same object when already `complete`; otherwise asserts the edge, sets `status:"complete"` and releases machine/operator.
- Called from `advanceWorkOrder` (`work-orders.ts:1057`) and verification (`tools/registry/scheduler.ts:778`).

## What works

- Completion is idempotent and terminal; bindings are released once.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

