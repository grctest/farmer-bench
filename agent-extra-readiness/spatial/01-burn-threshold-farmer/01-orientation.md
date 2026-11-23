# Stage 1 — Orientation

## Question

Under `--seed 1`, does `get_field_status` or observation expose per-cell nutrient/spray state and `cellM`, or only whole-field scalars?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell nutrient and spray health` (lines 43–46) says realism applications resolve per cell with burn thresholds that keep cell means from breaking the legacy whole-field burn bug. `lat.md/spatial-realism.md#Grid truth` (lines 13–17) says rasters hold per-cell layers advanced in dirty chunks. `lat.md/tool-catalog.md#Observation and memory` (lines 7–11) names `get_field_status`-style observability tools; `lat.md/tool-domains.md#Registry groups` (lines 7–11) names the registry assembler.

## What works

- `--seed 1` dispatcher probe ([`evidence/probe-orientation.json`](evidence/probe-orientation.json)): `get_observation`, `get_field_status`, `get_grid_status` all return `ok:true` in both rulesets.
- `cellM` **is** exposed in realism through `get_grid_status`: grid geometry `{cellM: 1, widthCells: 200, heightCells: 809, chunkCells: 64}`; the probe's `mentionsCellM` is true for realism and false for standard, matching `README.md#Rulesets`.
- The tool surface exposes the relevant actions: `spray_field`, `fertilise_field`, `start_work_order`, `activate_work_order`, `get_grid_status`, `get_zone_detail`, `get_zone_alerts`, `get_spray_stop_status`.

## What is broken or missing for an AI agent

- **No per-cell nutrient/spray/burn/qDay state in any observation tool.** Probe scans of `get_observation`, `get_field_status`, `get_grid_status` in both rulesets: `mentionsNutrient` only from `get_field_status` (field scalar soil), `mentionsSprayDamage: false`, `mentionsQDay: false`, `mentionsNutrient` (per-cell) false everywhere. `liveGridSummary` (`src/farmbench/tools/registry/observability.ts#liveGridSummary:419-456`) returns only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm` — no nutrient layer, spray damage or burn factor.
- **`get_zone_status` does not exist.** Probe: `UNKNOWN_TOOL` for `get_zone_status`; the real tool is `get_zone_detail` (`src/farmbench/tools/registry/observability.ts:293`). Agent prompts that reach for `get_zone_status` hit a dead end.
- **The threshold table is not a tool.** `spatialNutrientSprayThresholdTable()` has no dispatcher route (see [stage 2](02-threshold-table.md)), so an agent cannot read the burn triggers it is supposed to respect.

## Fix

1. Extend `liveGridSummary` (`observability.ts:419`) with `zoneNutrientQ`, `burnFactor` and `qDay` per zone from `lastGridTickStats()`/`gridEntryFor`, and add them to `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`).
2. Register a read-only `get_spatial_health` / `get_spatial_thresholds` tool in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` exposing `spatialNutrientSprayThresholdTable()` and current per-zone burn flags.
3. Document the real zone tool name (`get_zone_detail`) in agent-facing tool descriptions; consider aliasing `get_zone_status`.

## Evidence citations

`src/farmbench/tools/registry/observability.ts#liveGridSummary:419-456`, `#getGridStatus:458`, `src/farmbench/tools/registry/field-work.ts#spray_field:179` / `#fertilise_field:406`; `--seed 1` probe fields `toolNames`, `standard`, `realism_v1`, `scan`.
