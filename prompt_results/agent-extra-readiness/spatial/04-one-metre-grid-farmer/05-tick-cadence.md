# Stage 5 — Tick cadence

Question: does a 365-day, four-phase season advance the grid the full 1460 ticks?

## What works

- **source-verified** `GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR` (`grid-tick.ts:113`, derived from
  365 × 4 in `core/calendar.ts:14`), and the per-tick nutrient demand is divided by it
  (`:1020-1034`), so the annual demand is spread over exactly 1460 ticks.
- **source-verified** `applyGridTickToState` is called from the agronomy tick
  (`engine/agronomy.ts:2261`) with `context.completedClock`; the agronomy system runs once per
  phase in `CANONICAL_SYSTEM_ORDER`, so a 365-day season invokes it 1460 times.
- **source-verified** `gridTickEnabled` is checked before the tick, and the LOD guard runs before
  allocation (`lat.md/spatial-realism.md#Grid truth`).
- **source-verified** `validity/performance.ts:466` uses `gridTickEnabled` for the realism domain check.

## Gaps

- The 1460 cadence is implied by the tick system set; no test asserts that a 365-day run calls `applyGridTickToState` exactly 1460 times.

## Fix

- Add a counter/assertion in the grid tick stats and a test over a short horizon scaled to 1460.
