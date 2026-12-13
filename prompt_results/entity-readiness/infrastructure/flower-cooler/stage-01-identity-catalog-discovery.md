# Stage 1 — Identity, catalog and discovery

**Result: Functional.** The current source does carry a distinct `flower_cooler` kind, structure id space and bunch capacity (the prompt's "no such kind" premise is stale).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Asset kind | `'flower_cooler'` is a member of `INFRASTRUCTURE_ASSET_KINDS` | `src/farmbench/engine/infrastructure-assets.ts:161-175` (`:174`) | source-verified |
| Distinct id space | structure id `flower_cooler`, linked asset id `flower_cooler_asset`; not `grain_bin`, `silo` or a root cellar id | `src/farmbench/engine/infrastructure-assets.ts:372-382`, `:586-587` | source-verified |
| Bunch capacity field | `StructureState.bunchCapacity?`, `holdingTempC?`, `holdingRhPct?` | `src/farmbench/engine/state/storage-state.ts:26-37` | source-verified |
| Unit | bunch-denominated (`FLOWER_SALE_UNIT`), never bu/cwt | `infrastructure-assets.ts:390-415`; `flower-contract.ts#FLOWER_SALE_UNIT` | source-verified |
| Due day | `infrastructureDueDay('flower_cooler') = 150` via `FLOWER_COOLER_DUE_DAY` | `src/farmbench/engine/infrastructure-service.ts:35`, `:73-74` | source-verified |
| Capital basis | `FLOWER_COOLER_CAPITAL_CENTS = 400_000` (registration NAV basis and build cost) | `src/farmbench/engine/infrastructure-assets.ts:370-382`; `infrastructure-service.ts:92` | source-verified |
| Build tool | `build_structure` with `structureKind: 'flower_cooler'` (closed schema `additionalProperties: false`) | `src/farmbench/tools/registry/structures.ts:354-420` | source-verified |
| Storage tool | `manage_storage` action `hold_flowers` plus `get_storage_status` | `src/farmbench/tools/registry/storage.ts:1751-1875`, `:2384` | source-verified |
| Failure/repair | the asset is handled by the shared inspect/night/repair tools and `failedStorageSpoilageFactor` includes `flower_cooler` | `src/farmbench/engine/infrastructure-assets.ts:1205-1233`; `tools/registry/infrastructure.ts:231-386` | source-verified |
| Not mistaken for grain bin | grain night shrink skips non-bu/non-oilseed lots (bunches) | `src/farmbench/engine/market-system.ts:611-630` | source-verified |
| Not mistaken for greenhouse | protected-structure seams are separate (`protectedStructures`), no flower-cooler link | `src/farmbench/engine/protected-cultivation.ts:173-202` | source-verified |
| Opening template | `flowerCoolerStructureTemplate` publishes the shape without changing the opening farm | `src/farmbench/engine/scenario.ts:170-186` | source-verified |

## Trace

`build_structure { structureKind: 'flower_cooler' }` → `buildFlowerCoolerStructure` → appends a `StructureState` (capacity 2,400 bunches, 3.5 °C / 92.5% RH, resale 500,000c) and a linked `flower_cooler` asset (`flower_cooler_asset`) at 100 condition → subsequent `hold_flowers` and harvest/sale gates find it through `flowerCoolerStructures`. `get_infrastructure_status` lists the asset and `flowerCoolerAlerts` discloses serviceability and capacity in the observation.
