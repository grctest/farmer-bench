# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Outcome:** fully functional (source-verified). Sorghum uses its own 13–13.5% safe band
and 18% severe gate; drying, aeration, wet-holding clocks, bin spoilage and mycotoxin
flow into the persisted lot and settle through `settledLotPriceCents`.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Sorghum safe storage 13–13.5%, 18% severe | source-verified | `catalog/data/grain-handling.json` sorghum profile | pass |
| `safeStorageMoisture` | source-verified | `engine/drying.ts#safeStorageMoisture` | pass |
| `estimateDrying` / `planDryerBatch` / fuel | source-verified | `drying.ts#estimateDrying`, `#planDryerBatch`, `#dryerBatchFuelGallons` | pass |
| Drying is dry-matter conserving | source-verified | `drying.ts` `output = qty × (100 − moisture)/(100 − target)` | pass |
| `aerationEquilibriumMoisturePct` | source-verified | `drying.ts#aerationEquilibriumMoisturePct`; `aerateGrainLot` | pass |
| `advanceStoredCropQuality` runs at Night | source-verified | `crop-quality.ts#advanceStoredCropQuality`; `agronomy.ts` line ~2401 | pass |
| `grainGradeAfterStorageDays` | source-verified | `crop-quality.ts#grainGradeAfterStorageDays` | pass |
| `advanceWetHoldingClocks` | source-verified | `storage-logistics.ts#advanceWetHoldingClocks` | pass |
| `binMixingDecision` / `binMixingSpoilageShare` | source-verified | `storage-logistics.ts#binMixingDecision`, `#binMixingSpoilageShare` | pass |
| `siloHeatingRisk` | source-verified | `storage-logistics.ts#siloHeatingRisk` | pass |
| `grainNightShrinkLoss` / `binSpoilageLossBu` | source-verified | `drying.ts#grainNightShrinkLoss`; `storage-logistics.ts#binSpoilageLossBu` | pass |
| `mycotoxinRiskIndex` pushes sample grade | source-verified | `drying.ts#mycotoxinRiskIndex`, `#effectiveGradeForLot` | pass |
| Bin prep multipliers 0.6 / 0.45 / 1.0 | source-verified | `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED`, `#BIN_PREP_MULTIPLIER_BAITED` | pass |
| Spoilage reaches sale price | source-verified | `market-sale-paths.ts#settledLotPriceCents` via `effectiveGradeForLot` | pass |
| Heat damage only above stated temp | source-verified | `drying.ts#maxDryingAirTempCForCrop`, `#cropHeatDamageShare` | pass |
| Bin-entry safety gate | source-verified | `drying.ts#binEntryAllowed`; `infrastructure-assets.ts#authorizeStorageEntry` | pass |

## End-to-end trace

- **Tools**: `manage_storage` (`dry_batch`, `aerate`, `prep_bin`, `bait`), `get_storage_status`.
- **Handler**: `tools/registry/storage.ts#storageToolEntries`; `crop-haul.ts#applyHaulWorkOrder`.
- **Engine mutation**: lot moisture/grade/storageQuality updated; spoilage loss debits
  quantity and value.
- **Scheduler/Night**: `agronomy.ts` `advanceStoredCropQuality`; `market-system.ts`
  co-stored risk stamp; `storage-logistics.ts` wet-holding and pests.
- **Persisted state**: `InventoryLotState.moisturePct`, `grade`, `storageQuality`,
  `storageLossShare`, `mycotoxinRiskIndex`.
- **Observation**: `get_storage_status`; aeration alert naming `manage_storage`.
- **Ledger/NAV**: drying fuel, service, spoilage write-downs.
- **Invariants**: `assertDryingBatchState`; `assertStateInvariants`.

## Findings

- No sorghum-specific storage defect. The 13–13.5% band and 18% gate are sorghum's own
  profile values, not corn's.
