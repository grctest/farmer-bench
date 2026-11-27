# Stage 1 — Orientation

## Question

Under `realism_v1`, can the agent see the field's zones and their per-zone crop state before it acts?

## Intended contract (docs)

`lat.md/spatial-realism.md#Field zones` (lines 7–11) says a field splits into up to six zones with their own soil, crop and yield potential, and names `plantZone`, `advanceAllZones`, `harvestZone` as the zone crop lifecycle. `lat.md/tools.md#Observations` (lines 19–25) says `buildObservation` projects fields into one compact view. `lat.md/engine-support.md#Zones and spatial readers` (lines 49–53) names `planPlantFanout`, `planHarvestFanout` and `mixedFieldNotice` for mixed fields. `lat.md/README` ruleset note: zones exist only under `realism_v1`, never `standard`.

## What works

- `createRun({seed:'1', rulesetId:'realism_v1', spatial:{cellM:10}})` produces `runConfig.rulesetId === 'realism_v1'` and a `zones` array on `F-001`; the `standard` run has `zoneCount: 0` (probe1-orientation).
- Zone reads exist and are reachable through the dispatcher: `get_field_status` (ok), `get_zone_detail` (ok), `get_grid_status`, `get_zone_alerts`, `get_management_zones` (probe1b-zones). `get_field_status.data.fields[0].zones` reports `zoneId`, `acres`, `cropId`, `yieldPotentialPct` and `zoneCount`.
- After a real multi-zone plant, `state.notices` and `buildObservation().alerts` show three `ZONE_COMPLETE` alerts (`ZONE_COMPLETE:WO-001:Z-01|Z-02|Z-03`), so zone *completion* is agent-visible (probe4-e2e-plant).

## What is broken or missing for an AI agent

- **No per-zone crop state in the observation.** The `--seed 1` probe shows `obs.fields[0]` has 23 keys (`soilWaterMm`, `gddAccrued`, `stoneLoad`, …) but no `zones` key; `obs.fields[0].zones === null` after 3-zone planting (probe2-main, probe4-e2e-plant). The projection is `src/farmbench/engine/observe-views.ts:348-407` via `FieldObservation` (`observe.ts#FieldObservation:79`).
- **`get_zone_detail` misreports zone crop stage.** With `zone.cropStand.stage === 'planted'`, the tool returns `stage: null` because `src/farmbench/tools/registry/observability.ts:373` reads `field.cropStand?.stage` (field-level), not `zone.cropStand?.stage`. Its response also has no `gddAccrued`, `gddTarget`, `cumulativeQuality` or `standStatus` keys (probe2-main `stage4_zoneDetail`).
- **No zone-specific read by the obvious names.** `get_zone_status` and `get_zone_crop_status` both return `UNKNOWN_TOOL` (probe1-orientation). The agent must discover `get_zone_detail`/`get_field_status` from the registry.
- **The default opening is single-zone.** In realism seed 1, `F-001` has exactly one zone (`Z-01`, 40 ac). The mixed-field fan-out paths are not exercised by default play; the probes had to construct a 3-zone field (probe1b-zones, probe4-e2e-plant).

## Fix

1. Add a compact `zones` view to `FieldObservation` (`src/farmbench/engine/observe.ts#FieldObservation:79`, projection at `observe-views.ts:348`) carrying `{id, acres, standStatus, cropId, stage, gddAccrued, gddTarget, cumulativeQuality}` per zone.
2. In `getZoneDetail` (`src/farmbench/tools/registry/observability.ts:365-399`), replace `stage: field.cropStand?.stage` with `stage: zone.cropStand?.stage` and add `standStatus`, `gddAccrued`, `gddTarget`, `cumulativeQuality` from `zone.cropStand`.
3. Register `get_zone_status` as an alias of `get_zone_detail`, or document the canonical name in the `get_observation` text surface.
4. Add a realism opening scenario with ≥2 heterogeneous zones so orientation and fan-out are exercised by a fixed-seed run.

## Evidence citations

`src/farmbench/engine/observe.ts#FieldObservation:79`; `src/farmbench/engine/observe-views.ts:348-407`; `src/farmbench/tools/registry/observability.ts#getZoneDetail:282-403` (stage at 373); `--seed 1` probe fields `zoneCount`, `obsField0Zones`, `stage4_zoneDetail`, `obsZoneAlerts`, `zoneNamedTools`.
