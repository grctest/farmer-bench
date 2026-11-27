# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see coverage masks, zone acreage and setback geometry before a half-field pass?

## What works [source-verified]

- `get_zone_detail` (`src/farmbench/tools/registry/observability.ts:1074-1189`) returns `fieldId`, `zoneId`, `acres`, crop/stage, `yieldPotentialPct`, pest/disease, `lastScouted`, progress, prescriptions, a `grid` sub-object (`cellM`, `widthCells`, `heightCells`, `totalCells`) and paginated synthetic `cells` rows.
- `get_work_orders` (`src/farmbench/tools/registry/observe.ts:413-427`) exposes order `coverage.doneRuns`, `doneAcres`, `zoneProgress` (generated from `advanceWorkOrder` in `work-orders.ts:1041-1054`), so an agent can see how much of each zone is worked.
- `get_soil_status` / `get_field_status` (`observability.ts:2095,435`) publish field soil and water-distance context; `get_crop_protection_label` (`w3-read-tools.ts`, `lat.md/tool-catalog.md#Info, compliance, and systems`) exposes label buffer magnitudes.

## What is broken or missing

- The `cells` rows in `get_zone_detail` are index stubs (`observability.ts:1144-1147`) with no per-cell N/P/K, worked mask, burn or spray value.
- `coverage.doneRuns` is a run-length encoding of worked cells, not a per-cell mask the agent can reason about directly; no tool renders a half-field coverage map.
- Setback geometry (`distanceToWaterM`, `distanceToWellM`, `distanceToHouseM`) is an *input* to `applyManureToZones` (`spatial-nutrients-spray-health.ts:1014-1016`), not a state field published by a read tool; the agent must know local geometry from `get_soil_status`/label reads and supply it.

## Fix

Add a `coverageMask` preview to `get_work_orders` (decoded from `doneRuns` with `createGridRef`), render worked vs headland cell counts, and expose field setback distances through `get_field_status`. Register a `get_spatial_health` read that publishes per-zone N/P/K, burn and qDay means.
