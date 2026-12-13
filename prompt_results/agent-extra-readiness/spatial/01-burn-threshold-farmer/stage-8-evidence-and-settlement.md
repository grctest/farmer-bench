# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the per-cell burn-threshold guarantee holds, or is the mechanic cosmetic?

## Evidence available in source

- Deterministic per-cell weather and soil noise are seed-keyed (`cellDelta` on the `weather` stream, `seedSoils` on the `grid.soil` stream), so a fixed seed reproduces rasters exactly.
- Per-field `GridFieldStats` carry `qDayByZone`, `nutrientQByZone`, `fieldQDay`, dirty counts and checksums (`grid-tick.ts#GridFieldStats`), and `get_grid_status` surfaces them.
- `gridQuality` is persisted in canonical state and enters NAV through `gridQualityFactorFor` and `zoneCropValues`.
- `shardParityNoticeForEntry` emits a parity notice when the opt-in flag is on (`grid-tick.ts#shardParityNoticeForEntry`).

## What evidence cannot currently show

- No probe can show a burn caused by a tool-driven over-application, because the application never changes the raster the burn reads (see stage 3). A fixed-seed year would show a stable `nutrientQByZone` driven by opening soil and uptake, not by the agent's fertilizer.
- No probe can show spray damage in `qDay`, because deposit is never seeded.
- `spatialNutrientSprayThresholdTable` has no consumer, so there is no published artifact asserting parity.

## What a run can show

A `--seed 1` run can demonstrate: deterministic rasters, 1,460 grid ticks per year (`GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR`), closed `q_day` per zone, LOD notices, and NAV sensitivity to `qDayByZone`. It cannot demonstrate the burn-threshold guarantee end to end.

## Assessment

Partially cosmetic: quality closes and settles, but the burn mechanic itself is not reachable from agent tools. The guarantee "per-cell burn thresholds match legacy scalars and never mean-dilute partial coverage" is only half demonstrable (thresholds match; applications and coverage are not).

Runtime behavior: **not re-probed**.
