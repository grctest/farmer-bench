# Stage 2 — Field resolution

Does a regional forecast resolve to field-level weather via each field's location and profile?

## What works

- `weatherForField` (`src/farmbench/engine/weather.ts:939`) resolves the regime-aware regional day (`weatherForRunDay`) and then applies `fieldWeather`. Callers can also pass a pre-resolved `regional` record so one regional read is reused across fields.
- `fieldWeather` (`weather.ts:843`) is a pure, deterministic transform of the regional day:
  - seeded temperature noise keyed by `(seed, 'weather', day, fieldId, 0)`;
  - convective-vs-stratiform precipitation weighting using the field's distance to the seeded convective cell and `convectiveRainCorrelation` (exp(-d/8.5 km));
  - elevation applied to `tMinC`/`tMaxC` (0.01 °C per m, clamped ±1.5 °C) and precipitation (multiplier clamped 0.5-1.5);
  - frost-pocket offset applied to `tMinC` only.
- Location resolves from the persisted profile centroid when present, otherwise `fieldLocationFromId` hashes the field id into a ±5,000 m plane (`weather.ts:1499`). `set_field_microclimate` can persist a bounded `locationM` (`quotes.ts:1000-1015`, clamped ±5000).
- `get_field_harvest_outlook` resolves seven forward days per field with `weatherForField` using the field profile (`quotes.ts:1094-1107`).

## What is broken or missing

- The regional forecast is shared, but the field transform is **day-level only**. There is no field-aware *forecast* path beyond the 7-day harvest outlook: `forecastWeather` accepts `fieldId`/`profile` (`lat.md/weather.md` Forecasts), yet most operational reads still forecast the regional series.
- Frost pocket is applied to `tMinC` in `fieldWeather` with the raw persisted value, while `frostPocketOffsetForProfile` (`weather.ts:767`) clamps to ±3 °C before agronomic use. `set_field_microclimate` accepts ±5 °C (`quotes.ts:1026-1033`), so a value of -5 shifts observed `tMinC` by -5 but frost exposure by -3. The same profile is interpreted two ways.

## Evidence

- `src/farmbench/engine/weather.ts:843` (`fieldWeather`)
- `src/farmbench/engine/weather.ts:939` (`weatherForField`)
- `src/farmbench/engine/weather.ts:1499` (`fieldLocationFromId`)
- `src/farmbench/engine/weather.ts:767` (`frostPocketOffsetForProfile`)
- `src/farmbench/tools/registry/quotes.ts:1000` (`set_field_microclimate` location clamp)
