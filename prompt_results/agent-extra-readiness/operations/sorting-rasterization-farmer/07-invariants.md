# Stage 7 — Invariants

**Question:** after each advance, does `assertCoverageInvariants` accept sorted, non-overlapping
runs and reject overlaps or out-of-range coordinates?

## Design intent

`lat.md/scheduler.md#Coverage encoding and zone commits`: `assertCoverageInvariants` checks that
runs are sorted and non-overlapping; `lat.md/spatial-internals.md#Coverage masks`: it accepts both
legacy permille bands and true cell-mask runs, checking lexicographic order and rejecting
same-row or cross-row overlaps. `lat.md/invariants.md`: invariants are structural, fail fast, and
run at validated phase boundaries — they never repair state.

## What works — source-verified

- **Bounds and arithmetic.** `work-orders.ts#assertCoverageInvariants` (:1455) rejects
  `doneAcres` outside `[0, orderAcres]` (:1458–1464), enforces
  `progressPct === doneAcres/acres*100` within 1e-6 (:1465–1468), caps run count at
  `WORK_ORDER_MASK_RUN_CAP` (:1472), and validates each run: integer coordinates, `r1 > r0`,
  `c1 > c0`, `r1`/`c1` ≤ `WORK_ORDER_MASK_CELL_CAP` (:1481–1494).
- **Cell budget.** Per-run area `(r1-r0)*(c1-c0)` ≤ 100000 (:1495–1498) and the cumulative total
  ≤ 100000 (:1499–1502), so neither a single oversize rectangle nor accumulated duplicates can
  be persisted.
- **Lexicographic order + non-overlap.** `ordered = r0 > prevR0 || (r0 === prevR0 && c0 > prevC0)`
  (:1503) rejects same-row non-increasing starts; a pairwise loop against all earlier runs
  (:1507–1517) rejects any `(r0<earlier.r1 && earlier.r0<r1) && (c0<earlier.c1 && earlier.c0<c1)`
  intersection. The doc's "narrow run nested in a wider one cannot hide a later overlap" is
  handled by checking every prior run, not just the immediately preceding one. `zoneProgress`
  values are bounded 0..100 (:1521–1525).
- **Called on every advance.** `advanceWorkOrder` calls it at :1327 before returning and again on
  the zero-hours path at :1186. An illegal mask throws instead of being stored.
- **Both paths conform.** `encodeMaskRuns` (:1093) emits row-major, vertically merged runs —
  lexicographically sorted and non-overlapping by construction. `permilleBandsForProgress`
  (:1127) emits one row per zone (`r0 = index`, `c1 ≤ 100`) — also sorted and disjoint.

## Gaps / findings

- **F8 — O(n²) overlap scan.** The pairwise loop (:1507) runs on every advance over up to 512
  runs (~130k rectangle comparisons per call). That is a live performance hazard, not a
  correctness gap; with 1,460 ticks and many orders it is still bounded but wasteful.
- The total-cell check sums run rectangles, so two adjacent-but-non-overlapping runs that together
  cover >100000 cells are rejected even though the underlying grid was within cap. This is
  conservative (and consistent with the cap) but means a legal-looking full mask at exactly the
  cap can be rejected if merged runs tile more than 100000 cells; in practice `grid.cells ≤ cap`
  keeps this from firing on the synthesised-square path.

## Fix

- **F8:** sweep runs by row with an interval set (runs are already lexicographically ordered), so
  only runs whose row ranges intersect the current run are compared — O(n log n) worst case — or
  exploit the ordering to compare each run only against earlier runs whose `r1 > run.r0`.
- Keep the early-return for `coverage === undefined` (:1456); legacy orders are intentionally
  unchecked here and are validated by `assertStateInvariants` at the phase boundary.

## Evidence

source-verified: `work-orders.ts#assertCoverageInvariants` (:1455–1526), live callers
`#advanceWorkOrder` (:1186, :1327). No runtime probe; no negative-case execution.
