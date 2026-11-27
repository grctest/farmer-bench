# 7. Bound path — seed deducted exactly once

**Verdict: PASS (source-verified)**

## Evidence

- `planting.ts:1257-1267` — `consumeSeedInventoryForPlantOrder` runs once when bound.
- `planting.ts:1275-1288` — `postPlantingSeedExpense` posts one balanced ledger entry; `isBoundWorkOrder` gate prevents a second posting on a queued result.
- `work-orders.ts:610-623, 625-644` — reserve/activate edges are guarded by `assertTransition`.

## What works

- Seed and cash move once on binding, not at creation or in the queue.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

