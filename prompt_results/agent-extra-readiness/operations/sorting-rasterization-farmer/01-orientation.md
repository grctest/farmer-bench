# 1. Orientation — queues, priorities, cellM and zone progress

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/observe.ts:1737, 1764` — work-order count/ids; `get_work_orders` returns raw rows including `priority`, `coverage.cellM`, `zoneProgress` (`tools/registry/observe.ts:413-432`).
- `src/farmbench/engine/scheduler/work-orders.ts:452-455` — `cellM` defaults to 10 on orders.

## What works

- The agent can inspect queue order inputs before a scheduling pass.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- Project coverage mode into the compact observation (SR-02).

