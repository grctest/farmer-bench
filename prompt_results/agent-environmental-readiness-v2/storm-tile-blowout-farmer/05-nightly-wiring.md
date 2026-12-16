# Stage 5 — Nightly wiring

Question: is blowout evaluated each night in the agronomy loop, not just on demand?

## What works

- **source-verified** `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  resolves tile hazards: when a tile is installed, intact and has no pending repair it rolls
  `stormTileBlowoutProbability` (rain suppressed under drought) on the `weather` stream with
  `uniform`, applies `applyTileBlowout`, emits one `TILE_BLOWOUT` notice and queues the repair
  order. lat.md `weather#Per-field weather and soil settlement` documents the same wiring.
- **source-verified** this runs inside the agronomy system in the canonical tick order, so it
  is reachable from the season loop, not a tool-only path.

## Gaps

- The blowout check is skipped while a repair order is pending, but the order can be paused or auto-cancelled after 21 days; the field then stays blown with no order and no alert re-issue (the notice id is day-keyed, so a new one can fire, but only if the tile is intact - `tileBlowout` remains true).
- There is no storm intensity input from the event system; the "storm" boolean is the only weather link.

## Fix

- Re-issue the blowout alert when a blown tile has no live repair order, and pass the active storm's severity into `blowoutProbabilityForField`.
