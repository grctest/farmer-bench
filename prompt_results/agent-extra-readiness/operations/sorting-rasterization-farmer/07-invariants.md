# Stage 7 — Invariants

## Question

After each advance, does `assertCoverageInvariants` accept sorted, non-overlapping runs and reject overlaps or out-of-range coordinates?

## Intended contract (docs)

`lat.md/scheduler.md#Coverage encoding and zone commits:23` — "`assertCoverageInvariants` checks that runs are sorted and non-overlapping." `lat.md/invariants.md#Invariant hub:9-11` — one fail-fast hub attributes failures to one subsystem; `lat.md/invariants.md:5` — invariants run on every tick and snapshot read. `work-orders.ts:996` — the function's own doc says it enforces `0≤pct≤100`, `doneAcres≤orderAcres`, runs sorted + non-overlapping.

## What works

- `assertCoverageInvariants:997-1052` is live: it is called on the no-hours early return (line 826) and on every zoned advance (line 910) inside `advanceWorkOrder:793`, which is reached from `runScheduler` at `index.ts:438`.
- It checks acres bounds (`doneAcres` finite, `0..orderAcres`, lines 1000-1006), the derived-progress equality `progressPct === doneAcres/orderAcres*100` (1007-1010), run shape/integer/coordinate sanity with `c1 ≤ MAX_COVERAGE_COLS` (1019-1031), lexicographic ordering and same-row non-overlap (1032-1038), and zone progress in `0..100` (1047-1051).
- Probe `G_INV sorted = OK` for a two-run staircase; `G_INV overlap = THROW coverage runs must be sorted and non-overlapping` for two same-row overlapping runs; `G_INV farCol = THROW coverage runs must be valid non-empty rectangles` for `c1=100001`.

## What is broken or missing for an AI agent

- No row bound (F6): probe `G_INV farRow = OK (no row bound)` for `{r0:999999, r1:1000000, c0:0, c1:5}`. The invariant rejects out-of-range *columns* but accepts impossible row coordinates, so "reject out-of-range coordinates" is only half implemented. Neither `advanceWorkOrder` nor the assertion knows the grid's row count (the grid is local to the mask branch).
- Cross-row span overlap is not checked: the overlap guard at lines 1036-1038 only fires when `run.r0 === prevR0`; merged runs whose row spans overlap but whose `r0` differ pass. `encodeMaskRuns` happens to emit non-overlapping row bands, so this is latent rather than observed.
- `assertCoverageInvariants` is not exported on the public barrel (F8), so an external verifier cannot call it.

## Fix

Pass the expected `GridRef` (or a symmetric `MAX_COVERAGE_ROWS`) into `assertCoverageInvariants` and validate `r1 ≤ grid.rows`/`c1 ≤ grid.cols` plus cross-row span non-overlap; keep acres/progress checks unchanged. Export the helper for independent verification (F8). Full detail in findings F6.

## Evidence citations

`lat.md/scheduler.md#Coverage encoding and zone commits:23`, `lat.md/invariants.md#Invariant hub:9-11`, `lat.md/invariants.md:5`; `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants:997-1052`, called at `:826` and `:910` inside `#advanceWorkOrder:793` ← `index.ts:438`; probes `G_INV sorted|overlap|farRow|farCol`. Findings F6, F8.
