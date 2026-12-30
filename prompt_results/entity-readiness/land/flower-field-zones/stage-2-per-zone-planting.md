# Stage 2 — Per-zone planting and identity

**Verdict for this stage: Fully functional (source-verified).**

## What is verified

| Check | Result | Evidence |
|---|---|---|
| Zone scope parsing (`zoneId` / `zones[]` / `zone_ids[]`) | pass | `src/farmbench/engine/zone-fanout.ts#parseZoneScope` (line 104); unknown zone → `ZONE_NOT_FOUND` with `enablingTool: get_zone_detail` |
| Per-zone plant gate | pass | `src/farmbench/engine/crop-zones.ts#validateZonePlant` (line 343): `ZONE_NOT_FOUND`, `ZONE_OCCUPIED` (zone-level, neighbours unaffected), `PLANT_BACK_BLOCKED`, acres must equal zone acres |
| Plant fan-out (whole-field verb on a zoned field) | pass | `src/farmbench/engine/zone-fanout.ts#planPlantFanout` (line 190) returns per-zone outcome lines; `createZonedPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts`, line 1861) books and attaches `zones` |
| Per-zone commit writes the stand | pass | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (line 1089), plant branch ~line 1120–1330 calls `plantZone`/`replantZone` and writes via `writeZones` |
| Wrong seed lot crop is rejected | pass | `src/farmbench/tools/registry-work-order-planting.ts` (line ~1246): seed lot `productId` must be the crop's seed product, else `VALIDATION_ERROR` `seed lot is not <crop> seed` |
| Flower cutting plan comes from the catalog, not caller args | pass | `crop-zone-commit.ts` line ~1257/1304 passes `catalogCrop.cutting` as `cuttingPlan`; `plantZone` builds `createFlowerCuttingState` (crop-zones.ts line 556) |
| Yield unit derived from the catalog (`bunch`) | pass | `crop-zone-commit.ts` line 1143: `catalogYieldUnit = yield_ceiling.unit.split('/')[0]` → `bunch` |
| Zone stand lands in state | pass | invariant `assertRealismContracts` checks `zone.cropStand.cropId === zone.cropId` and `flowerCutLedgerError` |

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| Per-zone plant | `plant_field` (`src/farmbench/tools/registry/field-work.ts`, zoneId/zones args) | yes (`get_zone_detail` -> ids) | yes (`applyZoneDECommit` plant branch) | zone stand with cropId, GDD target/base, `flowerCutting`, bunch `yieldUnit` | zone cropId/stage in `get_field_status`/`get_zone_detail` | n/a at plant | yes (replant path `replantZone`) |

## Trace

- Tool: `plant_field` (field-work domain) → `createZonedPlantingWorkOrder` when `field.zones` present.
- Validation: `parseZoneScope` → `planPlantFanout`/`validateZonePlant`; seed-lot crop identity enforced in the shared planting handler.
- Commit: `createOperationWorkOrder` → `maybeActivateCropWorkOrder` → scheduler `applyZoneDECommit` → `plantZone`.
- Persisted state: `field.zones[i].cropStand` (with `flowerCutting`), `seedLotId`, `plantingDay/Year`.
- Invariant: `assertRealismContracts` + `flowerCutLedgerError`.
- Evidence class: source-verified.
