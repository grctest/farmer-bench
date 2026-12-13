# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see per-zone soil/crop state, zone acreage, field quality and the NAV breakdown before it acts?

## What works

- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`) lists per-zone `zoneId`, `acres`, `cropId`, `yieldPotentialPct`, progress, stand stage (via `get_zone_detail`), pest/disease and prescriptions.
- `get_zone_detail` (`observability.ts#getZoneDetail`) adds the grid summary and paged cell rows.
- `get_zones` (`src/farmbench/engine/field-zones.ts#describeFieldZones`) returns field acres, headland acres, zone count, yield factor, `rollupZoneScalars` (weed seedbank, spray damage, pest, disease, progress) and per-zone share percentages.
- `get_nav_breakdown` (`tools/registry/observability.ts`) publishes every NAV bucket, and `get_grid_status` adds `qDayByZone`/`fieldQDay`.
- Zone soils are readable per zone through the zone readers; `zoneSoils` is canonical state (`state/field-state.ts:168`).

## What is missing

- There is no single readout that ties a zone's `qDay` to its crop value and to the NAV bucket; the agent must join `get_grid_status`, `get_zones` and `get_nav_breakdown`.
- Per-cell quality is not exposed (only the zone rollup).

## Assessment

Orientation is adequate for zone-level reasoning. The join across tools is manual but all pieces are public.

Runtime behavior: **not re-probed**.
