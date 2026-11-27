# Stage 2 — Field resolution

**Question:** does a regional forecast resolve to field-level weather via each field's location and profile?

## Source-verified caller chain

`weatherForField` (`src/farmbench/engine/weather.ts:803-829`) → `weatherForRunDay` (`:1586-1623`, regime-adjusted regional day) → `fieldWeather` (`:730-786`).

- `fieldWeather` validates day 1..365 and matching `weather.day`, draws a field-specific temperature offset on the seeded `weather` stream, computes `location = profile?.locationM ?? fieldLocationFromId(fieldId)` (`:748`), and scales precipitation by convective-cell correlation (`:749-758`).
- With a profile present it applies `elevation * 0.01` to both tMin/tMax (clamped ±1.5 °C), adds the frost-pocket offset to tMin, and scales precip by `1 - elevation*0.01` clamped [0.5, 1.5] (`:761-776`).
- `fieldLocationFromId` hashes the field id into a ±5,000 m centroid (`:1253-1265`), so two field ids can fall in different convective cells without any caller-supplied coordinate.
- `agronomy-field-weather.ts#settleFieldWeatherAndSoil` (`:94-104`) resolves the profile through `fieldWeatherProfileForField` and `frostPocketOffsetForProfile` for the live agronomy tick; `observe-views.ts:1955-1997` publishes the same resolved local weather and forecast to the agent when a seed is available.

## Gaps / broken

- `standardCellWeatherFor` (`src/farmbench/engine/spatial/weather-field.ts:193-251`) uses only `fieldLocationFromId`; it ignores the persisted frost pocket, elevation, hail multiplier and drydown rate. Under `realism_v1` grid truth, per-cell weather can diverge from the field-level microclimate path.
- `cellWeatherInputs` (`:156-171`) is a pure day→cell converter; the prompt's claim that it is "truly per-field/per-cell" holds only for the delta passed in by its caller, not from the profile itself.

**Verdict:** works on the standard field path; grid/cell path does not consume the profile. **Runtime-probed: none.**
