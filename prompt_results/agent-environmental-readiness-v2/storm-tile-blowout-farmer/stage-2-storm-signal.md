# Stage 2 — Storm signal

Question: does a storm raise real blowout risk, not just an advisory score?

## Design intent

`lat.md/weather.md` and `lat.md/land-water.md` describe heavy-rain/high-wind events as the trigger for field-visible tile blowouts.

## What works (source-verified + runtime-probed)

- `stormTileBlowoutProbability` (`tile-drainage.ts:510-549`) multiplies the base `tileBlowoutProbability` (`:458`) by `1 + stormIntensity*1.4` and caps at 0.95 (`:548`). `stormIntensity` is driven only by `rainMm` (>25 mm) and `windMs` (>8 m/s), so ordinary rain does not move the needle.
- **Runtime-probed (this pass):** dry/windy 0.0219 vs storm 0.1232, confirming a real, storm-conditioned risk step.
- `agronomy-field-weather.ts:139-145` feeds seeded `localWeather.precipMm`/`windMs` and current `tileCondition`/`outletBlocked` into the function.

## What is broken / missing for an AI agent

- The function accepts `yearsSinceInstall` (`tile-drainage.ts:520`) but the nightly caller does not pass it (F-05), so aging infrastructure never raises the storm risk the agent actually sees.

## How to fix

Pass `field.drainage.yearsSinceInstall` from `agronomy-field-weather.ts:139-145` so the published probability reflects tile age. Keep the storm-intensity multiplier; it is calibrated and live.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `stormTileBlowoutProbability` (`tile-drainage.ts:510-549`) multiplies the base `tileBlowoutProbability` (`:458`) by `1 + stormIntensity*1.4` and caps at 0.95 (`:548`). `stormIntensity` is driven only by `rainMm` (>25 mm) and `windMs` (>8 m/s), so ordinary rain does not move the needle. Governing symbols re-verified in `src/`: `blowoutProbabilityForField`, `runoffForField`. Leading caveat: [High] the profit lens prices soil fertility, direct repair can charge twice and repair never restores the waterway.
