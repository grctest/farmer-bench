# Orientation

## Question

Under `realism_v1`, does the agent see the field's zones and their crop state before it acts?

## Contract

`lat.md/spatial-realism.md#Field zones` says every field can split into up to six zones with their own soil, crop and yield potential; the live `realism_v1` run materializes two zones per opening field (`src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`). `lat.md/crops.md#Crop development` says thermal development is GDD-driven and stage-gated, and the zone helpers (`src/farmbench/engine/crop-zones.ts#plantZone`, `#advanceAllZones`, `#harvestZone`) run the per-zone lifecycle.

The read surfaces are `get_field_status` (zone rows) and `get_zone_detail`, both in `src/farmbench/tools/registry/observability.ts`.

## What works

Runtime probe `probes/probe-01-orientation.seed1.ts` (seed 1, `realism_v1`):

- `get_field_status` accepts `field_ids` and returns two zones for `F-001` (20 acres each) keyed by `zoneId`, with `cropId`, `stage` and `yieldPotentialPct` (113 for `Z-01`, 87 for `Z-02`).
- `get_zone_detail` returns `zoneId`, `acres`, `cropId`, `stage`, `yieldPotentialPct`, `pestLevel`, `diseaseLevel`, `progress`, prescriptions and the zone grid page.
- `get_observation` includes the field's zone data (`mentionsZones: true`).
- A zone with no crop reads `cropId: null`, `stage: null`; this is distinguishable from a planted zone.

## What is broken or missing

1. **Per-zone progress and stand state are not exposed (findings F-04).** `get_field_status` zone rows contain only `acres`, `cropId`, `stage`, `yieldPotentialPct`, `zoneId`; `get_zone_detail` exposes no `gddAccrued`, `gddTarget`, `standStatus`, `cumulativeQuality`, `plantingDay` or `qualityHistory`. An agent cannot tell how close a zone is to harvest or why it is failing without trying a harvest and reading the rejection detail (`zone Z-01 stage X gdd N/M`). Source: `src/farmbench/tools/registry/observability.ts` field-status zone mapping and `get_zone_detail` return object; `src/farmbench/engine/crop-zones.ts#isZoneHarvestReady`.
2. **`include_zones` is advertised but rejected by the schema (findings F-05).** The tool description (`observability.ts` around line 509) says `include_zones adds zone rows`, and the handler reads `input['include_zones'] !== false`, but the published schema has `additionalProperties: false` without an `include_zones` property. Probe 01 shows `get_field_status` with `include_zones: true` returns `VALIDATION_ERROR` (`must NOT have additional properties`). Zones are included by default, so the data is still reachable.

## Recommended fix

- Add `gddAccrued`, `gddTarget`, `standStatus`, `cumulativeQuality`, `plantingDay`/`plantingYear` to the zone rows returned by `get_field_status` and `get_zone_detail`.
- Add `include_zones: { type: "boolean" }` to the `get_field_status` input schema (or correct the description and remove the `input['include_zones']` branch).

## Evidence

- Evidence class: `runtime-probed` (seed 1) + `source-verified`.
- Probe: `probes/probe-01-orientation.seed1.ts` → `probes/probe-01-orientation.seed1.out`.
- Source: `src/farmbench/tools/registry/observability.ts#get_field_status` (zone row construction), `#get_zone_detail`; `lat.md/spatial-realism.md#Field zones`; `lat.md/crops.md#Crop development`.

