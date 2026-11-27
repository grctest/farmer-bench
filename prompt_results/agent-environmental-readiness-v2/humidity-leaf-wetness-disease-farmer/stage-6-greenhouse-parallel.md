# Stage 6 — Greenhouse parallel

**Verdict: Functional and weather-coupled.** Covered-crop humidity is blended with outside RH by mode, is agent-settable, and reaches crop quality at settlement; the prior "mode-driven only" gap is resolved.

## Design intent

`lat.md/crops#Greenhouse climate and IPM` says `greenhouseDiseaseFactor` raises pressure above a humidity threshold and the settlement helper carries warm degree-hours into quality.

## Traced caller chain

`enableGreenhouseClimate`/`setGreenhouseClimate` (`greenhouse-climate.ts:153-193`, tool `manage_greenhouse`) → `greenhouseDiseaseFactorForDay(seed, day, climate)` (`:215-235`, blends inside humidity with `dailyWeather(...).relativeHumidityPct` at exchange 0.35 vent / 0.12 otherwise) → `greenhouseSettlementDiseaseFactor(seed, day, climate)` (`:246-270`, adds a bounded heat-mode degree-hour term) → `agronomy.ts:1172-1178` → `fieldPestQuality` disease factor.

## What works (source-verified)

- `greenhouseDiseaseFactor` raises pressure above `MOLD_HUMIDITY_THRESHOLD = 78%` by up to 1.0, reduced 0.15 per beneficial release (capped 0.5) (`greenhouse-climate.ts:196-208`).
- `targetHumidityPct` is a persisted, validated field setting (`greenhouse-climate.ts:153-193`; `observe.ts:862`, `observe-views.ts:1894-1895`) and is expressible in the generated schema (`input-schema-fallbacks.json#tools.manage_greenhouse` includes `targetHumidityPct`), so an agent can control it.
- `greenhouseSettlementDiseaseFactor` is actually called by the live agronomy tick (`agronomy.ts:1174-1178`), so covered-crop humidity is consequential, not cosmetic.

## What is broken / missing for an AI agent (source-verified)

- The weather used for the greenhouse blend is raw `dailyWeather` (`greenhouse-climate.ts:224`), not the regime-aware `weatherForRunDay`, so a climate regime's humidity shift is invisible inside the cover.
- The outside exchange rate is a fixed 0.35/0.12 by mode; there is no agent control over ventilation rate beyond the three modes, so fine humidity management is coarse.
- No greenhouse-specific `infectionPressure`/`diseaseRisk` in `FieldObservation` beyond the generic stand fields; `targetHumidityPct` is observed, but the resulting pressure is not forecast.

## How to fix

Use `weatherForRunDay` for the greenhouse outside RH, publish a `greenhouseDiseaseRisk` forecast, and add a bounded continuous vent-rate argument if finer control is intended.
