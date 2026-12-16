# Stage 7 — Invariants

Question: does `assertCoverageInvariants` accept sorted, non-overlapping runs and reject overlaps or out-of-range coordinates?

## What works

- **source-verified** `work-orders.ts#assertCoverageInvariants` (:1449) checks `doneAcres` in
  `[0, orderAcres]`, `progressPct === doneAcres/orderAcres*100`, run count <= 512, integer
  non-empty rectangles with `r1 > r0`, `c1 > c0`, coordinates <= 100000, per-run and total area
  <= 100000, lexicographic `(r0, c0)` ordering, and pairwise rectangle non-overlap against all
  earlier runs.
- **source-verified** it is called at the end of every `advanceWorkOrder` (:1323) and on the
  no-hours path (:1189), so an illegal mask throws before it is persisted.
- **source-verified** zone progress is validated to 0..100.

## Gaps

- The pairwise overlap check is O(n²) over up to 512 runs per call, on every advance; that is a performance hazard rather than a correctness gap.

## Fix

- Sweep by row with an interval set (or reuse the lexicographic order: only compare runs whose rows intersect the current run) to keep the check O(n log n).
