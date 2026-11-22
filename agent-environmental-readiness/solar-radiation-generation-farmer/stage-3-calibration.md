# Stage 3 — Calibration

The persona's calibration question is whether solar output is anchored to a real climate rather than arbitrary constants. The codebase declares a fully sourced Ames, Iowa anchor — including a solar value — but the live generator does not use it. The anchor is explicitly a *band-test target*, and the production solar curve is the unanchored sine from [stage 2](stage-2-radiation-signal.md). The calibration seam is real metadata but dead with respect to the running season.

## What works

- `AMES_ANCHOR` (`src/farmbench/engine/calibrated-weather.ts:17-29`) is richly sourced: `stationIds: ['USW00014933', 'AMW']`, lat/lon 42.03/-93.62, `normalsPeriod: '1991-2020'`, `annualPrecipitationMm: 959.0`, `meanTemperatureC: 9.2`, `wetDaysPerYear: 101.8`, **`solarMjPerM2PerDay: 15.3`**, `et0MmPerDay: 3.2`, with `CALIBRATED_WEATHER_SOURCE` citing "NOAA NCEI USW00014933 / IEM AMW as supplied in Plan 29" (`:9-14`). [[lat.md/weather#Daily weather]]
- `amesPrecipitationAnchorGapMm()` (`:38-40`) does consume one anchor field, comparing the calibrated 959 mm normal to the live monthly-normal total (`LIVE_NORMAL_ANNUAL_PRECIP_MM`, `:32-36`), so there is a working gap-measurement pattern that a solar gap function could mirror. [[lat.md/weather#Daily weather]]
- Spatial correlation bands include a solar threshold (`SPATIAL_WEATHER_CORRELATION.minimumSolarCorrelation`, referenced at `:205-210`), so solar is acknowledged as a calibrated spatial quantity elsewhere in the module.

## What is broken or missing for an AI agent

- **F-03 — the solar anchor is dead.** `solarMjPerM2PerDay` is defined at `calibrated-weather.ts:27` and has **no other reference in `src/`**. `dailyWeather` computes `solarMj` at `weather.ts:128` without importing or consulting `AMES_ANCHOR`. The module's own header comment (`:1-5`) states: "The live generator keeps its seeded legacy path; these tables are the calibrated targets used by the band tests and scenario toggles." An agent that reads `AMES_ANCHOR` (there is no tool that does) would expect ~15.3 MJ/m²/day annual mean; the live curve's season mean is ~15.6 MJ/m²/day only by coincidence and never uses the anchor value.
- **No solar calibration band or gap metric exists.** Unlike precipitation (`amesPrecipitationAnchorGapMm`), there is no `amesSolarAnchorGap`, no `solarMj` entry in the calibration-band tables (`src/farmbench/validity/calibration.ts#B2_CALIBRATION_DOMAINS` / `D2_CALIBRATION_DOMAINS`, [[lat.md/validity#Calibration and performance]]), and no assertion that live season-mean solar lands within the anchor's 10% tolerance. The energy revenue constant `ENERGY_ECONOMICS.solar.annualRevenueCentsPerAcre` (`diversified-enterprises.ts:72-79`) is marked "provisional" and is likewise uncalibrated to any irradiation-to-kWh yield.
- **The anchor is inaccessible to the agent.** No public tool returns `AMES_ANCHOR` or any calibration metadata; `get_climate` (`advanced-systems.ts:1617`) returns the active regime and catalog definition, not the station anchor. An agent cannot even report that its solar strategy is uncalibrated. [[lat.md/tool-catalog#Info, compliance, and systems]]

## How to fix

- Make the live generator consume the anchor: introduce `amesSolarAnchorGap()` mirroring `amesPrecipitationAnchorGapMm()`, and scale `dailyWeather`'s clear-sky solar so the seeded 365-day mean matches `AMES_ANCHOR.solarMjPerM2PerDay` within `CALIBRATED_WEATHER_SOURCE.tolerancePct` (10%). Then delete or retire the raw sine constant so there is one live solar model.
- Add a `solarMj` calibration band to `VALIDATION/calibration.ts` (`B2_CALIBRATION_DOMAINS` or a new energy domain) asserting season-mean solar and derived kWh/acre within tolerance, and gate publication through [[lat.md/validity#Calibration and performance]].
- Calibrate `ENERGY_ECONOMICS.solar.annualRevenueCentsPerAcre` against a stated irradiation → kWh → price chain (or replace it with a computed metered revenue), and record the source in `SOURCE_REGISTER` / `PROVISIONAL_REGISTER` (`catalog/source-register.ts`, `catalog/provisional.ts`). [[lat.md/catalog-domains#Registers and realism data]]
- Expose the anchor and gap through `get_climate` or a new `get_solar_climate` read so the agent can see whether its radiation assumptions are grounded.

## Evidence

Source-verified: `calibrated-weather.ts:1-14,17-40,205-210`; `weather.ts:128`; `diversified-enterprises.ts:72-79`; `advanced-systems.ts:1617`; `grep 'solarMjPerM2PerDay' src/farmbench/**` (definition only). Runtime probe unavailable (environment EIO), see folder README.
