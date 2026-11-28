# Stage 2 — Correlated storm draw

Convective cells must produce distance-decayed rain across nearby fields.

**Design intent:** `lat.md/weather.md#Field weather` specifies `exp(-d/8.5 km)` correlation via `convectiveRainCorrelation`; `lat.md/design-decisions.md#Determinism first` requires seed-keyed storms.

**What works (source-verified + runtime-probed):** `convectiveRainCorrelation` (`calibrated-weather.ts:244-251`) and `SPATIAL_WEATHER_CORRELATION.convectiveRainDecayKm = 8.5` (`:237-241`) are live; runtime probe returned 1.0000 at 0 km, 0.3679 at 8.5 km and 0.1353 at 17 km. `convectiveCellForDay` (`weather.ts:280`) supplies a seeded centroid and `fieldWeather` (`:749-752`) multiplies regional rain by the distance-decayed factor.

**What is broken (source-verified, High):** the grid path `cellDelta` (`spatial/weather-field.ts:112-149`) still sets `precipFactor = 0.9 + 0.2 * uniform(...)` with no distance-to-cell term, and `grid-tick.ts:565,575` calls `cellDelta`/`cellWeatherInputs` for realism_v1. The calibrated decay is used only by `fieldWeather` and the dead `standardCellWeatherFor` (`:193`, `:231`). Grid and field paths therefore draw different storm geometries (F-1).

**Verdict:** decay is real and calibrated on the field path; the grid path drops it.
