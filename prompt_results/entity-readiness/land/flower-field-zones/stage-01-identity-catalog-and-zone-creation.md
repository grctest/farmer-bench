# Stage 01 — Identity, catalog and zone creation

**Stage verdict:** Functional; dated "missing flower crops" Critical finding resolved (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `CROP_IDS` admits both flower crops; `FLOWER_CROP_IDS` closed set | `catalog/schemas.ts:43-71` | source-verified |
| Crop catalog resolves flower crops | `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`; `catalog/crops.ts#loadCropCatalog` | source-verified (committed-artifact JSON) |
| `assertFieldZones`, 1–6 zones, yield bounds | `field-zones.ts#FIELD_ZONES_MIN/MAX`/`#assertFieldZones` | source-verified |
| `buildFieldZonesFromSamples`/`FromPlan` | `field-zones.ts` | source-verified |
| `LandParcelState`/`FieldState` carry zones once | `engine/state/land-state.ts`, `field-state.ts` | source-verified |
| `ZoneState`/`ZoneWithCrop` hold new crops and cut counter | `crop-zones.ts#ZoneWithCrop`, `flowerCutting` field | source-verified |

**Trace:** `TOOL_REGISTRY` → zone tool → `assertFieldZones` → `createFieldZones`/`commitZonePlan` → `FieldState.zones/zoneSoils/zoneHistories` → observation. `withFieldZoneHistories` seeds the per-zone store at creation (source-verified).

**Findings:** none. Flower identity gap is **now-fixed**; see [findings](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `catalog/data/parcels.json`, `tools/registry/land-auctions.ts#get_land_auctions`. No dispatcher probe, live provider, `bun test` or full suite was run.
