# Stage 2 — Correlated storm draw

Scope: do convective cells produce distance-decayed rain across nearby fields?

## Promise from the docs

`lat.md/weather.md` — convective rain correlation decays as `exp(-d/8.5 km)` through `calibrated-weather.ts#convectiveRainCorrelation`; countywide temperature/solar floors live in `SPATIAL_WEATHER_CORRELATION`; `dailyWeather` adds a convective gust when cell intensity exceeds 0.55.

## What the code actually does

- `src/farmbench/engine/weather.ts#convectiveCellForDay` draws a day's storm centroid inside ±5,000 m (extent 10,000 m) and an intensity in `[0,1]` on the shared `weather` stream (`'convective-cell'`, salts 0–2).
- `src/farmbench/engine/weather.ts#fieldWeather` computes `distanceKm = hypot(location - cell) / 1000`, `correlation = convectiveRainCorrelation(distanceKm)`, and on a wet day blends `stratiformShare * residual + convectiveShare * (0.2 + 1.6 * correlation)`, where `convectiveShare = weather.convectiveCellIntensity`.
- `src/farmbench/engine/calibrated-weather.ts#convectiveRainCorrelation` is exactly `Math.exp(-distanceKm / SPATIAL_WEATHER_CORRELATION.convectiveRainDecayKm)`; the decay constant is 8.5 km and `SPATIAL_WEATHER_CORRELATION` carries the two 0.98 temperature/solar floors.
- `assertSpatialWeatherCorrelationFloors` is called from `src/farmbench/engine/weather.ts#createClimateSystem`, so the floors are asserted on every climate-system build (the former dead-assert gap is closed).
- `src/farmbench/engine/spatial/weather-field.ts#cellGeometryFor` reuses the same correlation for per-cell geometry.
- `src/farmbench/engine/weather.ts#weatherYearFor` has **zero** production callers (`rg` finds only its declaration).

## Runtime probe (seed 1, `runtime-probed`)

Distance-decay formula and the day draw were exercised directly:

| Check | Result |
|---|---|
| `r(0 km)` | 1.000 |
| `r(1 km)` | 0.889 |
| `r(2.5 km)` | 0.745 |
| `r(5 km)` | 0.555 |
| `r(8.5 km)` | 0.368 |
| `r(14.14 km)` | 0.189 |

A wet convective day (seed 1, intensity 0.79, regional 2.1 mm) produced `fieldWeather` 3.3 mm at +0.5 km from the cell, 2.4 mm at +4 km, 1.4 mm at +12 km. A second day (intensity 0.78) produced 0.9 / 0.7 / 0.4 mm.

## What works

- The correlation is genuinely distance-decayed at the documented 8.5 km scale (`runtime-probed`).
- The storm centroid/intensity draw is seeded on the shared `weather` stream and is deterministic per (seed, day).
- The countywide floors are asserted when the climate system is built; a drift below 0.98 fails closed.

## What is broken or missing

1. **`standardCellWeatherFor` is an uncalled second authority** (F-03, High). `src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor` reimplements the same `(0.3 + 1.4 * correlation) * residual` precip factor and the profile delta, but is referenced only by tests and `src/farmbench/validity/authority-map.ts`. If the live formula changes it will drift silently.
2. **Wet/dry state is regional, not spatial** (F-02, High). `dailyWeather` returns one `isWetDay` for the whole farm; `fieldWeather` only modulates the *amount* on wet days through `convectiveShare`. In seed 1, 136 wet days were shared by all fields; only 20 of them differed by >0.5 mm between `F-001` and `F-003` (6.22 km apart, correlation 0.48). The daily precipitation Pearson correlation across fields 2–6 km apart was 0.973–0.996. So the "neighbouring fields flood or dry together" premise holds for timing; diversification only changes amount.
3. **`weatherYearFor` is dead** (F-06, Medium). It is exported and documented as a year path but has no caller; the live full-year path is `weatherForRunDay`/`weatherForStateRead` day by day.

## Fixes

- Delete `standardCellWeatherFor` (and the `standard?` bypass in `cellWeatherInputs`), or make it delegate to `cellDelta`/`cellWeatherInputs`; update `tests/unit/engine/weather.test.ts` and the authority map.
- Make the convective portion spatially decisive: draw per-field wet/dry for the convective share (e.g. a seeded spatial wet mask or Bernoulli per field keyed on storm distance), leaving the stratiform share shared. Re-run `spatialConvectiveRain` calibration so far fields do not share a 0.97 daily-precip correlation. Add a regression test asserting the daily precipitation correlation of two far fields is materially below the near-field correlation.
- Wire `weatherYearFor` into the reporting/preview path that needs a full-year regional path, or delete it.

## Evidence

- `Runtime-probed`: `r(d)` table and near/mid/far `fieldWeather` amounts; seed-1 daily precipitation correlation and shared dry streak.
- `Source-verified`: `convectiveCellForDay`, `fieldWeather`, `convectiveRainCorrelation`, `SPATIAL_WEATHER_CORRELATION`, `assertSpatialWeatherCorrelationFloors` call in `createClimateSystem`, zero-caller `standardCellWeatherFor` and `weatherYearFor`.
