# 1. Orientation — status and operations visible

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/observe.ts:1737, 1764` — `workOrderCount`, `workOrderIds`; observation work-order records carry `status`.
- `src/farmbench/tools/registry/observe.ts:413-432` — `get_work_orders` returns full work-order rows (including `status`, `coverage`).

## What works

- An agent can see each order's current status before acting.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

