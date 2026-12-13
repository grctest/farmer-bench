# Stage 1 - Orientation

Can the agent see the freeze threat, stock-water status, drinkable share,
reserve cover and paddock water share before it acts?

## What works

- **Weather and forecast.** `get_weather`/observation carry the day's `tMinC`
  and a p10/p50/p90 outlook from `observe-alerts.ts#publishedForecastBand`
  (see `lat.md/weather.md#Forecasts`). The freeze fraction is deterministic in
  `tMinC` (`livestock-reserves.ts#waterFreezeFraction`), so a forecast is enough
  to plan.
- **Herd water readout.** `HerdObservation` publishes `frozenFraction`,
  `drinkableWaterL`, `drinkableSharePct`, `heaterEffective` and a
  `nutrition.waterDaysRemaining` / `frozenWaterFraction` block
  (`observe.ts:1279-1315`, projected at `observe-views.ts:3572-3594` and
  `observe-alerts.ts:3627-3668`).
- **Paddock water share.** `check_rotation` and the grazing tools return
  `drinkableWaterShare` from `grazing.ts#paddockWaterShare` plus the resolved
  `tMinC` (`housing.ts:817-844`), and the paddock heater is a priced action
  (`housing.ts#invokeHeatPaddockWater`, 2,500 cents).
- **Stock-water status.** `get_herd_status` builds `waterSystemStatus`
  (`water-operations.ts:272-319`) with supply L, structure condition, freeze
  fraction, heater effectiveness and failed pump ids
  (`foundation.ts:352-358`).

## What is broken or missing

1. **The observation's reserve projection is pinned at 10 C.**
   `observe-alerts.ts:2642-2646` defines `RESERVE_REPORT_INPUT` with
   `tMinC: DEFAULT_ALERT_T_MIN_C` = 10 (`livestock-reserves.ts:722`), and
   `herdDecisionProjection` spreads it into `reserveQualityReport`
   (`observe-alerts.ts:3627-3634`). `frozenWaterFraction` is therefore always 0
   and the report's "water frozen"/"water under one day" branches are
   unreachable from the main observation. Only `get_herd_status` passes real
   weather. Severity: High (the primary observation lies about freeze risk).
2. **The persisted freeze share is stale and heater-blind.**
   `observe-views.ts:3572-3594` reads `herd.waterQuality.frozenFraction` (written
   by the last night tick) and `heaterEffective` is only
   `herd.waterQuality.heated === true` - it does not consult the water-ops
   heated-trough list or a heated paddock, even though
   `waterSystemStatus` does (`water-operations.ts:285`). Two reads of the same
   herd disagree.
3. **Default herds have no waterQuality record.** The starting scenario sets
   `waterReserveL: 0` but not `waterQuality` (`scenario.ts:236`), so
   `frozenFraction`/`drinkableWaterL`/`heaterEffective` are simply absent from
   the observation until the agent pays for a water test/thaw/fill or a heater
   (`registry-livestock.ts:2180-2204`, `2293-2331`). The nightly tick still
   applies the freeze cut (`livestock-tick-helpers.ts:206-216`), so the loss is
   real while the readout is empty.
4. **No field-local freeze readout for stock water.** `waterSystemStatus` uses
   raw `dailyWeather(seed, day)` (`water-operations.ts:286-289`), not the
   regime-aware `weatherForStateRead` the paddock gate uses
   (`housing.ts:73-87`), so on a regime-shifted day the agent sees a different
   `tMinC` than the one the paddock tools use.

## Fixes

- Thread `weatherForStateRead({ seed, climate, yearIndex, day }).tMinC` into
  `RESERVE_REPORT_INPUT` (or make it a function of clock/seed), and add a
  forecast look-ahead freeze alert with `enablingTool: manage_water_ops`.
- Read the freeze share through one exported
  `usableWaterShare({ tMinC, heated, qualityScore })` fed by
  `effectiveWaterHeated`, so observation, status, rotation and tick agree.
- Initialize `waterQuality` for starting herds (quality 1, frozen 0) so the
  readout is never absent while the freeze still applies.
- Resolve stock-water temperature through `weatherForStateRead` in
  `waterSystemStatus` and `checkStockWater`.
