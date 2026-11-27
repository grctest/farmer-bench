# Findings and fixes — thermal-index-early-warning farmer

Severity-ranked; all claims **source-verified**, no runtime probe.

## F0 — RESOLVED: "no live tick or tool caller" hypothesis is false

`heatStressIndex` / `heatStressDanger` / `heatStressThresholdForHumidity` are called in `src/farmbench/engine/observe-views.ts:2105-2123` (`projectHerdBlocks` → `buildObservationContext:2406` → `buildObservation:2280`); `coldStressIndex` / `stressIsDangerous` are called there **and** in the live nightly tick at `src/farmbench/engine/livestock-tick.ts:205-206`, where wind-chill changes health and mortality. `src/farmbench/engine/livestock.ts:711-727` re-exports them. Recorded explicitly so the stale hypothesis is not reintroduced.

## F1 — MEDIUM — Warnings have no enabling tool

`observe-views.ts:2113-2124` emits bare `heatDanger` / `coldDanger` booleans. The mitigation levers (`shelterKind`, `ventilationAirflowHours`, heated troughs) are persisted seams (`livestock-tick.ts:207-249`), but the observation does not name the tool that sets them.
**Fix:** add `enablingTool: 'manage_livestock shelter'` / `'manage_water_ops heat_trough'` to the danger rows.

## F2 — LOW — Duplicated thermal projections

`observe.ts:896-900` declares the fields, `observe-views.ts:2102-2124` computes them for `buildObservation`, and `tools/registry/foundation.ts:395-410` recomputes them for `get_herd_status`. Values agree today because both call the same `livestock-depth.ts` helpers, but a future drift would create two "official" indices.
**Fix:** export a single `thermalObservationFor(weather)` helper from `observe-views.ts` and call it in `foundation.ts`.

## F3 — LOW — Two heat-danger definitions in one payload

`stressIsDangerous(thi,'heat')` uses fixed `HEAT_DANGER_THI = 80` (`livestock-depth.ts:303`), while `heatStressDanger(tMax,rh)` uses the humidity-aligned threshold (`:281`); the observation publishes both as `heatDanger` and `thermalThreshold` without explanation.
**Fix:** publish `heatDangerFixed80` and `heatDangerHumidityAligned` separately, or pick one authority and document it in `lat.md/nutrient-herd-detail.md#Body condition and hazards`.

## F4 — LOW — No dedicated thermal advisory tool

Delivery is observation-only; `input-schema-fallbacks.ts` carries advisory keys (`airTemperatureC`, `relativeHumidityPct`, `ventilationOn`) but no tool returns an index payload.
**Fix:** document observation-only delivery in `lat.md/information-programs.md` or add a read-only `get_thermal_status` in `registry/observability.ts`.

## Working mechanics

Seeded weather (`weather.ts#dailyWeather/#weatherForRunDay`); NWS-style THI and wind chill (`livestock-depth.ts:267,289`); live danger flags in observation and tick (`observe-views.ts:2105`, `livestock-tick.ts:205`); shelter/ventilation/water mutations that change next-tick loss (`livestock-tick.ts:207-249`); exports from `livestock.ts:711-727`.
