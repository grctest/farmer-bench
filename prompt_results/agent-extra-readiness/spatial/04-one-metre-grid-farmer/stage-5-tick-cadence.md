# Stage 5 — Tick cadence

Question: check `gridTickEnabled` and `GRID_TICKS_PER_YEAR`; does a 365-day, four-phase season advance the grid the full 1,460 ticks?

## Source evidence

- `GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR` (`grid-tick.ts:144`), and `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR × PHASES_PER_DAY = 365 × 4 = 1,460` (`src/farmbench/core/calendar.ts`, `lat.md/simulation.md#Absolute day and horizons`).
- `gridTickEnabled` (`grid-tick.ts:344-350`) is true when any field has both `gridRef` and `zones`.
- `applyGridTickToState` is called at the tail of the agronomy system on every phase (`agronomy.ts:2219`), and agronomy runs once per phase in `CANONICAL_SYSTEM_ORDER` (`lat.md/simulation.md#Tick ordering`).
- Therefore a full year gives 1,460 agronomy calls and, for a grid-enabled run, 1,460 grid ticks (M/A/E update, Night close).
- The per-tick nutrient demand slice is `totals / GRID_TICKS_PER_YEAR` (`grid-tick.ts:788-802`), so the annual uptake sums to the crop total.

## What is missing

- The grid tick runs even at Night for fallow fields (dirty bits are cleared) and skips only when `gridTickEnabled` is false. There is no per-run counter exposed to assert "1,460 advanced"; `GridFieldStats` is per tick.
- `GRID_TICKS_PER_YEAR` is a season constant; a run shorter than 365 days simply ticks fewer times, which is correct but means the constant is a denominator, not an enforced horizon.

## Assessment

The cadence arithmetic is correct: four phases × 365 days. Whether exactly 1,460 ticks execute in a given run is a runtime fact and was **not re-probed**.

Runtime behavior: **not re-probed**.
