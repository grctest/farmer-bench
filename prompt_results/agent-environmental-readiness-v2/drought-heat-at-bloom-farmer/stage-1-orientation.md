# Stage 1 — Orientation (drought-heat-at-bloom)

**Status: partially working.** Regime, drought/heat weather and flowering-risk alerts are visible, but the heat alert's enabling tool is dangling and there is no apiary-specific drought alert.

## Design intent

`lat.md/weather.md#Climate regimes` says agents read the active regime through `get_climate`; `lat.md/events-markets.md#Events` covers heat waves/drought spells; prompt §3.1 requires seeing regime, drought state and heat forecasts before committing hives.

## What works

- `src/farmbench/engine/observe.ts:932-942` publishes `Observation.climate.regime` (`kind`, `severity`, `endsYearIndex/Day`) and `enabledExtremePack`; weather view (`:904-931`) includes `tMaxC`, `tMinC`, `precipMm`, `windMs`, `relativeHumidityPct` and `heatDome {armed, hotDayStreak, triggerTempC, requiredHotDays}`.
- `get_climate` is registered (`tools/registry/advanced-systems.ts:1670`); `get_extreme_outlook` (`tools/registry/events.ts:94`) exposes calibrated extremes.
- Flowering-heat alert with `floweringHotDays` and projected flowering day: `src/farmbench/engine/observe-alerts.ts:846-857`.
- `apiaryAlerts` publishes a low-severity bloom-window alert (`bees.ts:600-607`) and smoke/mite/withdrawal alerts (`:608-703`).
- Schema fallbacks expose heat/drought arguments (`input-schema-fallbacks.ts:22-161`, e.g. `tMaxC`, `precipMm`, `forecastMaxTempCAtFlowering`).

## What is broken / missing

- The flowering-heat alert names `get_field_status`, which is **not registered** (the live read is `get_fields` at `observe.ts:287`).
- No alert maps an active drought event/regime to apiary nectar risk with an enabling tool; `apiaryAlerts` has no `drought`/`heat` case.
- Heat-dome arming depends on 5 consecutive ≥35 °C days (`events.ts:154-157`), which ordinary seeded weather never reaches (see stage 4).

## How to fix

Register `get_field_status` alias or correct the alert string; add an `apiary:drought`/`apiary:heat` alert driven by `state.climate.regime.kind` and active `drought`/`heat_dome` events, naming `manage_bees action=forage` and `get_climate`.
