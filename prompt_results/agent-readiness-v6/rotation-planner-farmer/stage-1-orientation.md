# Stage 1 — Orientation — rotation-planner

## Stage verdict

Partially functional.

## Scope

Use `get_field_status` with `include_zones`, `get_zone_detail`, `get_crop_guide` and `get_observation` to discover field/zone crop history, years-since, current stands, soil constraints and planting prerequisites without pagination hiding fields.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | field/zones read tools in `fieldWorkToolEntries` and `observabilityToolEntries` | Exposed | source-verified |
| Provider schema / fallback / aliases | `include_zones`, `zoneId` keys admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`; `availableToolsForState` | Enforced | source-verified |
| Handler | `buildObservation`, `buildZoneAlerts` `zone-observability.ts:484` | Real read | source-verified |
| Engine mutation | None (read-only) | N/A | source-verified |
| Scheduler / Night caller | Night agronomy pass | Runs | source-verified |
| Persisted state / invariants | `assertFarmPlanState`, `assertTillageState` | Guarded | source-verified |
| Observation | raw `fieldHistory`, no rotation acceptance/diversity fields | Partial | source-verified |
| Ledger / NAV / scoring | none at orientation | N/A | source-verified |

## Positive path

`get_field_status` returns field history and zones; `buildZoneAlerts` surfaces zone-level alerts; `ROTATION_INTERVAL_YEARS` is used in `createPlantingWorkOrder` (`registry-work-order-planting.ts:108`) as a planning input.

## Negative / guard path

There is no `get_field_rotation` tool and no rotation acceptance/diversity field in `FieldObservation`. The agent cannot read `yearsSinceHistoryCrop` or `rotationDiversityIndex` before a tight rotation is planted; history is only raw rows.

## Exact citations

- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (`:484`)
- `src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop` (`:40`)
- `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (`:470`)
- `src/farmbench/tools/registry-work-order-planting.ts` (`:108`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| R-01 | High | No rotation readout tool or observation fields; history is raw only. |
