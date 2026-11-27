# Stage 3 — Frost and elevation

**Question:** do frost-pocket offsets and relative elevation change a field's night temperature and stand risk?

## Source-verified mechanics

- `FieldWeatherProfile` declares `relativeElevationM` and `frostPocketOffsetC` (`src/farmbench/engine/weather.ts:617-634`); the catalog at `:640-683` ships contrasting profiles (e.g. `benchmark-loam`: 0 m / 0 °C; `exposed-west-knoll`: +22 m / +0.9 °C / hail ×1.45 / drydown 0.72).
- `frostPocketOffsetForProfile` (`weather.ts:687-702`) clamps pocket to ±3 °C and elevation to ±50 m, returning `round((pocket + elevation*0.01), 2)`.
- `fieldWeather` applies `elevationTemp = clamp(elevation*0.01, ±1.5)` to tMin/tMax and adds the pocket to tMin only (`:766-775`).
- `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts:94-104`) computes a frost floor clamped to `[-5.5, -0.5] °C` from `-2.2 + frostExposureC`, which is consumed by crop frost exposure in the tick (`lat.md/weather#Per-field weather and soil settlement`).
- `get_field_status` publishes `frostPocketOffsetC: frostPocketOffsetForProfile(fieldWeatherProfileForField(field))` (`src/farmbench/tools/registry/observability.ts:786-787`).

## Gaps / broken

- Elevation warms **both** tMin and tMax (ridges warmer/drier), while the frost-pocket offset lowers only tMin. A low pocket with a negative offset can therefore be colder at night but identical by day — intended, but the agent must combine the two fields to reason about stand risk.
- `frostHarvestGate` (`weather.ts:1203-1250`) uses a crop-level forecast minimum and is described in source as a "helper only"; wiring into harvest creation belongs to the harvest owner, so per-field frost pockets do not automatically gate harvest.

**Verdict:** works for field temperature and frost exposure; harvest gating is a separate seam. **Runtime-probed: none.**
