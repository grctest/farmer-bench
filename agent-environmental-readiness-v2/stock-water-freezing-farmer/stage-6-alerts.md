# Stage 6 — Alerts

**Verdict: Partially ready.** There is a structured freeze alert with an enabling tool and a nightly low-water notice, but no forecast lead, trend or escalation, and the alert is keyed to settled frozen share only.

## What works

- `src/farmbench/engine/observe-alerts.ts:921-930` emits `water:freeze:{herdId}` (high severity) when `herd.waterQuality.frozenFraction >= 0.5`, naming the drinker and `enablingTool: 'manage_water_ops'`.
- `src/farmbench/engine/observe-alerts.ts` also includes `waterOpsAlerts(state)` (`observe-views.ts:1784`), which derives alerts from recorded `troughChecks` (`water-operations.ts:408-444`).
- The tick posts `WATER_AVAILABILITY_LOW` with the drinkable percentage (`livestock-tick-helpers.ts:206-217`) and the husbandry discipline adds a frozen-water leading note (`livestock-husbandry.ts:321-334`).
- Paddock-level freeze is visible in `check_rotation` data (`tools/registry/housing.ts:433,469,500`).

## What is broken / missing for an agent

- No forecast-driven warning: `waterOpsAlerts` only reads existing checks, and `buildObservation` does not project tomorrow's `tMinC` into frozen share (`freezeRiskTonight` is irrigation-specific, `observe.ts:975`). The agent learns after the night has applied losses.
- `waterOpsAlerts` scans only `ops.troughChecks.slice(-3)` and `checkStockWater` caps records at 24, so there is no multi-day freeze trend or escalating severity.
- Alert payloads carry no `frozenFraction`, `projectedHeadLoss` or explicit action string; the `manage_livestock` thaw escape is not named anywhere.

## How to fix

- Add `freezeForecastAlerts()` from next-day weather + `waterFreezeFraction`, track bounded `frozenDays` in `WaterOpsState`, and include `herdId`, `frozenFraction`, `projectedHeadLoss` and an `action:'heater'` hint on each alert.

## Citations

`lat.md/tools#Observations`; `lat.md/weather#Forecasts`; `src/farmbench/engine/observe-alerts.ts:921-930`; `src/farmbench/engine/water-operations.ts:251-279,408-444`; `src/farmbench/engine/observe-views.ts:1784`; `src/farmbench/engine/observe.ts:975`; `src/farmbench/engine/livestock-tick-helpers.ts:206-217`.
