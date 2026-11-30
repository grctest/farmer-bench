# Stage 3 — Calibration (solar farmer)

Verdict: **Works for the generator; observation gap remains** (`F-04`).

## What works

- **[S]** `calibrated-weather.ts#AMES_ANCHOR:18` pins 15.3 MJ/m²/day solar plus Ames precipitation/temperature normals, and `weather.ts#dailyWeather` consumes it (not an arbitrary constant). `lat.md/weather.md#Daily weather` documents the anchor and Markov/Gamma bands.
- **[S]** `diversified-enterprises.ts#fallbackClearSkySolarMj:719-725` anchor-normalises the no-climate fallback using the same `AMES_ANCHOR` and the shared clear-sky mean; `energySeasonSolarMjTotal:732-745` applies it per missing day (`lat.md/enterprise-economics.md#Final energy settlement guards`).
- **[S]** The run seed is published through `run-config.ts#publishWeatherSeed` → `facade.ts#createRun`, so a replay reproduces the solar series.

## What is broken / missing for an AI agent

- **[S]** `F-06`: the clear-sky mean constant is duplicated in `weather.ts:302` and `diversified-enterprises.ts:711`, kept in sync only by a comment — a future edit can silently desynchronise generator and settlement bases.
- **[S]** `F-04`: `amesSolarAnchorGapForRun` (`weather.ts:1666`) has no caller and no observation field.

## Fix

Move the clear-sky mean into `calibrated-weather.ts` and import it in both; publish the season gap and regime multiplier in the weather view.

## Evidence

[S] `src/farmbench/engine/calibrated-weather.ts:18`, `src/farmbench/engine/weather.ts:302,1666-1671`, `src/farmbench/engine/diversified-enterprises.ts:711,719-745`, `src/farmbench/engine/run-config.ts#publishWeatherSeed`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial (`F-04`)** against current source: stage 'Calibration'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_KW`, `GENERATOR_REGISTRATION_FUEL_L`, `solarGddModifier`. Leading caveat: [High] the profit lens is a 1-day availability proxy, payback ignores metered output and mid-season calls settle a full year.
