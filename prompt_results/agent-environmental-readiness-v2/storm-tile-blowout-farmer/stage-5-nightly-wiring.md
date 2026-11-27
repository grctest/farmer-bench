# Stage 5 — Nightly wiring

Question: is blowout evaluated each night in the agronomy loop, not just on demand?

## Design intent

`lat.md/weather.md#Per-field weather and soil settlement` states tile hazards are resolved in `settleFieldWeatherAndSoil` with a `weather`-stream roll and a single notice.

## What works (source-verified)

- `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `settleFieldWeatherAndSoil({...})` in the per-field loop at `:866`, so the hazard is evaluated on every agronomy tick (the standard system runs each phase/day, `lat.md/crops.md#Crop development`).
- `agronomy-field-weather.ts:125-198` gates the roll on `tileInstalled === true`, `tile !== null`, `tileBlowout !== true` and no pending repair work order (`:131-137`), computes the storm probability, rolls `uniform(seed, 'weather', yearIndex*365 + day, 'tile-blowout:<fieldId>', 0)` (`:146-152`), applies the blowout, emits one `TILE_BLOWOUT` notice (`:156-169`) and queues `repair_tile` (`:170-195`).
- The RNG coordinate is year/day/field (not phase), so multiple phase ticks in one day produce the same roll and cannot spam blowouts; `tileBlowout === true` also blocks repeats.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` consumes the returned `drainage` (`:1052`) and writes soil water via the sole drainage flux (`:273-292` in the field-weather helper), so the nightly wiring reaches state.

## What is broken / missing for an AI agent

- The roll uses **full-day** `localWeather.precipMm` (`:140`) even though precipitation is divided by four for the quarter-day soil flux (`lat.md/weather.md#Per-field weather and soil settlement`); the blowout hazard is therefore a daily-rate roll evaluated up to four times, deduped only by the identical RNG coordinate. If the coordinate convention changes, risk would quadruple silently.
- `drought ? 0 : precipMm` suppresses rain risk but not wind risk (`:140` vs `stormTileBlowoutProbability:519-521`), so a drought-year derecho can still blow out tile — probably intended, but not disclosed to the agent.

## How to fix

- Move the roll to a once-per-day Night gate with an explicit `lastBlowoutEvaluatedDay` stamp rather than relying on RNG-coordinate coincidence.
- Document the drought/wind behavior in `get_drainage_risk`.
