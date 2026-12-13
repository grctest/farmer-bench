# Stage 6 — Coverage cap

Question: push a pass past `WORK_ORDER_MASK_CELL_CAP`; does coverage return null with a logged fallback rather than silently claiming full cover?

## Source evidence

- `WORK_ORDER_MASK_CELL_CAP = 100_000` cells and `WORK_ORDER_MASK_RUN_CAP = 512` merged runs (`src/farmbench/engine/scheduler/work-orders.ts:888-890`).
- `coverageGridForOrder` (`work-orders.ts:924-971`) synthesizes a square grid from `order.acres` at `order.coverage.cellM` (default 10) and returns `null` when `grid.cells > WORK_ORDER_MASK_CELL_CAP`.
- In `advanceWorkOrder`, a `null` grid enters the else branch (`work-orders.ts:1294-1300`): it emits the stable note `[work-orders] mask cap exceeded; falling back to permille bands` through `onNote` and sets `doneRuns = permilleBandsForProgress(zones, zoneProgress)`.
- The live scheduler passes a sink that turns the note into a `WORK_ORDER_MASK_FALLBACK` effect (`scheduler/index.ts:1112-1123`), and `applyEffects` commits `emit` effects as notices (`src/farmbench/engine/effects.ts:165-180`).
- Over the run cap (`encoded.length > WORK_ORDER_MASK_RUN_CAP`) the same note fires and the same fallback is used (`work-orders.ts:1280-1285`).

## The 1 m consequence

At 1 m a field of `A` acres has about `A × 4046.86` cells. The cap is reached at ~24.7 acres. Most shipped fields are larger, so at 1 m the true mask path is unavailable and the permille fallback is the normal case, not an edge case.

Also, the cap is checked against the synthetic square grid, not the field's real geometry, unless `coverageGeometryFromFieldEnabled` is passed with geometry (`work-orders.ts:1234-1250`); live `advanceWorkOrder` callers do not pass `coverageOptions` (`scheduler/index.ts:1112`), so the check is approximate.

## Assessment

It does not silently claim full cover: progress stays acres-exact, runs fall back to permille bands and the note is emitted. But at 1 m the degradation is the default, not an exception.

Runtime behavior: **not re-probed**.
