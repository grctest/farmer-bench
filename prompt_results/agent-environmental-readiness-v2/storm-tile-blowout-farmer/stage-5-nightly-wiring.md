# Stage 5 — Nightly wiring

Question: is blowout evaluated each night in the agronomy loop, not just on demand?

## Design intent

`lat.md/weather.md` states tile hazards are resolved in `settleFieldWeatherAndSoil` with a weather-stream roll and a single notice.

## What works (source-verified)

- `agronomy.ts:866` calls `settleFieldWeatherAndSoil` in the per-field loop; `agronomy-field-weather.ts:125-198` gates on tile installed/no pending repair, computes the storm probability, rolls `uniform(seed,'weather', yearIndex*365 + day, 'tile-blowout:<fieldId>', 0)`, applies the blowout, emits one `TILE_BLOWOUT` notice and queues `repair_tile`.

## What is broken / missing for an AI agent

- **F-05:** the roll is evaluated on every agronomy phase tick and deduped only by identical RNG-coordinate coincidence, not by an explicit once-per-day stamp; `yearsSinceInstall` is not passed so tile age is ignored.

## How to fix

Add a `lastBlowoutEvaluatedDay` stamp for a true once-per-day roll and pass tile age.
