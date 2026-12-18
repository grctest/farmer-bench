# Stage 1 — Orientation

Question: does the storage readout expose lot temperature, clamp condition and the frost exposure
threshold before a cold night?

## What works

- **source-verified** The observation storage slice carries root-lot clamp state:
  `src/farmbench/engine/observe-views-slices.ts` (`quality === undefined || !rootLot` branch,
  lines 210-222) publishes `storability`, `curingDays`, `storageLossPct`, `holdingTempC`,
  `holdingRhPct`, `ventilationOn` and `clampCondition`.
- **source-verified** `src/farmbench/engine/observe.ts#rootLotQuality` (lines 462-502) publishes
  `clampDays`, `clampHoldDays`, `frostProtected` (`clampCondition === 'protected'`),
  `storageLossPct` and sugar/tare per root lot, plus a `CLAMP_HOLD_EXCEEDED` alert after 30 days.
- **source-verified** `get_storage_status` (`src/farmbench/tools/registry/observability.ts`,
  lines 303-341) lists each root lot with storability, curing, loss, holding temperature/RH,
  ventilation, elapsed holding days and the catalog holding window.
- **source-verified** The night minimum is readable before the Night: the per-field
  `weatherOutlook` block (`src/farmbench/engine/observe-views.ts`, lines 3779-3826) publishes the
  settled `tMinC` plus a p10/p50/p90 forecast band and `enablingTool: get_weather_forecast`; an
  active `frost` event is also visible through `get_events` and the observation `activeEvents`
  (`observe-views.ts`, lines 4865-4905).

## Gaps

- **source-verified** There is no projected frost loss and no published threshold: nothing
  combines the forecast minimum with the 0.5%/degree rule and the lot's clamp state. The agent
  must know the rule from `lat.md/crop-operations.md` (line 72) and do the arithmetic itself.
- **source-verified** The storage-specific readout is split: `get_storage_status` root rows do
  **not** include `clampCondition` or `frostProtected`, which only exist in the general
  observation slice (`observability.ts:303-341` vs `observe-views-slices.ts:210-222`,
  `observe.ts:497`). See N5.
- **source-verified** `get_storage_status` computes its air temperature/RH with
  `dailyWeather(context?.seed ?? 'farmbench', state.clock.day)` (`observability.ts:257-262`),
  bypassing the regime-aware `weatherForRunDay`/`weatherForStateRead` authority
  (`src/farmbench/engine/weather.ts:2034-2050, 2125-2133`) that the storage registry's own
  `storageWeather` helper uses (`src/farmbench/tools/registry/storage.ts:409-434`). See N7.
- **source-verified** Whether tonight charges anything cannot be read from temperature alone:
  the Night gate is the `frost` event (F3), so a forecast of −10 °C and a forecast of +5 °C are
  equally silent about exposure unless the agent also inspects `state.events`.

## Fix

- Add `projectedFrostLossPct` (and `frostThresholdC: 0`) per root lot to
  `get_storage_status` in `src/farmbench/tools/registry/observability.ts`, computed with
  `rootFrostExposureLossPct(forecast.tMinC, clampCondition === 'protected')` from the same
  forecast the observation publishes.
- Add `clampCondition` and `frostProtected` to the `rootLots` rows (mirror
  `observe.ts#rootLotQuality`).
- Replace the raw `dailyWeather` call with `weatherForStateRead({ seed: context?.seed,
  climate: state.climate, yearIndex: state.clock.yearIndex, day: state.clock.day })` (or export
  and reuse `storageWeather` from `src/farmbench/tools/registry/storage.ts:409`).
