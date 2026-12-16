# Findings and fixes — coverage run-cap fallback

Verdict **READY-WITH-GAPS**: the cap-driven fallback and the invariants are real and
resolution-independent, but the fallback note conflates four causes and the run-cap branch is
not executed by a test.

## F1 [Medium] One fallback note text for four different causes

- **Where:** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE` (:909) used by `noteMaskFallback` (:917-923) for run cap (:1276-1284), cell cap (:1295-1297), unsupported resolution (:1292), and a non-cap mask/acres disagreement (:1268-1275, where `maskDetail` may remain `'full'`).
- **Why:** the message always claims "mask cap exceeded"; an agent cannot tell a cap from a resolution or quantization warning, which is exactly the confusion the lens targets.
- **Fix:** distinct note constants per cause, plus a separate `MASK_ACRES_DISAGREEMENT` warning that does not claim a cap; include the permille bands in the fallback payload.
- **Evidence:** source-verified.

## F2 [Medium] `coverageGridForOrder` is silent for direct callers

- **Where:** `work-orders.ts#coverageGridForOrder` (:930-980) returns `null` for unsupported `cellM`, invalid acres/geometry and the cell cap; only `advanceWorkOrder` (:1286-1299) re-derives the reason.
- **Why:** other callers cannot distinguish a cap from bad input, matching the prompt's "silently return null".
- **Fix:** return a discriminated result or export the refusal-reason helper.
- **Evidence:** source-verified.

## F3 [Low] Run-cap branch has no real execution test

- **Where:** `tests/unit/engine/p2-capacity-night-controls.test.ts:625-650` uses `cellM: 7`; `tests/unit/engine/work-orders-zones.test.ts:386` stamps `maskDetail: 'run-cap'` on a view.
- **Why:** no test encodes > 512 runs, so the run-cap branch could regress silently (the cell cap *is* tested at `:680-730`).
- **Fix:** add a script probe with a wide multi-zone 1 m order.
- **Evidence:** committed-artifact (test inventory).

## F4 [Low] No geometry from the field in the live mask

- **Where:** `work-orders.ts:1296-1300` calls `coverageGridForOrder(order)` without geometry; `run-config.ts:314,320` getters have no live caller.
- **Why:** encoded runs map to a synthesized square, not the field shape.
- **Fix:** pass `{ widthM, lengthM }` from the scheduler's field record.
- **Evidence:** source-verified.

## F5 [Low] O(n²) invariant overlap scan per advance

- **Where:** `work-orders.ts#assertCoverageInvariants` (:1480-1515) compares each run with every earlier run.
- **Fix:** row-interval sweep.
- **Evidence:** source-verified.

## Verified working

- **source-verified** the permille bands depend only on zone progress (work-orders.ts:1127-1139), so the fallback is resolution-independent.
- **source-verified** the cell-cap boundary is tested end to end with exact acres and held invariants (`work-orders-zones.test.ts:680-730`).
- **source-verified** the live scheduler forwards the fallback note as an agent-visible effect (`scheduler/index.ts:1120-1138`).
- **source-verified** `assertCoverageInvariants` enforces sorted, non-overlapping, capped runs after every advance (:1449-1520,1323).
