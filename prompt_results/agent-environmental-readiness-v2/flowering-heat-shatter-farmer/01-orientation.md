# Stage 1 - Orientation

## What works (source-verified)

- `get_field_status` publishes the stand stage, field GDD, and
  `predictedFloweringDay`, together with an explicit `floweringProjection`
  block: `assumedGddPerDay: CALIBRATED_DAILY_GDD` (12), `basis: 'fixed mean
  GDD/day from planting'` and `advisory: true`
  (`src/farmbench/tools/registry/observability.ts` lines 712-722). The honesty
  label is real; the number is not weather-updated.
- Once hot days accrue, `floweringHotDays` is published on the field read
  (`observability.ts` line 712) and in the field observation
  (`observe-views.ts` lines 3853-3855).
- `get_climate` gives the active regime; `get_weather_forecast` gives 1-7 days
  with p10/p50/p90 bands (`src/farmbench/tools/registry/observe.ts` lines
  500-560), which is the only heat outlook.
- `get_field_harvest_outlook` gives a seven-day predicted harvest moisture and
  test-weight band from field-resolved weather (`quotes.ts` lines 1095-1161).
- The field observation's `weatherOutlook` publishes the settled day plus the
  forecast band (`observe-views.ts` lines 3782-3825).

## Gaps for an agent

- No heat threshold is published anywhere on the tool surface: no tool
  references `FLOWERING_HEAT_RULES`, so the agent cannot say whether a
  forecast band is dangerous for its crop (Medium, M3).
- The flowering projection is a fixed-rate calendar estimate and cannot be
  joined to the 7-day forecast from planting; `projectedAnthesisDayPercentiles`
  exists but is not wired (Medium, M2; Low, L5).
- The field-status weather read omits an active heat dome's temperature uplift,
  so the settled/forecast tMax can read cooler than the stand experiences
  (Medium, M7).
- There is no "flowering heat risk in the forecast" alert or readout; the heat
  alert only fires after hot days are already counted (Low/Medium, M3).

## Verdict

**Exposed and functional** for stage and GDD orientation; **heat-risk
orientation is still thin** - the agent sees a projection and a forecast, but
not the crop's threshold or a joined risk window. No runtime probe was run.
