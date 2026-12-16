# Stage 2 — Storm signal

Question: does a storm raise real blowout risk?

## What works

- **source-verified** `src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability`
  takes rain, wind, slope, tile condition, outlet blocked, outlet control/set day and years
  since install, and returns a bounded probability; `tileBlowoutProbability` is the
  non-storm variant.
- **source-verified** `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`
  is the single field wrapper: it returns 0 without an installed tile, derives slope from
  `slopePctForField(field)`, passes persisted condition/outlet fields, and switches to the
  storm variant when `storm === true` (wind defaulting to 0).
- **source-verified** a blocked outlet and poor condition raise risk, so management changes
  the odds.

## Gaps

- The "storm" flag comes from the agronomy tick's event check, not from actual wind/rain
  thresholds; a windy day without a storm event uses the non-storm formula.
- `yearsSinceInstall` is optional; if the field drainage does not record install year, that
  aging term is skipped.

## Fix

- `agronomy-field-weather.ts#blowoutProbabilityForField`: select the storm variant from
  weather thresholds (e.g. rain ≥ 25 mm or wind ≥ 15 m/s) rather than only an event id.
