# Stage 4 — Cold snap

Question: does a freeze burst an un-winterised system?

## What works

- **source-verified** `src/farmbench/engine/water-rights.ts#burstPipeOutcome({winterised,
  overdue, coldSnap, day, yearIndex})` returns `failed: true` with
  `BURST_PIPE_REPAIR_COST_CENTS` and `burstUntilDay = absoluteDay + BURST_REPAIR_WINDOW_DAYS`
  only when not winterised, overdue and cold.
- **source-verified** `agronomy-field-weather.ts:269-275` supplies `coldSnap: frost ||
  localWeather.tMinC < 0`, so the trigger is field-local temperature, not a caller flag. It
  runs only at Night with a real irrigation system.
- **source-verified** the burst is deterministic, not a seeded roll: the same state and clock always burst (the prompt's "burst is deterministic, not seeded").

## Gaps

- The burst check requires `overdue` (day > 280), so a December-like freeze earlier in the year cannot burst a system even if the temperature is far below zero.
- `frost` is passed in by the agronomy tick from its own gate; `tMinC < 0` is the only direct weather term.
- The burst fires at most once per field-year (notice-id dedup), then the field stays broken until repair.

## Fix

- Allow the burst when `coldSnap && !winterised` with a hard-freeze threshold (tMinC < -5) regardless of deadline, and publish the threshold in `get_winterisation_status`.
