# Orientation

## Scope

Under `--seed 1`, does the agent see coverage masks, zone acreage and setback geometry before it
requests a half-field pass?

## What works

- **Zone acreage is visible before the pass.** `get_fields` returns `zones: [{id: 'Z-01', acres: 20},
  {id: 'Z-02', acres: 20}]` and `gridRef`; `get_zone_detail` returns `zoneId`/`acres`/`cellsTotal`/
  `grid` (probe 1). `get_field_status` (default `include_zones`) publishes per-zone rows with acres and
  yield potential.
- **Setback geometry is visible.** `get_field_status` includes `driftGeometry`
  (`bufferM: 30`, `setbackM: 67`, `nearestTargetDistanceM: 0.4`, `windMs`, `depositionFactor`) and
  `headlandAcres`; `get_drift_risk` publishes `waterSetback: {distanceM: 400, requiredM: 30,
  violation: false}` (probe 1; `get_field_status` projection in
  `src/farmbench/tools/registry/observability.ts`).
- **Zone progress is visible during the pass** through `zoneWorkOrderSlice` (`zoneId`,
  `zoneProgress`, `doneAcres`) in `observe-views.ts` / `realism/zone-observation.ts`.

## What is broken or missing

- **No coverage mask is published.** `WorkOrderObservation` (`observe.ts`) includes only
  `coverageNote` (a bounded `mapState` word) and `zoneProgress`; `order.coverage.doneRuns` is never
  exposed. Probe 1/2 confirm no `doneRuns` or `workedFraction` string appears in the tool responses.
- **No worked-fraction or raster visibility.** `get_grid_status` returns only moisture / LOD / checksum
  telemetry (`tools/registry/grid.ts#liveGridSummary`); `nitrogenKgHa`, `sprayDeposit` and the burn
  receipt are not in the payload (probe 1 `gridStatus.hasNutrientRaster = false`). The agent cannot
  eyeball local deposit or burn before/after the pass.
- **`get_field_status` refuses its documented arguments.** The description promises
  `include_zones` and `field_ids[]`, but the registered schema (`tools/registry/observability.ts`,
  `getFieldStatus`) has `additionalProperties: false` and omits `include_zones` (and camelCase
  `fieldId`). Passing `include_zones: true` → `VALIDATION_ERROR` (probe 1
  `includeZonesFlagAccepted: "VALIDATION_ERROR"`); the same happens for `fieldId` casing, which is
  accepted by many other tools. This is a real orientation trap.

## Evidence

- `runtime-probed`: `probes/probe-01-orientation.seed1.ts` / `.out`
- `source-verified`: `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/engine/observe-views.ts#workOrderCoverageSlice`,
  `src/farmbench/engine/realism/zone-observation.ts#zoneWorkOrderSlice`,
  `src/farmbench/tools/registry/observability.ts` (`getFieldStatus`),
  `src/farmbench/tools/registry/grid.ts#liveGridSummary`
- `doc-verified`: `lat.md/spatial-internals.md#Coverage masks`,
  `lat.md/scheduler.md#Coverage and zones`, `lat.md/tool-catalog.md`

## Outcome

**Partially ready.** Zone acreage and setback geometry are visible, but coverage masks are not
exposed and the documented `include_zones` flag is rejected by the schema.

**Post-implementation (2026-12-31): fixed.** `get_field_status` accepts `include_zones`, `fieldId`,
`fieldIds` and `includeZones` (`include_zones: false` omits zones), and coverage settlement is
observable through `get_work_orders` (`workedFraction`, `coverageRuns`) and zone rows
(`qDay`, `burn`, `sprayDamage`, `applicationLog`) — probe 1.

