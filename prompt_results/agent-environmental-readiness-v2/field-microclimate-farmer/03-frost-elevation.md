# Stage 3 - Frost and elevation

Question: do frost-pocket offsets and relative elevation change a field's night
temperature and stand risk?

## What works (source-verified)

- `src/farmbench/engine/weather.ts#fieldWeather` (895-951) adds elevation
  (`max(-1.5, min(1.5, elevation * 0.01))`) to both `tMinC` and `tMaxC`, adds
  the raw `frostPocketOffsetC` to `tMinC`, and multiplies precipitation by
  `1 - elevation*0.01` clamped 0.5-1.5.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  (132-152) converts the profile into `frostExposureC =
  frostPocketOffsetForProfile(microclimate)` (pocket + elevation*0.01), clamps
  the frost floor to `[-5.5, -0.5] C` from `-2.2 + frostExposureC`, and settles
  `frostKillMinC = min(localWeather.tMinC, frostFloorC)` on frost days.
- The whole-field kill gate reads that minimum
  (`src/farmbench/engine/agronomy.ts` lines 1869-1877) and so does the zoned
  gate (2136-2140), with the protected-structure buffer added from
  `src/farmbench/engine/protected-cultivation.ts#frostBufferC` (93-97).
- `src/farmbench/engine/agronomy.ts` lines 1370-1375 stamp perennial winter
  injury from the same `frostKillMinC`.
- `tests/unit/microclimate-tails.test.ts` ("frost settlement keeps the field
  pocket instead of a global floor") pins that a pocket field's kill minimum is
  colder than a ridge field's.

## Gaps for an agent

- **The published frost-escape projection has the pocket sign inverted**
  (High - H2). `src/farmbench/engine/phenology.ts#frostEscapeProjectionFor`
  line 154 computes `frostDay = input.frostDay - pocket`. The profile
  convention is negative = colder (weather.ts 746-748, catalog
  `low-frost-pocket` -2.6), and
  `src/farmbench/tools/registry/observability.ts` lines 892-905 passes
  `frostPocketOffsetForProfile(...)` straight in. A frost pocket therefore
  reports a *later* frost day and a *larger* margin, i.e. less risk. The test
  `tests/unit/entity-readiness/crops-corn-early.test.ts` lines 419-431 pins the
  wrong convention by passing `frostPocketOffsetC: 2` for a "pocket".
- **The harvest booking frost gate is not field-aware** (High - H3). See
  Stage 6: `src/farmbench/tools/registry-work-order-harvest.ts` lines 519-531
  and 860-872 use `dailyWeather(...)`/`forwardHarvestForecastMinC` without the
  profile; only `frostBufferC` (structure) enters. A frost-pocket field is
  warned from regional temperature.
- **`DEFAULT_FROST_DAY` is used in two different units** (Medium - M7).
  `src/farmbench/engine/crop-zones.ts` line 191 defines 290 and uses it as a
  crop-year run day in `remainingSeasonGdd`/`canReplantZone` (945-978) and
  `replantZone` (1064-1069), while
  `src/farmbench/tools/registry/observability.ts` line 895 converts it as a
  Jan-based day-of-year via `runDayFromJanDayOfYear`. Run day 290 is mid
  December; Jan day 290 is 17 October (run day 231), a 59-day disagreement
  between the replant window and the frost-escape read.
- **The pumpkin frost alert reads the wrong seed** (Medium - M8):
  `src/farmbench/engine/observe-alerts.ts` lines 1567-1571 call
  `dailyWeatherForDay('farmbench', day)` (aliased `dailyWeather`) for the
  14-night history, ignoring the run seed that the same observation pipeline
  already passes as `options.seed` to `pestForecastAlerts` (observe-views.ts
  line 5078).
- `fieldWeather` validates the frost pocket only for finiteness (935-939),
  while `frostPocketOffsetForProfile` clamps it to +-3 C (824-829); a persisted
  out-of-range value would cool the day path without bound (Low - L4).
- The applied offset (`appliedFrostOffsetC`), the elevation share and the
  protected buffer are still not published beside the profile (Low - L2).

## Verdict

**Functional in settlement, misleading in the decision reads**: the kill gate
genuinely differentiates fields, but the frost-escape projection and the
harvest frost warning do not.
