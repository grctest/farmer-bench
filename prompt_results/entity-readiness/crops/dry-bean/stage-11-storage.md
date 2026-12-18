# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Result: partially functional** (one High observation defect; the storage/rot loop itself is functional). Evidence class: source-verified (static).

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | Drying, bin prep/bait, aeration, storage and risk-read tools visible. |
| Reachable | pass | Bin/dryer capacity and lot inventory gates satisfiable. |
| Executed | pass | Night systems call `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `siloHeatingRisk`, `advanceStoredCropQuality`. |
| Effective | pass | Bushels shrink, grade regrades, price falls through `settledLotPriceCents`. |
| **Observable/recoverable** | **fail (partial)** | `get_crop_guide.cropGuide.maxDryingAirTempC` = 60 °C for dry beans while the engine enforces 35 °C (DB-05). The authoritative 35 °C appears only in `grainStorageRiskReadout:1841` and prose handling notes. |
| Settled/durable | pass | Lot quality/moisture/heat-damage stamps persist; NAV includes remaining inventory. |
| Repeatable/economical | pass (source) | Drying is dry-matter conserving; heat damage only above the enforced ceiling. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `dry_lot`/dryer batch, bin prep/bait, aerate, `store_grain`, `get_storage_status`, risk views | `tools/registry/storage.ts:1257–1693,2209–2306`; `registry/infrastructure.ts:122` | source-verified |
| Registration/availability | domain `storage`/`infrastructure`; bin capacity, lot inventory gates | `tools/registry.ts:1054–1088`; `storage.ts:194–211,1282` | source-verified |
| Handler | `estimateDrying`, `planDryerBatch`, `safeStorageMoisture`, `aerationEquilibriumMoisturePct`, `mycotoxinRiskIndex`, `maxDryingAirTempCForCrop` | `drying.ts:460,1095,409,1191,1330,1908`; `storage.ts:1268,1467,2306` | source-verified |
| Engine mutation | wet clocks shrink bushels; bin spoilage/mixing/heating stamps applied; stored grade regraded | `storage-logistics.ts#advanceWetHoldingClocks:796`, `#binMixingSpoilageShare:1217`, `#binSpoilageLossBu:1245`, `#siloHeatingRisk:1039`; `crop-quality.ts#advanceStoredCropQuality:1264`, `#grainGradeAfterStorageDays:2838` | source-verified |
| Scheduler/Night caller | Night market system advances shrink/heat/regrade | `market-system.ts:248,528,657,665` | source-verified |
| Persisted state/invariants | lot moisture/quality/heat stamps persist; invariants reject corrupted totals | `engine/state/storage-state.ts:153,276`; `invariants.ts:127` | source-verified |
| Observation/alert | risk readout: `mycotoxinRiskIndex`, `siloHeatingRisk`, `storageSensitive`, `maxDryingAirTempC: 35` for dry-bean lots; `get_crop_guide` guide field is 60 | `drying.ts#grainStorageRiskReadout:1827–1843`; `observability.ts:1836–1841` | source-verified |
| Ledger/NAV settlement | storage shrink/spoilage reduce lot `valueCents`; NAV includes inventory | `market-sale-paths.ts:476,665–680`; `scoring.ts:771–773` | source-verified |
| Exact symbols | `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks`, `storageCapacityAvailable`, `grainNightShrinkLoss`, `binSpoilageLossBu`, `siloHeatingRisk`, `binMixingSpoilageShare`, `mycotoxinRiskIndex` | `drying.ts:409,460,1095,1191,726`; `crop-quality.ts:1264,2838`; `storage-logistics.ts:796,762,1245,1039,1217`; `drying.ts:1330` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Bring to 15% with air below 35 °C; prepped 0.6 / baited 0.45 / unprepped 1.0; fresh 180 days | `grain-handling.json:174–179`; `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED/BAITED/UNPREPPED`; `drying.ts:23–37` | source-verified | pass |
| `storage_sensitive` accelerates rot; wet holding clock counts down at harvest | `drying.ts#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER:618`, `:751`; `#advanceWetHoldingClocks` in `storage-logistics.ts:796` | source-verified | pass |
| `grainNightShrinkLoss`, `binSpoilageLossBu`, `siloHeatingRisk`, `binMixingSpoilageShare`, `mycotoxinRiskIndex` run at Night | `drying.ts:726,709`; `storage-logistics.ts:1039,1217,1245`; `market-system.ts:528,657,665`; `drying.ts:1330` | source-verified | pass |
| Spoilage reaches sale price | `crop-quality.ts:1264–1565` regrades; `market-sale-paths.ts#settledLotPriceCents:476` consumes persisted grade/quality | source-verified | pass |
| Drying dry-matter conserving; heat damage only above 35 °C for dry beans | `drying.ts#estimateDrying:460`, `#cropHeatDamageShare:1956`, `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C:1902`, `#maxDryingAirTempCForCrop:1908`, `#clampDryBeanHeatRecovery` (`storage-logistics.ts:26`) | source-verified | pass |
| Published drying-air ceiling matches the enforced ceiling | `observability.ts:1839` publishes `MAX_DRYING_AIR_TEMP_C` (60) for all crops; engine uses `maxDryingAirTempCForCrop` (35 for bean) at `drying.ts:1160,1908,1963` | source-verified | **DB-05 (High)** |

## Findings / resolved
- **DB-05 (High)** — 60 °C guide field vs 35 °C enforced ceiling. Fix: `observability.ts:1839` use `maxDryingAirTempCForCrop(catalogCrop.id)`. See findings-and-fixes.md for exact fix and regression scenarios.
- No other findings. The storage loop itself (shrink, rot, heating, regrade, price) is source-live and durable.
