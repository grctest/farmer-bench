# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: eligible crop/storage bands, current windrows/lots, cure advice, alerts and capacity prerequisites are visible before production.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Forage status | `manage_forage action=status` (`src/farmbench/tools/registry-work-order-forage.ts:262`) -> `forageAlerts` (`src/farmbench/engine/forage.ts:1682`), lots, windrows, tests, budget | source-verified |
| Field status | `get_field_status` (stand, soil, stress, harvest readiness) | source-verified |
| Weather | `get_weather_forecast` with p10/p50/p90 uncertainty | source-verified |
| Levers | `get_profit_levers` (forage lever registered) | source-verified |
| Storage bands | `FORAGE_STORAGE` / `FORAGE_STORAGE_CAPACITY_KG` (`forage.ts:140-141`) | source-verified |
| Crop set | `FORAGE_CROPS` (`forage.ts:73`) and `isForageCropId` (`:102`) | source-verified |

Read-only stage.

No findings at this stage.
