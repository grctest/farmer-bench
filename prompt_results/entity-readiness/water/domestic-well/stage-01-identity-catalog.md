# Stage 1 — Identity, catalog and discovery

Verifies `domestic_well` loads, is discoverable and maps to `WaterSourceLike`.

| Claim | Evidence | Class |
|---|---|---|
| Catalog row | `catalog/data/water/water.json:5-14` (well, 150 LPM, 25 ML, 1.8 kWh/ML, 12¢, 92%) | source-verified |
| Loader + duplicate guard | `catalog/water.ts#loadWaterCatalog:10`, `#parseWaterCatalog:17-33` | source-verified |
| Lookup + reliable flow | `#waterSourceById:41`, `#waterSourceReliableFlowLpm:49` = clamp(0..1)×150 → 138 LPM at 92% | source-verified |
| Discovery | `tools/registry/water.ts#get_water_status:144-163` returns per-source `availabilityFactor`, `capacityLpm`, `costCentsPerMl` | source-verified |
| Shape mapping | `sourceToEngine` supplies `sourceType`/`maxFlowLpm`/`energyKwhPerMl`/`energyCostCentsPerKwh` (`water.ts:83-95`) | source-verified |

**Trace:** `water.json` → `loadWaterCatalog` → `get_water_status` → `buy_water_right`. No field lost in mapping.
**Verdict:** PASS.
