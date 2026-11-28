# Stage 1 — Identity, catalog and discovery

Verifies `river_surface_right` loads and is discoverable with its larger limit.

| Claim | Evidence | Class |
|---|---|---|
| Catalog row | `catalog/data/water/water.json:16-25` (surface, 420 LPM, 80 ML, 0.9 kWh/ML, 11¢, 75%) | source-verified |
| Loader + duplicate guard | `catalog/water.ts#loadWaterCatalog:10`, `#parseWaterCatalog:23-31` | source-verified |
| Lookup + reliable flow | `#waterSourceById:41`, `#waterSourceReliableFlowLpm:49` → 315 LPM at 75% | source-verified |
| Discovery | `tools/registry/water.ts#get_water_status:144-163` exposes `availabilityFactor`, `capacityLpm`, `costCentsPerMl`, `recommendedSourceId` | source-verified |
| Shape mapping | `sourceToEngine` maps all snake_case fields onto `WaterSourceLike` (`water.ts:83-95`) | source-verified |

**Trace:** `water.json` → `loadWaterCatalog` → `get_water_status` → `buy_water_right`. No field lost.
**Verdict:** PASS.
