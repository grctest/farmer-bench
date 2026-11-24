# 01 — Orientation

Can the agent see waterlogging, drainage state, outlets and blowouts?

## Intended behavior

`lat.md/land-water.md#Drainage`, `lat.md/crops.md#Soil` describe these as observable.

## What works now (source-verified)

- Observation exposes `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay` and `waterwayConditionPct` (`src/farmbench/engine/observe-views.ts:1201-1214`).
- `get_field_status` reports `outletBlocked` (`src/farmbench/tools/registry/observability.ts:982-984`) and effective drainage (`src/farmbench/tools/registry/infrastructure.ts:606`).
- Blowout alert names `repair_tile` (`src/farmbench/engine/observe-alerts.ts:604-610`).

## What is broken or missing now

- **D-03 residual:** no `outletControl`/`outletSetDay`, waterlogging factor or inspection-due fields in the main projection.

## Exact fixes

1. Add an `outlet` block and `inspectionDue` field to the field observation view.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
