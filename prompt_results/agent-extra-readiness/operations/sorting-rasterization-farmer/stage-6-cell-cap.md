# Stage 6 - Cell cap

Pushing total cells past `WORK_ORDER_MASK_CELL_CAP` (100000): does `coverageGridForOrder` return `null` while the advance path logs a cell-count fallback note?

## What works

- `coverageGridForOrder` returns `null` when `grid.cells > WORK_ORDER_MASK_CELL_CAP` (`src/farmbench/engine/scheduler/work-orders.ts:888,969-973`), and also for a non-1/5/10 `cellM`, non-positive acres or invalid geometry (`:946-968`).
- `advanceWorkOrder` handles the null grid by recomputing cells from area/`cellM` and noting the reason through `onNote`: `unsupported cellM` for a legacy resolution, `${cells} cells over cap` for the cell cap (`:1286-1299`), then using `permilleBandsForProgress`.
- The note reaches the same live effect stream as the run-cap note (`src/farmbench/engine/scheduler/index.ts:1108-1125`), and progress math stays acres-exact (`:1300`).
- Boundary semantics: exactly 100,000 cells keeps the mask; 100,001 falls back. For the square synthesis `cells ≈ acres * 4046.856 / cellM²`, the thresholds are ~24.71 acres at 1 m, ~617.8 at 5 m, ~2,471 at 10 m.

## What is broken or missing

- **`FB-05-01` (Low): the documented column cap is not enforced and `MAX_COVERAGE_COLS` has no caller.** `MAX_COVERAGE_COLS` is `floor(sqrt(WORK_ORDER_MASK_CELL_CAP))` = 316 (`:896-898`), but `lat.md/scheduler.md#Coverage and zones` claims `coverageGridForOrder` returns null when "columns exceed MAX_COVERAGE_COLS = 100,000" - both the value and the enforcement are wrong. A source grep finds no use of `MAX_COVERAGE_COLS` outside its declaration, and `coverageGridForOrder` checks only `grid.cells`. A long, narrow order (e.g. 400 m x 200 m at 1 m = 80,000 cells, 400 columns) keeps masking with columns above 316.
- The null reason is re-derived from area, not from the actual grid geometry: with real field geometry supplied, rounding can make `grid.cells` exceed the cap while the area-derived note reports a smaller count (`:1242-1245` vs `:1286-1298`).
- **`FB-05-02` (Low): `cellM = 1` alone triggers the cap** for orders over ~24.71 acres, so the 1 m mask path is dead for standard fields (see stage 4).

## How to fix

- `FB-05-01`: either enforce `if (grid.cols > MAX_COVERAGE_COLS) return null;` in `coverageGridForOrder` (and note the column reason in the advance path), or delete the constant and correct the doc to the real column bound.
- Note the actual `grid.cells`/`grid.cols` when the null branch runs.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:888-898,928-974,1286-1300`; `src/farmbench/engine/scheduler/index.ts:1108-1125`.
- `lat.md/scheduler.md#Coverage and zones`; `lat.md/spatial-internals.md#Cell addressing and hashing`.
- Runtime: not re-probed (no probe script run).
