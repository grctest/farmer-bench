# 5. Illegal transitions — domain error vs harness fault

**Verdict: FAIL**

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:1464-1469` — throws `TypeError`.
- `src/farmbench/tools/registry/scheduler.ts:411-476` — no guard/catch in pause/cancel handlers.
- `src/farmbench/tools/tool-codes.ts:937-954` — TypeError → HARNESS_ERROR (WO-01).

## What works

- `activateOperationWorkOrder` handles the same throw cleanly (`registry-work-order-activation.ts:1043-1149`).

## What is broken or missing for an AI agent

- Pause/cancel of a terminal order misclassifies as a harness fault.

## Fix

- Apply WO-01.

