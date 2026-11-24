# Stage 1 — Orientation

Can the agent see trafficability, its reason and texture-driven drainage?

## Intended behavior

`lat.md/crops.md#Soil`, `lat.md/land-water.md#Drainage` describe these as observable state.

## What works now (source-verified)

- **CT-04 FIXED (partial):** observation projects compaction, `waterFilledPoreSpace`, `pondDepthMm` (`src/farmbench/engine/observe-views.ts:1158-1181`), tile/blowout/condition/effective drainage/waterway condition (`:1201-1214`), and soil class (`:1173`).
- `get_field_status` exposes `trafficable`, outlet state (`src/farmbench/tools/registry/observability.ts:175,982-984`) and `trafficabilityReason: soilTrafficabilityReason(field.soil)` (`:191,1016`).
- Observation carries `trafficabilityReason` (`src/farmbench/engine/observe-views.ts:1183`) and work-window advisories (`assessWorkWindow` at `:985`). **CT-04 FIXED.**

## What is broken or missing now

- No combined work-window *gating* view: `workWindowGate` (`src/farmbench/engine/work-windows.ts:183`) still has no production caller (CT-03).

## Exact fixes

1. Gate dispatch on `workWindowGate`; window advisory reads are already present.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
