# Findings and fixes

Ranked by severity. Every finding cites a source symbol with its live-caller chain or a probe; no runtime probe was run, so all are source-verified.

## Summary
- Critical: 0
- High: 0
- Medium: 3
- Low: 3

---

## FB-05-01 — Mask cap reason and `doneRuns`/`committedZones` are not observable
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe.ts#WorkOrderObservation`; `src/farmbench/engine/scheduler/work-orders.ts#workOrderCoverageView`; `src/farmbench/tools/registry/scheduler.ts:1138`
- **Why:** The agent can see `zoneProgress` and `doneAcres`, but not `coverage.doneRuns`, `coverage.cellM`, `committedZones`, or which cap produced permille bands. `workOrderCoverageView` has the data but is only merged into the `verify_field` result. So a cap-driven fallback cannot be distinguished from a resolution effect by the agent.
- **Re-verified:** `WorkOrderObservation` still omits `coverage.doneRuns`/`cellM`/`committedZones` (`src/farmbench/engine/observe.ts:1371-1409`); `workOrderCoverageView` has no other consumer than the `verify_field` data block (`src/farmbench/tools/registry/scheduler.ts:1138`) (source-verified).
- **Fix assessment:** Valid as written. Additive observation fields only; no existing consumer needs to change, and the `onNote`-only reason is exactly the invisible seam (`scheduler/index.ts:1043-1049`).
- **Exact fix:** In `zoneWorkOrderSlice`/`WorkOrderObservation`, add `coverageCellM`, `doneRuns` (bounded), `committedZones`, and `maskFallbackReason` (populated when `advanceWorkOrder` falls back). Persist the reason on `WorkOrderCoverage` in `advanceWorkOrder` instead of only emitting it to `onNote`, and expose it through `get_work_orders` and `workOrderCoverageView`.
- **Regression scenario (positive):** an order at `cellM = 1` on a 40-acre field advances and the observation reports `maskFallbackReason: "cells over cap"`, while `doneAcres` still matches worked acres.
- **Regression scenario (negative):** an order at `cellM = 10` on the same field reports `coverageCellM: 10`, non-null `doneRuns`, and no fallback reason.

## FB-05-02 — `cellM = 1` exceeds the cell cap on any field over ~24.7 acres
- **Severity:** Medium
- **Evidence class:** source-verified (arithmetic)
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder` (`:956-958`), `#WORK_ORDER_MASK_CELL_CAP`
- **Why:** 100,000 cells × 1 m² = 100,000 m² ≈ 24.71 acres. Any larger field at 1 m has `grid.cells > cap`, so `coverageGridForOrder` returns `null` and the true cell-mask path is never used at 1 m on realistic fields. The prompt's expectation that `cellM = 1` alone does not trigger fallback is false.
- **Re-verified:** `coverageGridForOrder` still returns `null` when `grid.cells > WORK_ORDER_MASK_CELL_CAP` (`src/farmbench/engine/scheduler/work-orders.ts:957`); 100,000 m² / 4046.8564224 m²/ac = 24.7105 ac (source-verified, arithmetic).
- **Fix assessment:** Needs improvement. Raising `WORK_ORDER_MASK_CELL_CAP` is the wrong lever - the cap is a memory/CPU risk control and a 1 m mask on a 40-acre field is ~1.6M cells. Prefer documenting 1 m as small-field-only and returning a reason (see FB-05-03), with an optional explicit clamp of `cellM` upward carrying a note.
- **Exact fix:** Either document 1 m as small-field-only, or decouple the cap from raw cell count for 1 m (e.g., raise `WORK_ORDER_MASK_CELL_CAP` or clamp `cellM` upward with a note when the synthesized square grid would exceed the cap). Have `coverageGridForOrder` return a reason instead of bare `null`.
- **Regression scenario (positive):** a 10-acre field at `cellM = 1` yields a non-null grid (40,469 cells) and mask runs.
- **Regression scenario (negative):** a 40-acre field at `cellM = 1` yields `null` plus a `cells over cap` note, not a silent band fallback.

## FB-05-03 — Unsupported `cellM` silently falls back to permille bands
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder` (`:930-931`), `#advanceWorkOrder` (`:1263-1272`), `#createWorkOrder` (`:619`)
- **Why:** `createWorkOrder` stores any caller `cellM`. For values outside {1,5,10} the grid is `null`, and the advance path only notes when `cells > cap`, so a small field gets permille bands with no explanation.
- **Re-verified:** `createWorkOrder` stores `input.cellM ?? 10` with no membership check (`src/farmbench/engine/scheduler/work-orders.ts:619`); the grid gate is `cellM !== 1 && cellM !== 5 && cellM !== 10` (`:931`); the null-grid branch notes only when `cells > WORK_ORDER_MASK_CELL_CAP` (`:1264-1270`) (source-verified).
- **Fix assessment:** Valid as written, with one caveat: validate only on create. Persisted orders may already carry an unsupported `cellM`, so the read/advance path must stay tolerant and note the reason instead of throwing during a tick.
- **Exact fix:** Validate `cellM ∈ {1,5,10}` in `createWorkOrder`/`normaliseZoneInput` and reject otherwise; and in the `grid === null` branch, always note the reason (`unsupported cellM` vs `cells over cap`).
- **Regression scenario (positive):** creating an order with `cellM = 3` is rejected with a validation error.
- **Regression scenario (negative):** a legacy order with `cellM = 10` still advances with no note.

## FB-05-04 — `MAX_COVERAGE_COLS` documented as a 100000-column cap but is 316 and unread
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#MAX_COVERAGE_COLS` (`:883-885`); `lat.md/scheduler.md:33`
- **Why:** The doc says columns exceeding `MAX_COVERAGE_COLS = 100000` force the permille path. The constant is `floor(sqrt(100000)) = 316`, and no code reads it (the grid check uses total cells).
- **Re-verified:** `MAX_COVERAGE_COLS = floor(sqrt(100_000)) = 316` (`src/farmbench/engine/scheduler/work-orders.ts:883-885`) has no reader anywhere in `src/` (grep). `lat.md/scheduler.md:33` still publishes the 100,000-column claim, while `lat.md/spatial-internals.md:59` already calls it legacy-tolerant and non-constraining - the two docs disagree (source-verified).
- **Fix assessment:** Valid as written for the doc correction. Deleting the constant is an API removal (it is exported through the public barrels), so it needs a barrel/manifest update rather than a bare delete.
- **Exact fix:** Correct `lat.md/scheduler.md:33` to describe the total-cell check, or delete `MAX_COVERAGE_COLS` if it is dead; do not keep a published constant with no live caller.
- **Regression scenario (positive):** documentation states the 100,000-cell check only.
- **Regression scenario (negative):** a wide, shallow field with >316 columns but <100,000 cells still takes the mask path.

## FB-05-05 — Sort comparator includes `dueDay` before `createdTick`
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency` (`:1452-1468`)
- **Why:** The documented tie-break is created tick then id; the code sorts by `dueDay` first (undated last), then `createdTick`, then id. Same-priority, same-tick orders can dispatch out of id order.
- **Re-verified:** `compareWorkOrderUrgency` still orders by `dueDay`, then `createdTick`, then id (`src/farmbench/engine/scheduler/work-orders.ts:1459-1466`) (source-verified).
- **Improved fix:** If due-date urgency is kept, compare `absoluteDueDay(order)` (`work-orders.ts:1529-1532`, which folds in `dueYearIndex`) instead of the raw `dueDay`; raw `dueDay` resets at the crop-year boundary, so a year-2 order due day 5 sorts ahead of a year-1 order due day 10. Otherwise document the `dueDay` key as part of the deterministic contract. Regression: an overdue year-1 order dispatches before a not-yet-due year-2 order of equal priority.
- **Exact fix:** Either document the `dueDay` key as part of the deterministic contract, or move `dueDay` after `createdTick`/id if urgency-by-due-date is not intended.
- **Regression scenario (positive):** with the documented order, two same-priority same-tick orders dispatch by id.
- **Regression scenario (negative):** an earlier-due order with a larger id still dispatches first if due-date urgency is intended.

## FB-05-06 (mentioned in stage 3) is folded into this Low note
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts#preemptQueuedOrder` (`:1481-1517`)
- **Why:** It preempts by machine binding even when the block was operator-only. `queueWorkOrder` releases both, so a resource is freed, but the victim may not be the operator holder.
- **Re-verified:** `preemptQueuedOrder` still filters candidates to `machineId !== null` and passes only `machineId: candidate.machineId` (`src/farmbench/engine/scheduler/index.ts:1490-1511`); `preemptForHigherPriority` preempts every active lower-priority order holding either named resource (`work-orders.ts:1582-1601`) (source-verified).
- **Fix assessment:** Needs improvement. Passing both ids would preempt two different orders at once (one machine holder, one operator holder). Pass only the scarce resource that actually failed the dispatch attempt, and rank candidates by holding it.
- **Exact fix:** Pass both `machineId` and `operatorId` of the blocked incoming order (or the scarce resource that failed) into `preemptForHigherPriority`, and rank candidates by whether they hold that scarce resource.
- **Regression scenario (positive):** when no qualified operator is free, the order holding that operator is the one preempted.
- **Regression scenario (negative):** an unrelated machine-only order keeps running when the block is operator-only and another operator holder exists.

---

## New findings (enhancement pass)

## NEW-01 - Adjacent zone column slices can overlap because `c0` floors and `c1` rounds
- **Severity:** Low
- **Evidence class:** source-verified (arithmetic)
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageColumnSlices` (`:966-980`)
- **Why:** `c0 = floor(startFrac * cols)` but `c1 = round(endFrac * cols)`. When a zone boundary lands at a fractional column >= .5 (e.g. zone 1 ends at 33.7 of 100 columns), zone 1's `c1` is 34 while zone 2's `c0` is 33, so column 33 belongs to both slices. `rasterizeOrderCoverage` paints each slice with its own zone's `progressM`, so the shared column ends up at the maximum of the two zones' progress rather than the correct per-zone prefix - the mask overstates the less-progressed zone by one column of cells. Stage 4's claim that slices are "disjoint by construction" is therefore wrong.
- **Exact fix:** Compute boundaries once, cumulatively: `c0_i = c1_{i-1}` with `c1_i = clamp(round(cumulativeAcres/orderAcres * cols))`, so slices tile the grid exactly. Add a unit check `slices[i].c1 === slices[i+1].c0`.
- **Regression scenario (positive):** zones of 33.7 and 66.3 acres on a 100-acre order with 100 columns produce `[0,34)` and `[34,100)`, and no column is painted twice.
- **Regression scenario (negative):** a single-zone order still produces `[0, cols)` and is unchanged from legacy.

## NEW-02 - A persisted coverage polygon freezes `doneRuns` on later advances
- **Severity:** Low (latent; opt-in polygon path, no live caller today)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (`:1211-1232`, `:1281`)
- **Why:** When `coverage.polygon` is present it is reused as `suppliedPolygon` (`:1211-1214`) and never recomputed from the new `zoneProgress`, while it is written back to the order on every advance (`:1281`). The first advance that derives `zoneStepPolygon` freezes the mask; later progress changes `doneAcres` but not `doneRuns`. `lat.md/spatial-internals.md:59` confirms no live caller enables the flags today, but the persisted polygon makes the stale path self-perpetuating once set.
- **Exact fix:** Only reuse a supplied polygon when it was supplied for this call; otherwise recompute `zoneStepPolygon(grid, zones, zoneProgress, order.acres)` each advance (recompute-not-append, same contract as the non-polygon path).
- **Regression scenario (positive):** two successive advances with a polygon enabled produce masks for the increasing progress prefix.
- **Regression scenario (negative):** an order with no polygon and no option still takes `rasterizeOrderCoverage` unchanged.

## Enhancement pass summary
- FB-05-01: Confirmed (Medium). Fix valid as written.
- FB-05-02: Confirmed (Medium). Fix needs improvement (do not raise the cap).
- FB-05-03: Confirmed (Medium). Fix valid with create-only validation.
- FB-05-04: Confirmed (Low). Fix valid; deletion needs a barrel update.
- FB-05-05: Confirmed (Low). Fix improved to use `absoluteDueDay`.
- FB-05-06: Confirmed (Low). Fix improved to pass only the scarce resource.
- NEW-01: New (Low) - overlapping zone column slices.
- NEW-02: New (Low, latent) - persisted polygon freezes later masks.
- Totals: 6 confirmed, 0 corrected, 0 invalidated, 2 new. Verdict unchanged: Partially functional.
