# 3. Operation vocabulary

**Verdict: PARTIAL**

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:16-48` — `WORK_ORDER_OPERATIONS` with 26 values.
- `tools/registry-work-order-planting.ts`, `-harvest.ts`, `-lime.ts`, `-zones.ts` and `registry-work-orders.ts` implement the live operations.

## What works

- Most published operations have live tool paths.

## What is broken or missing for an AI agent

- `store_grain`/`draw_grain` are reserved and never work-order-backed (WO-03).

## Fix

- Apply WO-03.

