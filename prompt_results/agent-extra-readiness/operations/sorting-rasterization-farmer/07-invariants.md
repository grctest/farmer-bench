# 07 — Coverage invariants

## Question

After each advance, does `assertCoverageInvariants` accept sorted, non-overlapping runs and reject overlaps or out-of-range coordinates?

## Contract in the docs

- `lat.md/scheduler.md#Coverage encoding and zone commits`: "`assertCoverageInvariants` checks that runs are sorted and non-overlapping."
- `lat.md/spatial-internals.md#Coverage masks`: "`assertCoverageInvariants` accepts both legacy permille bands and true cell-mask runs, checking lexicographic order and rejecting same-row or cross-row overlaps. `MAX_COVERAGE_COLS` remains a legacy-tolerant constant ... wider column coordinates stay valid up to `WORK_ORDER_MASK_CELL_CAP`."

## Source trace

`src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (L1491):

- Returns immediately when `order.coverage === undefined` (legacy orders have no mask).
- `doneAcres` must be finite in `[0, order.acres]` (with `1e-9` slack).
- `derivedProgressPct` must equal `order.progressPct` within `1e-6`.
- `doneRuns.length > WORK_ORDER_MASK_RUN_CAP` → `RangeError('coverage runs exceed the run cap')`.
- Each run: integer coords, `r0 >= 0`, `r1 > r0`, `c0 >= 0`, `c1 > c0`, `r1 <= WORK_ORDER_MASK_CELL_CAP`, `c1 <= WORK_ORDER_MASK_CELL_CAP`; run area and accumulated area ≤ `WORK_ORDER_MASK_CELL_CAP`.
- Ordering: `run.r0 > prevR0 || (run.r0 === prevR0 && run.c0 > prevC0)`; then a pairwise overlap loop against every earlier run (rows overlap and cols overlap → rejection).
- `zoneProgress` values must be finite in `[0, 100]`.

Live call sites:

- `advanceWorkOrder` validates the pre-advance order when no acres are added (L1222) and the post-advance state (L1363).
- `src/farmbench/engine/state/invariants.ts` (L239) calls it for every work order in the state invariant gate (`assertStateInvariants`, reached at Night close and snapshot reads).
- `src/_elysia/app/src/sessions/observation.ts` (L9297) calls it when validating observation truth.

## Probe observations (`--seed 1`)

`probes/probe-sorting-rasterization.seed1.ts#invariants`:

| Case | Result |
|---|---|
| sorted, disjoint cell runs | accepted |
| legacy permille bands (`r0=zone index`, `c1<=100`) | accepted |
| unsorted rows | `coverage runs must be sorted and non-overlapping` |
| overlapping same-row runs | `coverage runs must be sorted and non-overlapping` |
| negative row (`r0=-1`) | `coverage runs must be valid non-empty rectangles` |
| empty run (`r1==r0`) | `coverage runs must be valid non-empty rectangles` |
| `r1 = WORK_ORDER_MASK_CELL_CAP + 1` | `coverage runs must be valid non-empty rectangles` |
| 513 runs | `coverage runs exceed the run cap` |
| `doneAcres = 41` on a 40-acre order | `coverage doneAcres must be within [0, orderAcres]` |
| `progressPct` mismatch (99 vs 25) | `progressPct must equal doneAcres/orderAcres*100` |

Live path: every advance in the probes ran the post-advance assertion without throwing (`invariants: "ok"` in the raster, run-cap, and cell-cap probes; the preemption probe asserted the requeued order too). `tests/unit/engine/enh-slice-19.test.ts` and `tests/unit/engine/work-orders-zones.test.ts` cover the same matrix and pass.

One nuance: the coordinate bound is `WORK_ORDER_MASK_CELL_CAP` (100,000), not `MAX_COVERAGE_COLS` (316), matching the doc note; a run with `c1 = 1000` and `r1 = 1` is accepted as long as the total cell count stays ≤ 100,000.

## Verdict for this stage

**Pass.** Sorted/non-overlapping lexicographic order, coordinate bounds, the run cap and the cell cap are all enforced on both the cell-mask and permille-band shapes, and the assertion is wired into `advanceWorkOrder` and the Night state invariant gate.

## Evidence

- `probes/probe-sorting-rasterization.seed1.ts` → `.out` (`invariants`).
- Source: `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants`; `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (L1222, L1363); `src/farmbench/engine/state/invariants.ts` (L239); `src/_elysia/app/src/sessions/observation.ts` (L9297).
- Tests: `tests/unit/engine/enh-slice-19.test.ts`, `tests/unit/engine/work-orders-zones.test.ts` (pass).

