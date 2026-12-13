# Stage 1 - Orientation

Trace `get_field_status`, `get_drainage_status`, `manage_water_ops action=status`, and `get_infrastructure_status`: are waterlogging, outlets, blowouts, condition, and inspection dues visible with enabling tools?

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_drainage_status` and `get_infrastructure_status` are registered in `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (`infrastructure.ts:391`, `:914`); `manage_water_ops` in `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` (`water-operations.ts:89`, phase M/A/E); `get_field_status` in the observability entries. | source-verified |
| Reachable | All are reads or free operations; `get_drainage_status` requires a field id only. | source-verified |
| Executed | `get_drainage_status` projects per field: `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `outletBlocked`, `outletControl`, `outletSetDay`, `retentionPct`, `blowoutProbability` and an `enablingTool` (`infrastructure.ts:940-995`). `get_field_status` carries the same drainage fields (`src/farmbench/engine/observe.ts` field projection; `lat.md/precision-agronomy` reads). | source-verified |
| Effective | Values are read from the persisted `field.drainage` seam, not caller labels: `effectiveDrainageCoefficientMmPerDay(field.drainage)` (`src/farmbench/engine/tile-drainage.ts:187-206`), `controlledDrainageRetention` (`src/farmbench/engine/water-operations.ts:764-777`), `stormTileBlowoutProbability` (`tile-drainage.ts:519-...`). | source-verified |
| Observable | Blocked outlet, blowout, condition, retention and next tool are all published; a blowout also raises the field alert naming `repair_tile` (`src/farmbench/engine/observe-alerts.ts:1166-1172`). | source-verified |
| Recovery | `enablingTool` is `install_tile`, `repair_tile` or `manage_water` (`infrastructure.ts:987-993`) - the last is not a registered tool name (D-05). |

## Trace

- `get_drainage_status { fieldId }` -> per-field drainage projection with `enablingTool`.
- `manage_water_ops action=status` -> `waterOpsFor(state)` frost/trough/pivot records (`water-operations.ts:346-...`), not drainage detail.
- `get_field_status` -> field record including drainage and work-window data.
- Hidden state: none for the basics; the daily blowout roll is not predictable but its probability is published.
