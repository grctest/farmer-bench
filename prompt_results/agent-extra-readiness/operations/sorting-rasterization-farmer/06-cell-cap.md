# Stage 6 — Cell cap

**Question:** past `WORK_ORDER_MASK_CELL_CAP` (100000), does `coverageGridForOrder` return `null`
silently while the advance path logs a cell-count reason? Where does the `cellM = 1` boundary fall?

## Design intent

`lat.md/scheduler.md#Coverage and zones`: the grid returns null once cells exceed
`WORK_ORDER_MASK_CELL_CAP = 100,000`, forcing the permille fast path; the cap is a risk control,
not a semantic change — progress stays acres-exact. `lat.md/spatial-internals.md#Cell addressing
and hashing`: geometry uses `ceil`, so grid cells are `ceil(width/cellM) * ceil(length/cellM)`.

## What works — source-verified

- **Cap constant and grid refusal.** `work-orders.ts:896` `WORK_ORDER_MASK_CELL_CAP = 100_000`;
  `coverageGridForOrder` (:930) returns `null` for unsupported `cellM` (:950), non-positive/non-finite
  acres (:951–953), invalid geometry (:968–974) and `grid.cells > WORK_ORDER_MASK_CELL_CAP`
  (:975–977). The synthesised-square case uses `sideM = sqrt(acres * 4046.8564224)` (:957).
- **Advance path re-derives the reason and notes it.** `advanceWorkOrder` null branch
  (:1291–1306): if `cellM` is not 1/5/10 → `noteMaskFallback('unsupported cellM …')` +
  `maskDetail = 'unsupported-resolution'`; else if `cells = areaSqM / (cellM²) > cap` →
  `noteMaskFallback('<n> cells over cap')` + `maskDetail = 'cell-cap'`. In both cases
  `doneRuns = permilleBandsForProgress(...)` (:1305). The sink is the live effect emitter
  (`scheduler/index.ts:1124–1130`), so the note reaches `WORK_ORDER_MASK_FALLBACK`.
- **Durable read.** `workOrderCoverageNote` (:1426) maps `cell-cap` to
  `{ mapState: 'unavailable', reason: 'cell-cap', capValue: 100000 }` (:1440–1444).
- **Boundary arithmetic.** 1 m cells: 100000 m² / 4046.8564224 m²-per-acre ≈ **24.71 acres**.
  The prompt's ~24.7-acre figure matches the source constant. A 40-acre order at 1 m yields
  `areaSqM ≈ 161874`, `cells > cap`, and is correctly refused. `tests/unit/engine/work-orders-zones.test.ts:725–762`
  (committed, not executed) pins the 40-acre → `null` → note → permille → `maskDetail: 'cell-cap'`
  behavior; `assertCoverageInvariants` also caps per-run and total cells (:1495–1502) so an
  oversize mask cannot be persisted.

## Gaps / findings

- **F2 — note silently dropped in the boundary band.** `coverageGridForOrder` compares
  `grid.cells = ceil(sqrt(A)/cellM)²` to the cap (:975), while the advance path compares
  `cells = A / cellM²` (:1294–1295). These disagree whenever rounding pushes the grid just over
  the cap while the raw area count does not. At `cellM = 1`: `316² = 99856 ≤ 100000`,
  `317² = 100489 > 100000`, so for `A ∈ (99856, 100000]` m² (≈ 24.672–24.710 acres) the grid is
  `null` but `cells = A ≤ 100000`, so **no `noteMaskFallback` fires and `maskDetail` stays
  `'unavailable'`** with no reason. The same band exists at 5 m and 10 m (e.g. 10 m:
  `A ∈ (9,922,500, 10,000,000]` m²). This is exactly the cap-vs-resolution observability seam the
  prompt asks about: at the documented boundary the agent sees an unexplained unavailable map.
- **F3 — bare `null`.** A direct caller of `coverageGridForOrder` gets `null` for five distinct
  reasons with no discriminator; only `advanceWorkOrder` re-derives the reason. Other live
  callers (none today) could not tell a cap from bad geometry.

## Fix

- **F2:** in `advanceWorkOrder`'s null branch, derive the reason from the same authority as the
  grid. Export a helper (e.g. `coverageGridRefusalReason(order, geometry)`) used by both
  `coverageGridForOrder` and the advance path, or recompute `createGridRef(...).cells > cap` at
  :1294 instead of `A / cellM²`. Then every null grid emits the correct note.
- **F3:** return a discriminated result
  `{ ok: true, grid } | { ok: false, reason: 'cell-cap' | 'unsupported-resolution' | 'invalid-geometry' }`
  (or add the shared helper above) and have both call sites use it. Keep the existing overloads as
  a compatibility wrapper if the public barrel pins them.

## Evidence

source-verified: `work-orders.ts#coverageGridForOrder` (:930/975) vs
`#advanceWorkOrder` (:1291–1305), live caller `scheduler/index.ts:1120`. Arithmetic derived from
`ACRES_TO_SQM` (:889) and `gridGeometryFor` (`spatial/grid.ts:43`). No runtime probe.
