# Stage 1 — Orientation

**Question:** can the drainer see waterlogging, drainage state, outlets, blowouts, and
inspection dues before a field is lost to water?

## Intended behavior (lat.md)

`buildObservation` is supposed to project field truth to the agent without leaking hidden
state [[lat.md/tools.md#Observations]], including alerts, deadlines, notices, and a bounded
opportunity list with `tool`/`label`/`requires` so a text-only agent can act
([[lat.md/tools.md#Observations]], [[lat.md/agent-readiness.md#Post-v2 remediation pass]]).
`get_field_status` is the paginated field read [[lat.md/tool-domains.md#Registry groups]].
Drainage, blowouts, outlets, and infrastructure dues are documented as live seams
([[lat.md/land-water.md#Drainage]], [[lat.md/land-water.md#Farm utilities]],
[[lat.md/land-water.md#Water operations]]).

## What works now

- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`, lines 91–205)
  returns `trafficable`, `soilWaterMm`, `soilTempC`, `gddAccrued`, crop stage, `cropQuality`,
  `blightPressure`, `fieldHistory`, `plowRequiredNext`, zones, prescriptions, and a sensor note.
  Seed-1 probe: `{"fieldId":"F-001","acres":40,"trafficable":true,"soilWaterMm":140,...}`.
- `manage_water_ops action=status` (`src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`,
  lines 101–127) lists fields with `outletControl !== undefined` as `{fieldId, mode, setDay}`.
  Probe after setting an outlet: `outlets:[{"fieldId":"F-001","mode":"controlled","setDay":1}]`.
- `get_infrastructure_status` (`src/farmbench/tools/registry/infrastructure.ts`, lines 151–162)
  returns the asset inventory with condition, due day, failed flag, and repair cost.
- High-severity notices do surface on the right event: forced blowout at day 92 produced
  `NOTICE-TILE-BLOWOUT-F-001-0-92` (`TILE_BLOWOUT`), and failed infrastructure emits
  `INFRASTRUCTURE_FAILED` notices from `advanceInfrastructureNight`
  (`src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`, lines 417–497).
- `buildObservation` does surface the auto-created repair order as a `work_order` alert naming
  `activate_work_order` (probe: `"construct order WO-001 is proposed, not scheduled — call
  activate_work_order with machine_id and operator to run it"`), so there is an enabling hint.

## What is broken / missing now

- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`, lines 643–683) emits
  `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued`, crop/tillage/compaction/nitrate/
  residue/amendment/intercrop — **no** `drainage`, `tileInstalled`, `tileCondition`, `tileBlowout`,
  `outletControl`, `waterwayCondition`, waterlogging factor, or inspection-due fields. Probe of
  `obs.fields[0]` after a blowout still showed only soil/crop keys; the blowout appeared solely in
  notices and the work-order alert.
- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`, rows built
  at lines 158–192) has the same blind spot: no drainage block at all.
- There is no `drainageAlerts` or `infrastructureAlerts` helper feeding `buildObservation`; only
  raw notices. The agent cannot cheaply answer "which of my fields are tiled / blown out / due
  for inspection" from the field view — it must cross-reference notices plus two other tools.
- Waterlogging itself is only implicit: the agent sees `soilWaterMm` and `trafficable`, but not
  saturation or the waterlogging stress factor that reaches yield.

## Exact fixes

1. In `src/farmbench/tools/registry/observability.ts#getFieldStatus` and
   `src/farmbench/engine/observe.ts#buildObservation`, add an optional `drainage` block per field:
   `tileInstalled`, `tileCondition`, `tileBlowout`, `outletControl`, `outletSetDay`,
   `outletBlocked`, `waterwayCondition`, `lastTileInspectionDay`, and a `waterloggingFactor`
   computed from `drainedWaterloggingFactor(saturation, field.drainage)`.
2. Add a `drainageAlerts` helper (analogous to `waterOpsAlerts`,
   `src/farmbench/engine/water-operations.ts#waterOpsAlerts`) and wire it into
   `buildObservation` so blown tile and overdue inspection carry an `enablingTool`
   (`repair_tile` activation / `inspect_infrastructure_asset`) and severity.
3. Publish `saturation = soil.waterMm / soil.fieldCapacityMm` (or the existing
   `soilTrafficabilityReason`, `src/farmbench/engine/soil.ts#soilTrafficabilityReason`) in the
   field view so the yield-relevant waterlogging state is visible before a field is lost.

See [D-03](findings-and-fixes.md).
