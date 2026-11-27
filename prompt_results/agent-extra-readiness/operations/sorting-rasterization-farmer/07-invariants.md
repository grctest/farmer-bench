# 7. Invariants — sorted, non-overlapping runs

**Verdict: PASS (runtime-probed)**

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:1143-1198` — `assertCoverageInvariants` checks bounds, progress consistency, lexicographic order and same-row non-overlap.
- Live callers: `work-orders.ts:966, 1056`.
- Runtime-probe: an advanced order passed; overlapping same-row runs and `c1=100001` were both rejected with `RangeError`.

## What works

- The invariant gate is live on the advance path and rejects malformed runs on both permille and cell-mask paths.

## What is broken or missing for an AI agent

- Dead `prevR1` guard and unbounded `r1` (SR-05).

## Fix

- Apply SR-05.

