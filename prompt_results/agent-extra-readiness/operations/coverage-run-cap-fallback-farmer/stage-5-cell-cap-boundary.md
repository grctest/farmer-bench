# Stage 5 - Cell-cap boundary

## Constant and paths

`WORK_ORDER_MASK_CELL_CAP = 100_000` (`src/farmbench/engine/scheduler/work-orders.ts:888`).

- `coverageGridForOrder` returns **null silently** once `grid.cells > WORK_ORDER_MASK_CELL_CAP` (`:970`). Same for a non-standard `cellM`, non-positive acres or invalid geometry (`:943-968`).
- In `advanceWorkOrder`, a null grid enters the else branch (`:1286-1298`), which recomputes cells from `order.acres / cellM²`:
  - unsupported `cellM` -> note `unsupported cellM N`;
  - cells over cap -> note `N cells over cap`;
  - otherwise -> **no note at all**, silent permille fallback.

## So is it silent?

At the helper level, yes (a bare `null` carries no reason). At the `advanceWorkOrder` level the cell-cap case is logged, contrary to the prompt's suspicion - but only because the caller re-derives the reason. The geometry-driven null (when field geometry makes the grid over-cap while area-based cells are under it) falls into the silent branch: `useFieldGeometry` passes `geometry` (`:1238-1245`) but the note computation ignores geometry and uses `order.acres`.

## What works

`doneRuns` falls back to `permilleBandsForProgress` in every null case (`:1298`), so settlement math is unchanged and invariants still hold.

## Fix

Return a discriminated `{ grid } | { reason }` from `coverageGridForOrder` and pass the reason to `noteMaskFallback`, so every fallback is logged exactly once with its true cause (finding F2).
