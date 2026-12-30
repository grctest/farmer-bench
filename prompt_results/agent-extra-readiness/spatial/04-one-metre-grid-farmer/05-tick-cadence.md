# 05 — Tick cadence

**Question:** check `gridTickEnabled` and `GRID_TICKS_PER_YEAR`; does a 365-day,
four-phase season advance the grid the full 1,460 ticks?

## Source

- `src/farmbench/engine/spatial/grid-tick.ts#GRID_TICKS_PER_YEAR` (line 115) is
  `TICKS_PER_CROP_YEAR` = `PHASES_PER_DAY * DAYS_PER_CROP_YEAR` = 4 × 365 =
  1,460. It also sets the per-tick nutrient demand slice
  (`grid-tick.ts#updateDirtyChunks`, lines 1083/1096/1097).
- `gridTickEnabled` (line 612) returns true when any field has both a `gridRef`
  and `zones`. `applyGridTickToState` (line 1577) returns the input state by
  reference when disabled.
- `applyGridTickToState` is called at the tail of the agronomy system
  (`src/farmbench/engine/agronomy.ts:2467`), i.e. once per `runTick`
  (`src/farmbench/engine/tick.ts#runTick`, canonical order).
- Every phase runs the water/ET/GDD/nutrient slice over dirty chunks; at Night
  the tick runs the fourth slice *before* closing `q_day` (comment in
  `applyGridTickToState`).

## Runtime evidence (`--seed 1`)

From `probes/probe-02-allocation-tick.seed1.out`:

| Check | Value |
|---|---|
| `GRID_TICKS_PER_YEAR` | 1460 |
| `TICKS_PER_CROP_YEAR` | 1460 |
| `PHASES_PER_DAY` / `DAYS_PER_CROP_YEAR` | 4 / 365 |
| `gridTickEnabled(state)` | true |
| clock ticks after one day (3 `end_phase` calls) | 0 → 1 → 2 → 4 |
| ticked phases observed | morning, afternoon, night (evening + night bundled in the evening→day-2 transition: ticks 2→4) |
| live grid checksum | `b657016d` (morning) → `162aaada` (afternoon) → `c0730ab2` (night) |
| same-seed replay of that day | `c0730ab2` (identical) |

So a 365-day year calls the grid tick 1,460 times (four per day), the raster
bytes change within a day, and the result is deterministic.

## Caveats found

1. **Dirty gating:** after the first day the chunks are clean on a fallow,
   rain-free field (probe 2 step 3: `dirtyBefore: 0`, checksum unchanged). The
   docs' claim that "a 365-day year applies all 1,460 slices like the scalar
   path" (`lat.md/spatial-realism.md#Grid truth`) is only true over dirty
   chunks — chunks marked at allocation, by work, rain, hail or a zone commit.
   On a dry, unworked field the tick is a no-op. `closeDayCell` skips
   zero-weight chunks instead of collapsing `qDay` to 0, so this is a
   performance gate rather than a correctness bug, but the doc sentence
   overstates the coverage.
2. **No ruleset branch:** `gridTickEnabled` never checks a ruleset (docs say it
   returns false for `standard`); see finding F2.

## Verdict

**Pass with a doc caveat.** The constant is exactly 1,460, the grid tick is
wired into `runTick` through the agronomy system, and a day advances the grid
four times (morning, afternoon, evening, night) with a changed checksum that
replays identically.
