# Stage 5 — Nightly wiring

Question: is blowout evaluated each night in the agronomy loop, not just on demand?

## Design intent

`lat.md/land-water.md` and `lat.md/season-workflows.md` place drainage events on the Night close of the four-phase clock.

## What works (source-verified)

- `agronomy.ts` calls `settleFieldWeatherAndSoil`; `agronomy-field-weather.ts:126-198` runs the blowout roll on each agronomy tick, emits one deduplicated `TILE_BLOWOUT` notice (`:156-169`) and queues a `repair_tile` work order with the engine-derived cost (`:182-195`). `repairPending` (`:131-137`) suppresses duplicate rolls while a repair is open.

## What is broken / missing for an AI agent

- **F-05:** the roll uses `uniform(seed,'weather', yearIndex*365 + day, 'tile-blowout:<fieldId>', 0)` (`:146-152`). Multiple agronomy ticks in the same day produce the *same* roll, so the event is gated by RNG-coordinate coincidence rather than a stamped once-per-day evaluation, and early ticks can bank a blowout before the day's weather is final.
- `yearsSinceInstall` is not passed to `stormTileBlowoutProbability` (`:139-145`), so nightly risk ignores tile age.

## How to fix

Stamp `lastBlowoutEvaluatedDay` on the drainage record, gate the roll on it, and pass `yearsSinceInstall`. Keep the existing notice dedup and `repairPending` guard.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `agronomy.ts` calls `settleFieldWeatherAndSoil`; `agronomy-field-weather.ts:126-198` runs the blowout roll on each agronomy tick, emits one deduplicated `TILE_BLOWOUT` notice (`:156-169`) and queues a `repair_tile` work order with the engine-derived cost (`:182-195`). `repairPending` (`:131-137`) suppresses duplicate rolls while a repair is open. Governing symbols re-verified in `src/`: `blowoutProbabilityForField`, `runoffForField`. Leading caveat: [High] the profit lens prices soil fertility, direct repair can charge twice and repair never restores the waterway.
