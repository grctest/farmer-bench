# Orientation

## Scope

Does the agent see GDD progress, a predicted flowering date, and a heat/dryness outlook through `get_observation`, `get_field_status`, `get_climate` and the forecast tools?

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Runtime probes: seed 1; `get_field_status`, `get_observation`, `get_climate`, `get_weather_forecast`, `get_extreme_outlook`, `get_field_harvest_outlook`, a zoned-stand field status and `runTick`
- Outcome: **partially reachable, misleading for this lens**

## What the docs promise

- `lat.md/crops.md` (Crop development) says field status exposes GDD progress, an advisory predicted flowering day (`predictedFloweringDayFor`) and a projected anthesis band (`projectedAnthesisDayPercentiles`), so a heat-risk decision can be made before the window closes.
- `lat.md/weather.md` (Forecasts) says forecasts are grounded in the same seeded truth, and `lat.md/weather.md` (Daily weather) says the observation publishes the forecast band (`publishedForecastBand`) along with today's settled weather.
- `lat.md/information-programs.md` (Sensors and subscriptions) says the `weather_premium` subscription sharpens the central 80 % temperatures, implying the free read is still a truthful forecast.

## What works

- `get_field_status` on a whole-field stand exposes `gddAccrued`, `crop`, `stage`, `predictedFloweringDay` and `floweringProjection` from `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`. `floweringProjection` carries `assumedGddPerDay: 12`, `basis: 'fixed mean GDD/day from planting'` and `advisory: true`, so the fixed-rate limitation is at least disclosed.
- `get_observation` publishes `floweringHotDays`, `predictedFloweringDay`, `weatherOutlook` (today's settled temperature and band) and a bounded `explain` block with `yieldLimiters` through `src/farmbench/engine/observe-views.ts#projectFieldBlocks` and `harvestExplainView`.
- `get_climate` reports the catalog-backed regime after the first night (seed 1: `climate-normal`, `kind: 'neutral'`, severity 0.775) and includes the catalog definition. It is read-only and phase `'*'`.
- `get_weather_forecast` returns a real seven-day forecast with p10/p50/p90 bands; `get_extreme_outlook` reports the heat-dome arm state, trigger and required hot days.

## What is broken or missing

### 1. The default zoned path hides the crop stand from every orientation tool (FH-01, [Critical])

The shipped starting fields have two management zones (`Z-01`, `Z-02`) and plant/harvest work fans out per zone. In a real planted state the crop stand lives on each zone, not on `field.cropStand`. A runtime probe with both zones in `flowering` returned from `get_field_status`:

```text
crop: null, gddAccrued: 0, floweringHotDays: null,
predictedFloweringDay: null, cropQuality: null
zones: [{ zoneId: "Z-01", stage: "flowering" }, ...]
```

`get_zone_detail` returns only `cropId`, `stage`, `yieldPotentialPct` and soil/prescription data. `get_observation` returned `hasExplain: false` and no flowering heat alert. `environmentalReadinessAlerts` only reads `field.cropStand`, so it cannot emit the heat or shatter alert for a zoned stand.

Consequently, on the default realism farm the agent cannot see GDD, a projected anthesis date or heat risk at all unless it inspects unexposed state. The main orientation promise of this lens fails on the shipped fields.

### 2. The public forecast is systematically ~5–14 °C colder than the field it is predicting (FH-02, [High])

`get_weather_forecast` in `src/farmbench/tools/registry/observe.ts#observeToolEntries` calls

```ts
forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)
```

without the field/profile, `state.climate`, or the climate catalog. `forecastWeather` therefore falls back to `dailyWeather` (the regional baseline) and misses both the climate-regime delta and the seeded summer heat-spike uplift added by `heatSpikeUpliftC` / `applyClimateRegime` in `src/farmbench/engine/weather.ts`.

Runtime comparison on seed 1, field `F-001`:

| Target day (run day) | Field truth | Tool p50 | Tool p90 |
|---|---:|---:|---:|
| 136 (Jul 14) | 36.4 °C | 30.8 °C | 36.5 °C |
| 143 (Jul 21) | 38.4 °C | 26.0 °C | 31.7 °C |
| 150 (Jul 28) | 37.7 °C | 28.5 °C | 34.2 °C |

Even the 90th percentile forecast is below the crop's 38 °C lethal threshold. The agent cannot plan around the very hazard this lens exists to test.

### 3. Predicted anthesis is static, and the weather-driven projection has no live consumer (FH-09, [Medium])

`predictedFloweringDay` is stamped when the stand is created by `predictedFloweringDayFor` in `src/farmbench/engine/phenology.ts` at the fixed `CALIBRATED_DAILY_GDD = 12`. It is not updated as weather accrues. `projectedAnthesisDayPercentiles` exists in the same module but has no production caller outside `tests/unit/engine/flowering-heat-kill.test.ts` — the public surface never exposes p10/p50/p90 anthesis dates. The `floweringProjection` block admits the fixed rate, but that is not a heat outlook.

### 4. `get_field_harvest_outlook` is not the current crop's outlook (FH-08, [Medium])

`src/farmbench/tools/registry/quotes.ts#getFieldHarvestOutlook` always starts a seven-day drydown from a caller-supplied default `maturityMoisturePct` 30, ignores the stand's maturity date and actual weather since maturity, and calls `harvestShatterFactor` with `daysDelayed: 0`. On a mature corn/soybean state at run day 230 and 300 the probe returned `predictedMoisturePct` 29.1 and 30.8 and `shatterRiskPct: 0` for both crops. For corn, wheat, sorghum and other non-soy grains the `daysDelayed: 0` early return makes shatter risk literally always 0, regardless of dryness.

### 5. The heat-dome outlook does not honour its documented options (FH-10, [Medium])

`lat.md/weather.md` says `get_extreme_outlook` includes `declaredTrigger`, `triggerBasis`, `aspirational` and `liveBand` when `includeDeclaredTrigger` is true. The provider-facing schema is narrowed in `src/farmbench/tools/registry.ts#readToolArgKeys` using the recorded argument table in `src/farmbench/tools/input-schema-fallbacks.ts`, and neither `eventId` nor `includeDeclaredTrigger` is recorded for this tool. A runtime call with those arguments returns:

```json
{"code":"VALIDATION_ERROR","issues":[{"message":"must NOT have additional properties"}, ...]}
```

The agent can therefore never see the declared-versus-live gap.

### 6. Day-1 climate is empty (FH-11, [Low])

`get_climate` returns `regime: null` for seed 1 on day 1 because `state.climate.regime` is not populated until the climate system completes its first Night. On the next morning it reports the real regime. For a 365-day run the regime is only hidden on orientation day; it is a small but avoidable blind spot given `lat.md/weather.md` says year zero reports a real regime.

## Fixes

1. **Project zone stands into the field reads** — in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`get_field_status`), fall back to a zone stand (or a per-zone summary) for `crop`, `stage`, `gddAccrued`, `predictedFloweringDay`, `floweringProjection`, `floweringHotDays`, `cropQuality`; likewise in `src/farmbench/engine/observe-views.ts#projectFieldBlocks` and `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts`. The per-zone rows should carry the same stand fields. This resolves FH-01 and makes any domain-level alert visible for zoned crops.
2. **Make the forecast regime-aware** — pass `{ fieldId, profile: fieldWeatherProfileForField(field), climate: state.climate, yearIndex: state.clock.yearIndex, climateCatalog: context?.catalog?.climate }` into `forecastWeatherWithConfidence` inside `src/farmbench/tools/registry/observe.ts`, or add a helper in `src/farmbench/engine/weather.ts` that wraps `weatherForStateRead` with the forecast noise. Add a regression test asserting that the forecast band overlaps the field's actual `tMaxC` for a heat-spike day.
3. **Expose a live anthesis projection** — surface `projectedAnthesisDayPercentiles` from `get_field_status` (or a dedicated read) with the stand's planting day, GDD target, and a weather-GDD sample drawn from `weatherForRunDay`; update `predictedFloweringDay` on the stand when GDD accrues.
4. **Fix the harvest outlook** — compute from the settlement helper with the stand's own maturity date (`estimateHarvestMoisture` in `src/farmbench/engine/crop-completion.ts`) and the actual `daysDelayed`; set `enablingTool` to `get_field_status`/`harvest_field` and drop the arbitrary 30 % maturity default from the agent-facing path.
5. **Expose the declared trigger** — add `eventId` and `includeDeclaredTrigger` to the recorded argument table and read-tool schema, and correct the `liveTrigger.note` in `src/farmbench/engine/calibrated-weather.ts` (its "July-only" claim applies only when `liveHazardTriggersEnabled` is set).
6. **Seed the climate regime at run creation** — initialize `state.climate.regime` in `createRun`/`buildStartingState` so day-1 `get_climate` and day-1 agronomy use the same regime.

