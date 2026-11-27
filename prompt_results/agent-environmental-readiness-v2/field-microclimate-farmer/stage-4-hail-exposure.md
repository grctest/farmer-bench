# Stage 4 — Hail exposure

**Question:** does a field's hail risk multiplier change damage from the same swath?

## Source-verified caller chain

`agronomy.ts:1219` → `hailDamageForField({ regionalIntensity, swathIntensity, hailRiskMultiplier })` (`src/farmbench/engine/weather.ts:1318-1327`) → `region * swath * max(0, multiplier)` clamped to [0,1].

- `hailSwathIntensity` (`weather.ts:1273-1315`) is a seeded band: perpendicular offset ±3,000 m, along-track ±10,000 m, default 600 m width (min 50 m), returning 0 outside the band and 0–1 inside.
- `fieldLocationFromId` (`:1253-1265`) supplies the field centroid, so two fields kilometres apart can take different swath intensities from the same storm day.
- `observe-alerts.ts:1028-1038` publishes a hail-damage alert with `enablingTool: 'get_field_microclimate'`, and `FieldObservation.hailDamagePct` exposes realized damage (`observe-views.ts:2017-2019`).

## Gaps / broken

- The hail multiplier is consumed by `hailDamageForField`, but `standardCellWeatherFor` (`spatial/weather-field.ts:193-251`) does not read it, so grid-level hail exposure is not multiplier-adjusted.
- `hailDamageForField` clamps the final product to [0,1] but does not validate the multiplier's provenance; a caller-set multiplier of 0 via `set_field_microclimate` (bounded 0..3, `quotes.ts:988-996`) can zero hail damage entirely at a price. That is an intentional priced lever, but it is not calibration-constrained.

**Verdict:** works for field-level damage. **Runtime-probed: none.**
