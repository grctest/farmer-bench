# Stage 1 — Orientation: cold forecast, wind-chill, herd status, reserves and housing

Purpose: the agent must see winter pressure versus supply. **Verdict: two read-side defects can hide the pressure.**

## Design intent

`lat.md/weather.md#Daily weather`:7; `lat.md/nutrient-herd-detail.md#Reserves and mortality`:57; `lat.md/community-welfare.md#Housing and pasture`:59.

## Source verification

- `foundation.ts:219-225` uses `dailyWeather`, not `weatherForRunDay` (H2) `[source-verified]`; the tick uses regime-aware weather (`livestock.ts:377-386`) `[source-verified]`.
- `foundation.ts:484,496` uses a 2-day bedding-dry window versus the engine's 7 (M3) `[source-verified]`.
- `observe-views.ts:2413-2421` is regime-aware, so `get_observation` and `get_herd_status` disagree `[source-verified]`.

## What works

`get_observation` publishes herd weather, feed/water reserve cover and housing capacity with regime-correct tMin.

## What is broken or missing for an AI agent

- **H2:** `get_herd_status` cold signal is regime-blind `[source-verified]`.
- **M3:** the same tool can report bedding dry three days before the engine applies cold-wet losses `[source-verified]`.

## How to fix

Share `herdWeatherFor` and import `BEDDING_DRY_DAYS`. See `findings-and-fixes.md` H2, M3.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
