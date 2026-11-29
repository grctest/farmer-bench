# Stage 1: orientation (rotation-planner, v6 re-run)

**Verdict:** Functional (source-only). Audit control: seed 1 (recorded, not executed), `standard` (zones opt-in), `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `get_field_status(include_zones)`, `get_zone_detail`, `get_crop_guide`, `get_observation` | `tools/registry/observability.ts#observabilityToolEntries` | read-only | source-verified |
| Reachable | history helpers | `engine/field-history.ts#withFieldHistory`, `yearsSinceHistoryCrop` | field/zone stores | source-verified |
| Observable | `buildZoneAlerts`, zone observability | `engine/zone-observability.ts` | `FLOWER_CUT_STATUS`/rotation alerts | source-verified |

## Trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → the four reads expose field/zone crop history, years-since, current stands, soil constraints and planting prerequisites. `withFieldHistory`/`yearsSinceHistoryCrop` derive years-since from persisted history; `buildZoneAlerts` publishes zone-level status before a plan or planting commits. Pagination under `standard` shows whole fields; `realism_v1` adds up to six zones/field. No state mutation at this stage.

Finding link: [R-01](../findings-and-fixes.md#r-01--rotationacceptance-is-advisory-and-never-refuses-a-planting).
