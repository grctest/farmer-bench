# Stage 4 — Plant

## Question

Does `plantZone` target a single zone, and can it be fanned out over all planned zones planting each exactly once?

## Intended contract (docs)

`lat.md/spatial-realism.md#Field zones` (line 11) names `plantZone` as the zone lifecycle mutation; `lat.md/crops.md#Crop development` (lines 13–17) says crop stands open and advance per tick; `lat.md/engine-support.md#Zone commits and spatial health` (line 57) says zone completion commits work into state.

## What works

- `plantZone` mutates exactly one zone: `zones.map(zone => zone.id !== input.zoneId ? zone : {...validated.zone, cropStand: stand, standStatus:'active', …})` (`crop-zones.ts:446-470`). The other zones are returned by identity (probe2-main `stage4_afterPlant` shows Z-01/Z-02/Z-03 each with its own stand and unchanged neighbours).
- Fan-out by repeated `plantZone` calls plants all three planned zones once: each stands at stage `planted`, gdd 0, `standStatus:'active'` (probe2-main).
- Exactly-once is enforced by the engine: a second `plantZone` on the same zone throws `ZONE_OCCUPIED: zone Z-01 already carries corn` (`validateZonePlant` at `crop-zones.ts:303-313`) — probe2-main `stage4_doublePlantError`.
- The live production caller chain is real: `scheduler/index.ts:447` iterates `newlyCompletedZones`, then `applyZoneDECommit` (`crop-zone-commit.ts:90`, plant case at 116–215) calls `plantZone` at `crop-zone-commit.ts:173`. The end-to-end dispatcher probe drove `plant_field zones:[…]` to `WO-001` complete with all three zones holding corn stands (probe4-e2e-plant).
- `validateZonePlant` sets `cropId` on the validated zone (`crop-zones.ts:370-372`), so `get_field_status` subsequently reports each zone's planted `cropId` (probe2-main `stage4_fieldStatusZones`).

## What is broken or missing for an AI agent

- **The resulting per-zone crop state is not observable where the agent looks.** After planting, `get_observation().fields[0].zones === null` and `get_zone_detail(...).stage === null` (probe2-main `stage4_obsFields0Zones`, `stage4_zoneDetail`). The agent can see the *work order* completed (`ZONE_COMPLETE` alerts) but cannot confirm from a zone read that the stand is `planted`, its gdd is 0, or its yield potential differs per zone.
- The only place the full per-zone plant result appears is the immediate `data.zoneResults` of `plant_field` (`registry-work-order-planting.ts:1151`), which is not persisted (see stage 2/3).

## Fix

1. Apply the stage-1 observation/zone-detail fix: project `zone.cropStand` (`cropId`, `stage`, `gddAccrued`, `gddTarget`, `standStatus`) into `get_zone_detail` and `FieldObservation.zones`.
2. Add a `get_zone_crop_status` read-only tool (currently `UNKNOWN_TOOL`) that returns the per-zone stand view directly, so a text-only agent can verify planting without reconstructing work-order coverage.

## Evidence citations

`src/farmbench/engine/crop-zones.ts#plantZone:394-471`, `#validateZonePlant:286-384`; live caller chain `src/farmbench/engine/scheduler/index.ts:447-478` → `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:90-471` (plantZone at 173); `--seed 1` probe fields `stage4_afterPlant`, `stage4_doublePlantError`, `stage4_fieldStatusZones`, `stage4_obsFields0Zones`, `stage4_zoneDetail`, probe4-e2e-plant `zoneStateAfter`.
