# Stage 2 — Correlated storm draw

**Design intent.** `lat.md/weather.md#Field weather` states convective-rain correlation decays as `exp(-d/8.5 km)` (`SPATIAL_WEATHER_CORRELATION`); the previous audit called it test-only.

**Exposed / reachable / functional**

- **Live in standard runs.** `convectiveCellForDay` (`src/farmbench/engine/weather.ts:280-296`) draws a seeded cell centroid and intensity on the `weather` stream each day; `fieldWeather` (`:612-668`) computes field-to-cell distance and calls `convectiveRainCorrelation(distanceKm)` (`:634`, definition `src/farmbench/engine/calibrated-weather.ts:243-250`).
- The correlation actually scales rain: `precipFactor = stratiformShare*residual + convectiveShare*(0.2 + 1.6*correlation)` (`weather.ts:638-640`), so nearby fields receive similar convective rain and distant fields diverge; `convectiveCellIntensity` is published on `DailyWeather` (`:400`).
- `fieldWeather` is called by `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts:61-67`) on every field tick and by `agronomy.ts:1244-1250` for zones, so it is not dead code.

**Broken / missing for an AI agent**

- `SPATIAL_WEATHER_CORRELATION.minimumTemperatureCorrelation/minimumSolarCorrelation` (0.98; `calibrated-weather.ts:236-240`) have **no production consumer** (`spatialCorrelationPasses` at `:253-262` is test-only), so the countywide part of the calibration is inert.
- The cell centroid/intensity used by settlement are not published in `buildObservation` or `get_field_microclimate`; the agent sees resulting field rain but cannot verify the draw or plan a diversified footprint from the storm geometry.
- `weatherForField` (`weather.ts:685-708`) — the convenience composition of regional + field weather — is used only in a read tool (`registry/observability.ts:1007`), not in settlement; settlement calls `weatherForRunDay` then `fieldWeather` directly. They agree today, but there is no single enforced choke point.

**Fix.** Publish `convectiveCellIntensity` and per-field correlation in the weather view, wire `spatialCorrelationPasses` into a calibration/read check, and route settlement through `weatherForField`.
