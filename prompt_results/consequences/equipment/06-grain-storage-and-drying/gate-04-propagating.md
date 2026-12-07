# Gate 4 — Propagating

Verdict: **Pass**.

| Spread path | Mechanism | Symbol | Evidence |
|---|---|---|---|
| Lot → co-stored lots | shared bin moisture spread raises mixing spoilage | `binMixingSpreadPct` (`engine/storage-logistics.ts:1255`) used `engine/market-system.ts:529` | source-verified |
| Lot → co-stored lots | heating contagion risk indexes | `applyCoStoredRiskIndexesNight` (`engine/drying.ts:1192`) called `engine/market-system.ts:629`; `coStoredContagionUplift` (`engine/drying.ts:1109`) | source-verified |
| Structure → lots | failed `grain_bin`/`silo` raises spoilage | `failedStorageSpoilageFactor` (`engine/infrastructure-assets.ts:1172`) | source-verified |
| Structure → lots | pests spread across residents at threshold 40 | `engine/storage-logistics.ts:461` | source-verified |
| Structure → structure | combustion heating adds 6 h wet clock to co-stored lots | `applyStorageCombustionNight` (`engine/infrastructure-assets.ts:2811`) | source-verified |
| Explosion | structure + linked asset + all resident lots + liability | `applyStorageExplosion` (`engine/infrastructure-assets.ts:2234`) | source-verified |
| Lot → buyer | persisted grade/moisture/contamination consumed at sale | `assertLotSaleable` (`engine/elevator.ts:456`), `settlementGradeAfterStorage` (`:1204`) | source-verified |
| Lots → truck/elevator | haul reservation blocks drying quantity change | `haulReservedQuantity` (`engine/market-sale-paths.ts:57`) used `tools/registry/storage.ts:808` | source-verified |

Neighbouring bins/silos, shared lots, elevator and buyers are all reachable coupling paths.
