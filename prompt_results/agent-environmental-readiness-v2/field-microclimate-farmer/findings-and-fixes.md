# Findings and fixes - field microclimate

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## Medium

### M1. Several live paths resolve weather without the field profile

- Evidence: `weatherForRunDay`/`dailyWeather` callers bypass `fieldWeather`
  (e.g. `greenhouse-climate.ts#greenhouseDiseaseFactorForDay`, `forecastWeather`
  when no field is supplied); only `weatherForField` applies the profile
  (`src/farmbench/engine/weather.ts` lines 991-1017).
- Impact: the same field can have a frost pocket in settlement and none in a
  forecast or greenhouse read.
- Fix: route every field-scoped read through `weatherForField` (or
  `weatherForStateRead` with a field id), and add a test asserting a profile
  frost offset appears in both forecast and settlement.

### M2. The grid's default cell weather ignores the profile

- Evidence: `src/farmbench/engine/spatial/grid-tick.ts` line 963 calls
  `cellWeatherInputs(..., delta)` without `standard`; the profile-aware
  `standardCellWeatherFor` (`weather-field.ts` line 372) is uncalled outside
  tests (`src/farmbench/validity/authority-map.ts` entry 112).
- Fix: pass the profile through `cellGeometryFor`/`standardCellWeatherFor` as the single cell authority, or delete the helper (see the convective audit H1).

### M3. No per-field harvest-timing comparison

- Evidence: moisture is settled at harvest using the field's drydown rate, but no read projects it per field.
- Fix: add a `harvestWindow` block to field status: projected moisture for the next 7 days using the field's drydown rate and the bounded forecast.

## Low

### L1. Unprofiled fields silently default to 0.4 %/day drydown

- Evidence: `src/farmbench/engine/harvest-moisture.ts` line 195.
- Fix: label the default as `provisional_assumption` in the harvest explain output.

### L2. Applied frost offset not shown beside the profile

- Evidence: the profile is published but the field-adjusted tMin and the applied buffer are not.
- Fix: include `appliedFrostOffsetC` and `fieldTMinC` in the microclimate readout.

## Checked and working

- `fieldWeather` really applies elevation (+-1.5 C), frost pocket and a precipitation factor.
- Hail risk multiplier is applied in `hailDamageForField`.
- Drydown rate reaches harvest moisture in whole-field, zoned and observation paths.
- Frost gating is field-aware on the live harvest callers.
- Microclimate read/set tools are registered.
