# Stage 2 — Storm signal

Question: does a storm raise real blowout risk, and how is it calibrated?

## Design intent

`lat.md/land-water.md#Drainage` says blowout risk is modeled by `tileBlowoutProbability`; `lat.md/weather.md#Field weather` says `stormTileBlowoutProbability` is rolled on a tile with no pending repair, with rain suppressed under drought.

## What works (source-verified + runtime-probed)

- `src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability(input)` (`:451-496`) combines rain push (`rain/120`), slope push (`slope/15`), condition penalty, age penalty (up to 0.35), blocked outlet (+0.08) and controlled retention (+0.08), clamped 0..0.9.
- `#stormTileBlowoutProbability(input)` (`:503-542`) computes `stormIntensity = max(min(1, rain/25), min(1, max(0, wind-8)/12))` and returns `min(0.95, base * (1 + stormIntensity * 1.4))`; heavy rain **or** high wind triggers it, ordinary rain barely moves it. **Runtime-probed:** dry+windy (1 mm, 20 m/s, 3% slope) = 0.045 vs storm (40 mm, 15 m/s, 6% slope) = 0.142.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:139-145` feeds `rainMm: drought ? 0 : localWeather.precipMm`, local `windMs`, slope inferred from soil class (C 6%, B 3%, else 1%, `:120-124`) and persisted `tileCondition`/`outletBlocked`, so the probability is field-specific and weather-driven.
- `src/farmbench/engine/observe-views.ts:2232` publishes the same base probability through `get_field_status`, so the agent sees the risk before the roll.

## What is broken / missing for an AI agent

- The storm multiplier (1 + 1.4 × intensity) and the 0.95 cap are provisional constants with no calibrated return interval, unlike `CALIBRATED_EXTREMES`; a careful agent cannot compare expected blowout loss to repair cost from published tables.
- `tileBlowoutProbability` accepts `yearsSinceInstall` but `settleFieldWeatherAndSoil` does not pass it (`:139-145`), so tile aging never raises live risk even though the helper supports it.

## How to fix

- Publish the blowout band and expected annual loss per field in `get_drainage_risk`.
- Persist and pass tile install year so the age penalty reaches live rolls.
