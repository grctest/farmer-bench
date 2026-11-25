# Stage 1 — Orientation

**Verdict: Mostly ready.** The agent sees freeze exposure (frozen share, drinkable litres/share, heater state, paddock water) and a freeze alert, but the warning is reactive rather than forecast-led.

## What works

- `src/farmbench/engine/observe.ts#buildObservation` publishes weather (`tMinC`, wind) and per-herd `frozenFraction`, `drinkableWaterL`, `drinkableSharePct`, `heaterEffective` plus `nutrition.waterDaysRemaining` (`observe.ts:194-262`, `observe-views.ts:1366-1388`).
- `get_weather_forecast` and `get_climate` expose upcoming freezes (`tools/registry/observe.ts`), and `get_herd_status` reports frozen waterers and cover days.
- `check_rotation`/`graze_paddock` status data include `drinkableWaterShare` and `waterHeated` (`tools/registry/housing.ts:433,469,500,549`), so paddock-level exposure is visible.
- `observe-alerts.ts:921-930` emits `water:freeze:{herdId}` with `enablingTool: 'manage_water_ops'`.
- Generated schemas expose `heated`, `waterHeated`, `hours`, `herdId`, `tMinC` across the relevant tools (`input-schema-fallbacks.json`), so all arguments are expressible.

## What is broken / missing for an agent

- There is no forecast-driven freeze warning: `water:freeze` fires only when `herd.waterQuality.frozenFraction >= 0.5` has already been persisted by the Night tick. The `freezeRiskTonight` flag (`observe-views.ts:838-859`, `observe.ts:975`) belongs to irrigation `winterisation`, not stock water.
- `heaterEffective` reads only `herd.waterQuality.heated` (`observe-views.ts:1384-1386`) while the tick honours `waterOps.heatedTroughs` as well, so a heater installed through the engine seam can be effective but reported as not.
- `reserveQualityReport` in `get_herd_status` uses caller-supplied `tMinC`/`heatedWater`, so a defaulted call can say “safe” on a hard-freeze day.

## How to fix

- Add a `freezeForecastAlerts()` source using next-day `weatherForRunDay().tMinC` and `waterFreezeFraction`, with projected share and `enablingTool`; OR `waterOps.heatedTroughs` into `heaterEffective`.

## Citations

`lat.md/tools#Observations`; `lat.md/land-water#Water operations`; `src/farmbench/engine/observe.ts:194-262,968-976`; `src/farmbench/engine/observe-views.ts:838-859,1366-1388`; `src/farmbench/engine/observe-alerts.ts:921-930`; `src/farmbench/tools/registry/housing.ts:433,469,500`.
