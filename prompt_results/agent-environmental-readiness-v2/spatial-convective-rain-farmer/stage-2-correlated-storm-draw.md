# Stage 2 - Correlated storm draw

Question: do convective cells produce distance-decayed rain across nearby fields?

## Design intent

`lat.md/weather.md`: "Convective rain correlation decays as exp(-d/8.5 km) via `convectiveRainCorrelation`, with countywide temperature/solar thresholds in `SPATIAL_WEATHER_CORRELATION` (both floors 0.98)." `lat.md/spatial-realism.md` describes the spatial layer as per-cell weather on a 1 m grid.

## What works

- `convectiveRainCorrelation` (`src/farmbench/engine/calibrated-weather.ts:257`) returns `exp(-distanceKm / 8.5)`, and rejects non-finite/negative distances. Distance decay is genuinely exponential.
- `SPATIAL_WEATHER_CORRELATION` (`calibrated-weather.ts:250`) publishes `convectiveRainDecayKm: 8.5`, `minimumTemperatureCorrelation: 0.98`, `minimumSolarCorrelation: 0.98`.
- `assertSpatialWeatherCorrelationFloors` (`calibrated-weather.ts:278`) is called when the climate system is built (`src/farmbench/engine/weather.ts:1269`), so a drifted floor fails the run.
- `convectiveCellForDay` (`weather.ts:334`) draws one storm centroid and intensity per day on the shared `weather` stream; `fieldWeather` and `cellGeometryFor` both consume it.

## What is broken or missing for an AI agent

- The temperature/solar "correlations" are asserted but never modeled. The only consumer of `minimumTemperatureCorrelation`/`minimumSolarCorrelation` is `spatialCorrelationPasses` inside the assertion, which is called with `convectiveRainCorrelation(0) === 1`. The check is therefore self-referential: it can only fail if someone lowers the constants below 0.98. No simulation path applies a distance-decayed temperature or solar field across fields; each field's temperature offset is independent noise (`uniform(seed, 'weather', day, fieldId, 0)` in `fieldWeather`).
- The decay length 8.5 km is documented as a countywide target but has no provenance tag or evidence status in `SPATIAL_WEATHER_CORRELATION`, so an agent cannot tell whether it is calibrated or provisional.
- Storm `intensity` is drawn but only used by `fieldWeather`'s convective share; the grid path ignores it (see stage 3).

## How to fix

- Either implement a real distance-decayed temperature/solar correlation in `fieldWeather`/`cellGeometryFor`, or drop the temperature/solar floors from `SPATIAL_WEATHER_CORRELATION` and stop asserting them. Do not keep a self-referential assertion.
- Annotate `convectiveRainDecayKm` with its calibration provenance and expose it through an observation read.
- Use `ConvectiveCell.intensity` consistently in both `fieldWeather` and `cellDelta`.
