# Stage 1 — Orientation: freeze forecast, stock-water status, drinkable share, reserves and paddock share

Purpose: the agent must see the freeze threat before Night. **Verdict: reads exist, but the check tool uses raw weather and alerts lack detail.**

## Design intent

`lat.md/land-water.md#Water operations`:87; `lat.md/nutrient-herd-detail.md#Reserves and mortality`:57; `lat.md/tool-domains.md#Schema fallbacks`:47.

## Source verification

- `water-operations.ts:441` `checkStockWater` uses `dailyWeather(seed, clock.day)` (M4) `[source-verified]`.
- `tools/registry/water-operations.ts:85` exposes the check; `foundation.ts:439` and `observe-views.ts:2144-2146` publish heater/frozen share `[source-verified]`.
- `waterOpsAlerts` is exposed via `manage_water_ops` but returns only ids (H2, L6) `[source-verified]`.

## What works

The agent can read frozen fraction, drinkable share, water reserve cover and paddock water share through registered tools and `get_observation`.

## What is broken or missing for an AI agent

- **M4:** the check's freeze fraction is regime-blind `[source-verified]`.
- **H2/L6:** no proactive forecast alert for unchecked herds, and alert payloads are ids only `[source-verified]`.

## How to fix

Use `weatherForRunDay` in `checkStockWater`, add forecast alerts and full alert objects. See `findings-and-fixes.md` M4, H2, L6.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
