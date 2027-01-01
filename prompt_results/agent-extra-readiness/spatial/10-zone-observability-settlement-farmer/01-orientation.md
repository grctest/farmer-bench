# Orientation

## Question

Under `realism_v1`, does the agent see the field's zones and their crop state before it acts?

## Contract

`lat.md/spatial-realism.md#Field zones` says every field can split into up to six zones with their own soil, crop and yield potential; the live `realism_v1` run materializes two zones per opening field (`src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`). `lat.md/crops.md#Crop development` says thermal development is GDD-driven and stage-gated, and the zone helpers (`src/farmbench/engine/crop-zones.ts#plantZone`, `#advanceAllZones`, `#harvestZone`) run the per-zone lifecycle.

The read surfaces are `get_field_status` (zone rows) and `get_zone_detail`, both in `src/farmbench/tools/registry/observability.ts`.

## What works

Runtime probe `probes/probe-01-orientation.seed1.ts` (seed 1, `realism_v1`):

- `get_field_status` accepts `field_ids` and returns two zones for `F-001` (20 acres each) keyed by `zoneId`, with `cropId`, `stage`, `yieldPotentialPct` (113 for `Z-01`, 87 for `Z-02`), plus `standStatus`, `plantingDay`, `plantingYear`, `gddAccrued`, `gddTarget` and `cumulativeQuality`.
- `get_zone_detail` returns `zoneId`, `acres`, `cropId`, `stage`, `yieldPotentialPct`, `pestLevel`, `diseaseLevel`, `progress`, prescriptions, the zone grid page and the same per-zone stand/GDD fields (`standStatus`, `plantingDay`, `plantingYear`, `gddAccrued`, `gddTarget`, `cumulativeQuality`).
- `get_observation` includes the field's zone data (`mentionsZones: true`).
- A zone with no crop reads `cropId: null`, `stage: null`, `standStatus: null`; this is distinguishable from a planted zone.
- `get_field_status` accepts `include_zones: true` (`probes/probe-01-orientation.seed1.out`: `codeWithIncludeZonesFlag: "OK"`, `includeZonesFlagOk: true`, 2 zone rows).

## What was broken and is now fixed

1. **Per-zone progress and stand state are exposed (F-04, fixed).** `get_field_status` zone rows and `get_zone_detail` now publish `standStatus`, `plantingDay`, `plantingYear`, `gddAccrued`, `gddTarget` and `cumulativeQuality` from the live `zone.cropStand`/`zone.standStatus` (`src/farmbench/tools/registry/observability.ts`). `probes/verify-impl-mixed-notice-observability.seed1.out` shows `standStatus: active`, `plantingDay: 120`, `plantingYear: 0`, `gddAccrued: 3`, `gddTarget: 1425`, `cumulativeQuality: 1`.
2. **`include_zones` is accepted by the schema (F-05, fixed).** `include_zones` is published in the fallback input schema (`src/farmbench/tools/input-schema-fallbacks.ts`/`.json`) and the handler reads `input['include_zones'] ?? input['includeZones']`; probe 01 returns `OK` with zone rows.

## Evidence

- Evidence class: `runtime-probed` (seed 1) + `source-verified`.
- Probe: `probes/probe-01-orientation.seed1.ts` → `probes/probe-01-orientation.seed1.out`.
- Source: `src/farmbench/tools/registry/observability.ts#get_field_status` (zone row construction), `#get_zone_detail`; `lat.md/spatial-realism.md#Field zones`; `lat.md/crops.md#Crop development`.

