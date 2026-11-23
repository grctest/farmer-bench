# Stage 1 — Orientation

## Question

Under `--seed 1`, does the agent see per-zone soil/crop state, zone acreage, field quality and the NAV breakdown before it acts?

## Intended contract (docs)

`lat.md/tools.md#Observations` says `buildObservation` projects fields, work orders, notices and NAV into one view; `lat.md/engine-support.md#Zones and spatial readers` says zone NAV, pagination and spatial-health readers connect realism data to reports; `lat.md/spatial-realism.md#Field zones` says each zone carries its own soil, crop and yield potential; `lat.md/scoring.md#NAV and outcomes` says NAV is the single source of truth with a detailed breakdown. `lat.md/tool-domains.md#Schema fallbacks` promises handler arguments such as `zoneId` are expressed in provider-facing schemas.

## What works

- `get_management_zones` is live and callable: with a state carrying zones `Z-SMALL@4` and `Z-LARGE@36`, it returns `fields[0].zoneCount: 2` and `zones[]` with `id`, `acres`, `sharePct` (`10` and `90`), `yieldPotentialPct` and `cropId` (`corn` on the planted zone).
- `get_zone_detail` returns `fieldId, zoneId, acres, cropId, stage, yieldPotentialPct, pestLevel, diseaseLevel, progress, prescriptions, grid, cells, cellsTotal, nextCursor, sensor`.
- `get_nav_breakdown` is live (`src/farmbench/tools/registry/observability.ts#getNavBreakdown:856`): it returns `totalCents`, all NAV components (including `growingCrops`), and paged `zones`/`lots` sections.
- `get_grid_status` publishes the live raster summary including `zoneMoistureMm` per zone, via cached `zoneMean` (`observability.ts#liveGridSummary:419-455`).
- The base observation is rich and the fallbacks expose the needed arguments: `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:264-290`) includes `fieldId`, `field_id`, `zoneId`, `zone_id`.

## What is broken or missing for an AI agent

- The default observation shows only **field-level** soil: `fields[0] = {id, acres, trafficable, soilWaterMm, soilTemperatureC, gddAccrued, soilNitrateKgHa}`. No per-zone state, no zone acreage, no field/zone quality (`qDay`) appears. `Object.keys(observation)` after a seed-1 run contains no `qDay`/`fieldQDay`/`zones` key.
- No tool exposes field quality or zone quality: readback of `get_field_status`, `get_nav_breakdown`, `get_grid_status` and `get_management_zones` after a planted 30-day season had zero occurrences of `qDay`, `fieldQDay` or `scalars`.
- **NAV zones section is empty for tool-planted zones.** `get_nav_breakdown` returned `zones: []`, `zonesTotal: 0`, `growingCrops: 0` even though both zone stands were `mature` (see [05-zone-value](05-zone-value.md)).
- `detailedNavSync` (`src/farmbench/engine/state/nav.ts:78`) has no live caller in `src/`; the tool reaches `computeDetailedNav` directly instead. The published wrapper is dead.

## Fix

1. Add a compact `zones` view to `src/farmbench/engine/observe.ts#buildObservation` carrying each zone's `id`, `acres`, `sharePct`, stand stage/GDD/quality and its contribution to field quality, so a text-only agent can orient without four tool calls.
2. Publish `fieldQDay` / `qDayByZone` through `get_grid_status` and `get_field_status` once the state seam in [08](08-evidence-and-settlement.md) exists; today the values are unreachable from the tool surface.
3. Remove `detailedNavSync` or route `getNavBreakdown` through it so the public helper has a live caller.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:777`; `src/farmbench/tools/registry/observability.ts#getNavBreakdown:856-884`, `#liveGridSummary:419-455`, `#getZoneDetail:290`; `src/farmbench/tools/registry/advanced-systems.ts#getManagementZonesTool:1518-1584`; `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:264-290`; `src/farmbench/engine/state/nav.ts#detailedNavSync:78`; `--seed 1` probe fields `OBS keys`, `OBS fields[0]`, `TOOL <name> qDay?/scalars?`.
