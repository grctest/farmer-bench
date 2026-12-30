# Plan fanout

## Question

Drive `planPlantFanout` and `planHarvestFanout`; do they enumerate every zone with no skips or duplicates?

## Contract

`lat.md/engine-support.md#Zones and spatial readers` says `planPlantFanout` and `planHarvestFanout` split a mixed field into per-zone outcomes, and `parseZoneScope` accepts `scope: "all"`, `zoneId`, `zones` or `zone_ids`. Harvest fan-out marks `ZONE_NOT_MATURE`, `ZONE_FAILED` and `ZONE_PHI_BLOCKED` per zone.

## What works

`probes/probe-02-fanout-mixed-notice.seed1.ts` (seed 1):

- `planPlantFanout(zones, ['Z-01','Z-02'], input)` returns both zones with `ok: true`.
- Duplicate targets (`['Z-01','Z-01','Z-02']`) are collapsed to two unique outcome lines.
- On a mixed field (Z-01 planted, Z-02 fallow), `planPlantFanout` returns Z-01 `ZONE_OCCUPIED` (detail includes the standing crop) and Z-02 `ok: true`.
- With Z-01 mature and Z-02 fallow, `planHarvestFanout` returns Z-01 `ok: true` and Z-02 `ZONE_NOT_MATURE` ("has no standing crop").
- Every outcome line carries a zone id and a machine-readable code; the implementation deduplicates target ids via `[...new Set(targetIds)]` in `src/farmbench/engine/zone-fanout.ts#planPlantFanout` and `#planHarvestFanout`.

## Live callers

- `planPlantFanout` is called by `createZonedPlantingWorkOrder` in `src/farmbench/tools/registry-work-order-planting.ts` (line 2007), reached from the public `plant_field` tool.
- `planHarvestFanout` is called by `createZonedHarvestWorkOrder` in `src/farmbench/tools/registry-work-order-harvest.ts` (line 585), reached from the public `harvest_field` tool.
- Both are gated to fields that carry `zones`; the `standard` path never reaches them.

## What is broken or missing

- No omission or duplication defect in either fan-out helper.
- Minor ordering nuance (not a failure): `planHarvestFanout` tests maturity before PHI, so a zone that is both immature and PHI-blocked is reported as `ZONE_NOT_MATURE`. It never misstates an eligible zone as blocked.

## Recommended fix

- No functional fix for this stage. If an agent-facing distinction is wanted, check `isZonePhiBlocked` before maturity so a PHI block is reported when both apply.

## Evidence

- Evidence class: `runtime-probed` (seed 1) + `source-verified`.
- Probe: `probes/probe-02-fanout-mixed-notice.seed1.ts` → `.out`.
- Source: `src/farmbench/engine/zone-fanout.ts#planPlantFanout`, `#planHarvestFanout`, `#parseZoneScope`; callers above.

