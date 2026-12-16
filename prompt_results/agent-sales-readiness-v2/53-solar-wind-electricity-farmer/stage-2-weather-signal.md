# Stage 2 - Weather signal

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/weather.ts#dailyWeather`, `#weatherForRunDay`, `src/farmbench/tools/registry/diversification.ts#regimeWeatherForDay` (60), `src/farmbench/engine/diversified-enterprises.ts#energyKwhForDay` (108), `#energySeasonSolarMjTotal` (826).

## What works

- `dailyWeather` produces a per-day `solarMj` that varies with the seeded path and climate regime.
- The settlement tool sums it for every day of the season through `energySeasonSolarMjTotal`, using the same `weatherForRunDay` source agronomy reads with the authoritative run seed (`energyWeatherSeedForState`, which prefers `runConfig.weatherSeed`).
- `energyKwhForDay` converts the season solar total (MJ/m2) into AC kWh with capacity and performance ratio, so solar radiation is a genuine settlement input, not an observation-only value. Wind uses the season mean wind speed through `windResourceMultiplier` and `windSeasonMeanMs`.

## What is broken

The wind path converts mean wind to a bounded multiplier (0.4..1.6) rather than integrating a turbine power curve, so wind output is a coarse band; and a weather generation failure is swallowed to `undefined`, which silently falls back to the clear-sky curve (`:71-73`).

## Fix

Disclose the fallback in the settlement result (e.g. `weatherSource: 'fallback'`) instead of silently substituting; consider a turbine power curve for wind.
