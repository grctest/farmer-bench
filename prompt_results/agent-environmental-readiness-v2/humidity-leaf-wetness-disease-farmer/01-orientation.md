# Stage 1 - Orientation

**Contract:** the agent calls `get_field_status` and `get_climate`; it should see humidity, rainfall,
and leaf-wetness or infection-pressure indicators before planning anything.

**Result:** humidity and rainfall are visible on the observation weather view, leaf-wetness hours
and infection pressure are visible per field once a stand exists, and the climate regime is
visible. The field-microclimate readout drops relative humidity, and `get_climate` publishes no
weather or humidity norm. No runtime probe was run.

## What the agent can see (source-verified)

- `get_observation` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, entry at
  `observe.ts:315`) returns `buildObservation`, which includes `weather: labeledWeather`
  (`src/farmbench/engine/observe.ts:3916`). The weather view is built by `projectWeatherView`
  (`src/farmbench/engine/observe-views.ts:3862-...`) and publishes `relativeHumidityPct`
  (`observe-views.ts:1805-1806`), the wet/dry streak band (`observe-views.ts:1887-1901`), a bounded
  three-day `forecastOutlook` (`observe-views.ts:1867-1886`) and work-window status
  (`observe-views.ts:1836-1846`).
- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`, entry at
  `observability.ts:497`) publishes per-field `leafWetnessHours` (`observability.ts:687`),
  `infectionPressure` (`observability.ts:688`), `rotationPathogenPressure`
  (`observability.ts:691-697`) and a settled `sclerotiniaPressure` for dry bean
  (`observability.ts:698-707`), plus rain accumulators (`observability.ts:654-662`).
- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`,
  entry at `advanced-systems.ts:2697-2728`) returns the active regime, bounded history, last update
  and catalog definition.
- Alerts join the observation tail (`observe-views.ts:4426-4427`): a leaf-wetness infection alert at
  pressure >= 0.5 with `enablingTool: get_spray_stop_status` (`src/farmbench/engine/observe-alerts.ts:1275-1283`),
  a Sclerotinia head-rot alert for sunflower/dry bean (`observe-alerts.ts:1288-1305`), and next-day
  pest forecast alerts (`observe-alerts.ts:2019-2108`, `enablingTool: scout_field`).
- Greenhouse orientation, when a protected structure carries the seam: humidity, mode, setpoint,
  target humidity, degree hours, sticky count, beneficial releases, `diseaseFactor` and an enabling
  tool are published at `observe-views.ts:3099-3120`.

## What is broken or missing

1. **HL-06 - the free forecast tool is regime-blind.** `get_weather_forecast`
   (`src/farmbench/tools/registry/observe.ts`, entry at `observe.ts:496`) calls
   `forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)` at
   `observe.ts:551-556` without the field options that carry `climate`/`yearIndex`. The observation
   forecast (`observe-views.ts:1873-1884`) and the pest forecast (`observe-alerts.ts:2029-2038`) both
   pass them, so the free forecast can disagree with settlement weather under a drought/wet/heat
   regime. `get_storage_status` has the same pattern, reading `dailyWeather(seed, day)` directly
   (`observability.ts:259-268`) for aeration equilibrium.
2. **HL-08 - field microclimate omits humidity.** `get_field_microclimate`
   (`observability.ts:2377-2449`) publishes local `tMinC`, `tMaxC`, `precipMm` and `windMs`
   (`observability.ts:2421-2429`) but not `relativeHumidityPct`, even though humidity is the input
   that turns temperature into leaf wetness.
3. **`get_climate` carries no humidity norm.** It reports the regime record only
   (`advanced-systems.ts:2707-2726`). An agent cannot ask it what a regime normally does to humidity;
   it must infer from the regime kind and the daily weather view.
4. **`get_fields` hides the crop stand's disease telemetry.** The lightweight listing keeps only
   `cropId`, planting day/year, stage and GDD (`observe.ts:397-407`), so an agent must call
   `get_field_status` or `get_observation` for wetness/pressure. This is a deliberate brevity
   trade-off, not a defect, but it shapes orientation cost.

## Fix

- HL-06: pass `{ climate: state.climate, yearIndex: state.clock.yearIndex }` (and a field profile
  when the call is field-scoped) at `observe.ts:551-556`; route `get_storage_status` through
  `weatherForStateRead`.
- HL-08: add `relativeHumidityPct: local.relativeHumidityPct` beside `windMs` at
  `observability.ts:2421-2429`, and the regional RH beside `regionalPrecipMm` at
  `observability.ts:2430`.
- Optional: add the regime's humidity effect (today's resolved RH or a norm) to `get_climate` data.

## Regression scenarios

- **Positive:** under a `wet` regime on the same seed/day, `get_weather_forecast` humidity and rain
  bands differ from the neutral regime and match `get_observation`'s `forecastOutlook` for the same
  target day.
- **Negative:** in a neutral year with no persisted climate regime, the forecast point values are
  unchanged from today's output; `get_field_microclimate` for a field with no microclimate profile
  still reports the id-derived centroid and regional precip.
