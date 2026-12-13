# Stage 3 - Calibration

Question: is solar output anchored to a real climate rather than arbitrary constants?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **The anchor is a published station normal.** `AMES_ANCHOR` (`src/farmbench/engine/calibrated-weather.ts:18-31`) names the Ames/ISU station ids (`USW00014933`, `AMW`), latitude 42.03, the 1991-2020 normals period and `solarMjPerM2PerDay: 15.3` alongside precipitation, temperature, wet days and et0.
- **The generator normalizes to it.** `clearSkySolarMj` rescales the annual sine by `AMES_ANCHOR.solarMjPerM2PerDay / CLEAR_SKY_SOLAR_MEAN_MJ` (`src/farmbench/engine/weather.ts:365-371`) and `dailyWeather` divides the cloud factor by `CLOUD_FACTOR_MEAN = 0.86` (`src/farmbench/engine/weather.ts:356,414-423`), so the mean day matches the anchor rather than an arbitrary constant.
- **The energy fallback uses the same anchor.** `fallbackClearSkySolarMj` in `src/farmbench/engine/diversified-enterprises.ts:720-735` mirrors the clear-sky envelope and normalizes by the same Ames value.
- **The gap is observable.** `amesSolarAnchorGapMj` (`src/farmbench/engine/calibrated-weather.ts:43-49`) is published as `solarAnchorGapMj` in the observation weather block (`src/farmbench/engine/observe.ts:2569`).

## What is broken or missing

1. **The energy economics are not calibrated to the anchor.** `ENERGY_ECONOMICS` (`src/farmbench/engine/diversified-enterprises.ts:85-94`) is marked "provisional" with no source note; `annualRevenueCentsPerAcre` 120,000 for solar happens to be near a normal year's metered value (14,890 kWh/acre at 8 c/kWh contracted + 7,445 kWh export ≈ 179,000 c; or ~119,000 c if only contracted plus equal export at the same price), but nothing derives it from the anchor, capacity or tariff. The payback users are shown (7.5 years) is a ratio of two uncalibrated constants. SR-02, SR-10.
2. **No per-day solar calibration test is published for the energy path.** The anchor normalization lives in weather generation; the energy settlement only consumes the series. There is no committed artifact showing the metered annual kWh for a reference year against a PVWatts-style expectation.
3. **Naming drift:** `amesSolarAnchorGapMm` uses an `Mm` (millimetres) suffix for a solar MJ gap (`src/farmbench/engine/calibrated-weather.ts:43-49`) - cosmetic, but it confuses the readout with the precipitation gap.

## Fixes

- Derive `ENERGY_ECONOMICS.solar.annualRevenueCentsPerAcre` from the anchor: `capacityKwPerAcre * performanceRatio * 365 * AMES_ANCHOR.solarMjPerM2PerDay / 3.6 * tariffCentsPerKwh`, and record the derivation in a comment and a test.
- Add a reference-year artifact (annual metered kWh/acre at the anchor) to `docs/reference/`, regenerated like the scripted-year baseline.
- Rename `amesSolarAnchorGapMm` to `amesSolarAnchorGapMj` (or add an alias) so the unit is honest.
