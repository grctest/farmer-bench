# Gate 3 — Progressive and bounded

Verdict: **Pass**.

| Process | Bound / clamp | Symbol | Evidence |
|---|---|---|---|
| Wet-bin spoilage | rate 0.001/h, geometric decay, prep multiplier ≤ 3 | `wetBinSpoilageBu` (`engine/drying.ts:214`) | source-verified |
| Bin prep multipliers | 1.0 / 0.6 / 0.45, fresh ≤ 180 d | `BIN_PREP_*` (`engine/storage-logistics.ts:333`), `binPrepSpoilageMultiplier` (`:666`) | source-verified |
| Failed bin spoilage | +0.25 per failed asset, capped 2× | `FAILED_BIN_SPOILAGE_STEP` (`engine/infrastructure-assets.ts:1157`), `failedStorageSpoilageFactor` (`:1172`) | source-verified |
| Mixing spoilage | share ≤ 0.25 | `binMixingSpoilageShare` (`engine/storage-logistics.ts:1207`) | source-verified |
| Silo heating loss | 0.002/day | `SILO_HEATING_LOSS_RATE_PER_DAY` (`engine/storage-logistics.ts:1120`) | source-verified |
| Mycotoxin index | 0–100 | `mycotoxinRiskIndex` (`engine/drying.ts:918`) | source-verified |
| Dryer throughput | capacity × hours, hard cap 5,000 bu/call | `planDryerBatch` (`engine/drying.ts:713`) | source-verified |
| Heat damage | share clamped [0,1] | `heatDamageShare` (`engine/drying.ts:1509`) | source-verified |
| Explosion | condition loss capped, lot share capped | `applyStorageExplosion` (`engine/infrastructure-assets.ts:2221`) | source-verified |
| Pest population | 0–100 | `MAX_STORAGE_PEST_POPULATION` (`engine/storage-logistics.ts:348`) | source-verified |

All quantities are integer bushels/cents at settlement boundaries (`Math.round` in the Night pass and ledger posts).
