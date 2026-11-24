# Stage 1 — Orientation

The agent must see grid state, generator fuel, automation rules and failed assets before relying on them.

## Intended behavior

`lat.md/land-water#Farm utilities`, `lat.md/tool-domains` describe visible power, fuel and automation state in observations.

## What works now (source-verified)

- `get_power_status`, `get_machinery_status`, `get_automation_status`, `get_infrastructure_status` and `get_sensors` return live state (v3 verified).
- **RP-05 FIXED:** `src/farmbench/engine/observe-views.ts:1095-1096` publishes `outageDaysRemaining`/`generatorFuelL`; `src/farmbench/engine/observe-alerts.ts:512,766` emits outage/fuel alerts naming enabling tools.

## What is broken or missing now

- **RP-11:** `get_grid_status` still returns spatial grid geometry (`src/farmbench/tools/registry/grid.ts:81`); the duplicate registration in `registry/observability.ts` was removed, but the name still collides semantically with power-grid expectations.

## Exact fixes

1. Rename to `get_spatial_grid_status` with a backwards-compatible alias, or cross-reference `get_power_status` in the description.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
