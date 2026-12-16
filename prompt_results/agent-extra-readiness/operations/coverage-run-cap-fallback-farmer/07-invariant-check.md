# Stage 7 — Invariant check

Question: does `assertCoverageInvariants` hold after each zone commit?

## What works

- **source-verified** `assertCoverageInvariants` (work-orders.ts:1449-1520) enforces:
  `doneAcres` in `[0, orderAcres]`; `progressPct === doneAcres/orderAcres*100`; run count
  <= 512; integer, non-empty rectangles with coordinates <= 100000; per-run and total cells
  <= 100000; lexicographic `(r0,c0)` order; pairwise non-overlap; zone progress in 0..100.
- **source-verified** it is called after every `advanceWorkOrder` (:1323) and on the no-hours
  path (:1189), and the scheduler commits zones inside the same advance, so a zone commit is
  validated on the resulting order.
- **committed-artifact** `work-orders-zones.test.ts:355-370` asserts a tampered unsorted,
  overlapping run set throws `/sorted/`.
- **source-verified** the cell-cap and permille paths both satisfy the checker (the 40-acre test
  asserts `not.toThrow` after a `cell-cap` fallback).

## Gaps

- The pairwise check is O(n²) up to 512 runs on every advance (performance, not correctness).
- A run whose rectangle is sorted by `(r0,c0)` but overlaps a wider earlier run is caught only by the pairwise loop; there is no test for the nested case specifically.

## Fix

- Add a nested-overlap test and optimize with a row-interval sweep.
