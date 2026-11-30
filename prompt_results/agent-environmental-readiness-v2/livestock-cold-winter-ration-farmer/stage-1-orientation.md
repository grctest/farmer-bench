# Stage 1 — Orientation

**Verdict: Reads can disagree with settlement on cold and bedding.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/community-welfare.md#Housing and pasture` and `lat.md/weather.md#Daily weather` expect the agent to see winter pressure versus supply.

## What works

- [source-verified] `buildObservation` publishes housing, bedding age, cold-wet flags and reserve quality from regime-aware weather (`observe-views.ts:2144`); `get_winter_ration`, `move_herd` and `manage_water_ops` are registered tools.

## What is broken or missing for the agent

- [source-verified] `get_herd_status` (`tools/registry/foundation.ts:219-225`) uses raw `dailyWeather`, while the tick uses `weatherForRunDay({ climate, ... })` (`livestock.ts:377-386`) and observation uses the same (H2). A cool regime's −2 °C shift makes the tool's cold warning diverge from the live band.
- [source-verified] `foundation.ts:484,496` treats bedding dry for `<= 2` days; engine and observation use `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:531,661`, `observe-views.ts:1933`) (M3).

## How to fix

- Share one `herdWeatherFor(state, context)` across readers, and import `BEDDING_DRY_DAYS` in `foundation.ts`.

## Renewal (current source)

Stage is partly functional: `get_herd_status` now uses `weatherForStateRead` (former H2 resolved), but its bedding-dry window is still 2 days against the engine's `BEDDING_DRY_DAYS = 7` (F2). Observation publishes housing, bedding age and reserve quality from regime-aware weather.
