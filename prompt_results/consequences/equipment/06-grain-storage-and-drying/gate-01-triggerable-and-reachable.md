# Gate 1 — Triggerable and reachable

**Gate verdict: PASS for wet/hot storage, mixing, pest, failed structure, explosion and drying; FAIL for dust-sweep cleanup and dryer service/derate.**

## Per-asset verdict

| Asset | Triggerable? | Path |
|---|---|---|
| `grain_bin_hopper` | Yes (opening structure) | `store_grain` assigns a lot; Night shrink/heating/grade aging in [[src/farmbench/engine/market-system.ts#createMarketSystem]]; `manage_storage` prep/bait/aerate/dry/enter_bin. |
| `grain_bin` asset | Yes | `inspect_infrastructure_asset`, `repair_infrastructure_asset` ([[src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries]]); due day 160; failed → `failedStorageSpoilageFactor`. |
| `silo` asset | Yes | Same on due day 210; independent clock. |
| Drying procedure | Yes | `manage_storage {action:'dry_batch'}` ([[src/farmbench/tools/registry/storage.ts#storageToolEntries]]); capacity from [[src/farmbench/engine/drying.ts#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR]]. |

## Reachable (source-verified)

- Wet fill and wet-holding clock: `advanceWetHoldingClocks` in market-system.
- Prep-gated shrink, heating, mixing, grade aging, co-storage: market-system Night pass reads
  [[src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier]],
  [[src/farmbench/engine/drying.ts#grainNightShrinkLoss]],
  [[src/farmbench/engine/storage-logistics.ts#binMixingSpreadPct]],
  [[src/farmbench/engine/drying.ts#applyCoStoredRiskIndexesNight]].
- Pest growth/bait: [[src/farmbench/engine/storage-logistics.ts#advanceStoragePestsNight]],
  [[src/farmbench/engine/storage-logistics.ts#baitStoragePests]].
- Failed bin spoilage and repair: `failedStorageSpoilageFactor`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`.
- Explosion/combustion Night: [[src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion]],
  [[src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight]].
- Bin entry: `manage_storage {action:'enter_bin'}` → [[src/farmbench/engine/bin-entry.ts#performBinEntry]] → [[src/farmbench/engine/drying.ts#binEntryAllowed]].
- Drying: `planDryerBatch`, `dryGrainLot`, `aerateGrainLot`, `refuel_dryer`.

## Not reachable

- **Dust cleanup:** [[src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure]]
  has no caller or tool; the explosion notice names it.
- **Dryer service/derate:** [[src/farmbench/engine/infrastructure-assets.ts#serviceDryer]]
  and [[src/farmbench/engine/infrastructure-assets.ts#dryerServiceAdjustedBatch]]
  have no callers; no tool acquires a dryer asset.
- **Entry authorization wrapper:** [[src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry]]
  has no caller, but entry safety is live through `binEntryAllowed` in
  `performBinEntry`.

## Evidence

Source-verified; catalog committed-artifact.
