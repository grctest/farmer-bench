# Stage 1 — Orientation

**Verdict: Mostly ready.** Cold forecasts, wind-chill, feed/bedding cover and housing headroom are all exposed; the gap is that no alert warns of an impending cold/feed-cover shortfall with an enabling tool.

## What works

- `src/farmbench/engine/observe.ts#buildObservation` publishes `weather.tMinC`, `windMs`, and per-herd `windChillC`, `coldDanger`, `nutrition.feedDaysRemaining`/`waterDaysRemaining`, `shelterKind` and `healthPct` (`observe.ts:194-262`, `observe-views.ts:1330-1449`).
- `get_weather_forecast` gives a 7-day outlook, `get_climate` the active regime, and `get_winter_ration` reports the coming hay/silage/bedding/frozen-water requirement with `enablingTool` hints (`tools/registry/field-work.ts:1251-1304`).
- `get_herd_status` reports cover days, frozen waterers and housing grade (`tools/registry/foundation.ts:376-415`), and `reserveQualityReport` emits "water frozen"/"feed under one day" strings (`livestock-reserves.ts#reserveQualityReport:295-353`).
- Housing headroom is in the observation (`lat.md/tools#Observations`), and `checkHousingCapacity` gates moves (`housing.ts#checkHousingCapacity`).

## What is broken / missing for an agent

- No `cold`/`cover` alert source in `observe-alerts.ts`: the per-herd loop (`:921-979`) has no wind-chill danger or low-cover alert; `COLD_STRESS_DANGER` is a Night-only notice (`livestock-tick.ts:215-224`).
- `reserveQualityReport` in `get_herd_status` is caller-sourced (`tMinC` default, `heatedWater`) rather than derived from the persisted nightly frozen-share, so the readout can disagree with settlement.
- Housing capacity and `get_winter_ration` are separate reads; no single view reconciles housing kind, shelter kind and heated-water state.

## How to fix

- Add `coldAlerts()` to `buildObservation` using forecast `tMinC` + `windMs` + `coverDays`, with `enablingTool` values `move_herd`, `manage_livestock action=feed` and `manage_water_ops action=heater`.
- Source `get_herd_status` reserve/freeze fields from the persisted nightly `frozenFraction`.

## Citations

`lat.md/tools#Observations`; `lat.md/community-welfare#Housing and pasture`; `lat.md/weather#Daily weather`; `src/farmbench/engine/observe.ts:194-262`; `src/farmbench/engine/observe-views.ts:1330-1449`; `src/farmbench/tools/registry/field-work.ts:1251-1304`; `src/farmbench/tools/registry/foundation.ts:376-415`; `src/farmbench/engine/livestock-reserves.ts:295-353`.
