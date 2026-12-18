# Stage 5 - Drydown

Question: does drydown rate change how fast a field's grain moisture falls
toward equilibrium after rain?

## What works (source-verified)

- The profile rate reaches grain harvest moisture on every live grain path:
  - whole-field completion: `src/farmbench/engine/crop-completion-harvest.ts`
    lines 743-762 resolve `fieldWeatherProfileForField` and pass
    `drydownRateOverride` into `estimateHarvestMoisture`;
  - zoned settlement: `src/farmbench/engine/crop-zone-commit.ts` lines
    324-343 do the same for each harvested zone;
  - the harvest explain block: `src/farmbench/engine/observe-views.ts` lines
    2989-3025 reuse the same helper, so the explain number cannot drift from
    the lot;
  - the 7-day per-field outlook: `src/farmbench/tools/registry/quotes.ts`
    lines 1112-1146.
- `src/farmbench/engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`
  (270-315) applies the rate per day scaled by a temperature factor and a VPD
  factor (136-174), pauses drying in rain and rewets toward a 35% ceiling.
  Corn uses `calibratedDrydownRatePctPerDay`; soybean adds the EMC/shatter
  floor from `CALIBRATED_DRYDOWN` in `src/farmbench/engine/calibrated-weather.ts`
  (492-575). The rate really changes the settled moisture.
- `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` (1190-1206)
  and `#aeratedMoisturePct` (1208-1228) give a real stored-grain trajectory,
  consumed by `#aerateGrainLot` (2138-2196) and the storage tool.

## Gaps for an agent

- **The drydown trajectory uses regional weather** (Medium - M1).
  `src/farmbench/engine/crop-completion.ts` lines 667-675 build `weatherDays`
  from `weatherForRunDay` only. A frost-pocket field's colder nights and a
  ridge's warmer days do not change the temperature/VPD factors or the rain
  that pauses drying; only the rate override is field-specific.
- **Hay ignores the profile rate** (Low - L1).
  `estimateHarvestMoisture` returns through
  `estimateHayHarvestMoisturePct` for `handling_class === 'hay'`
  (crop-completion.ts 616-643), which hardcodes `drydownRatePctPerDay: 0.4`
  (`harvest-moisture.ts` line 195) and never reads the override. The previous
  audit cited that line as an "unprofiled fields default to 0.4" finding; the
  grain settlement path does not in fact fall back to 0.4 - it falls to the
  calibrated rate - so the finding is re-scoped rather than confirmed.
- **The outlook tool has its own unlabelled fallbacks** (Medium - M6):
  `get_field_harvest_outlook` uses `baseDrydownRatePctPerDay: 0.6` when the
  profile rate is zero, `maturityMoisturePct: 30`, `rewetPctPerMm: 0.4`,
  `baseTemperatureC: 10` and a `relativeHumidityPct` array of `undefined`
  (quotes.ts 1132-1146), so it is a parallel estimate, not the settlement
  helper, despite its description saying "engine calibrated drydown estimate".
- **Aeration is a separate drydown model** (Medium - M5): the aeration
  equilibrium reads air temperature and RH only, never the field's
  `drydownRatePctPerDay`, and its formula is marked provisional with no
  source-register row. Field drydown and stored-grain drydown share a name but
  not a model.
- The rate itself is free to set up to 10 points/day (High - H1).

## Verdict

**Functional for grain moisture settlement, with a regional-weather trajectory
and an uncalibrated parallel outlook.**
