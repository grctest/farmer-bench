# Stage 6 — Windows

Work-window statuses should combine smoke, lightning and trafficability for field work.

## Intended behavior

`lat.md/weather.md#Work windows` describes combined statuses.

## What works now (source-verified)

- `manage_work_windows read/enable` is callable (`src/farmbench/tools/registry/work-windows.ts:44`); `workWindowAlerts` and a `mud` machine alert are published (`src/farmbench/engine/observe-alerts.ts:752-755`).
- `assessWorkWindow` is now surfaced in field reads (`src/farmbench/tools/registry/observability.ts:898,1240`; `src/farmbench/engine/observe-views.ts:985`) and `get_field_status` reports trafficability and its reason (`:175,191`).

## What is broken or missing now

- **CT-03:** `workWindowGate` (`src/farmbench/engine/work-windows.ts:183`) still has no production caller; windows are advisory only — not consulted by scheduler dispatch or work-order creation.

## Exact fixes

1. Gate dispatch on `assessWorkWindow`; return `enabled:false` before enablement.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
