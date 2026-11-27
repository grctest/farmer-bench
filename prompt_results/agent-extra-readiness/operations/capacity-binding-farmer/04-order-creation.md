# 4. Order creation — seed neutral

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/tools/registry-work-order-planting.ts:494-591` — validates field, crop, zones and gates before any expense.
- `planting.ts:1245-1284` — seed consumption/cash posting only for bound orders (CB-04).

## What works

- Creating a proposal does not consume seed or cash.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

