# 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Scope:** inherited corn grain-handling storage (13–15% safe, 56 lb/bu, 22% severe, 1.3–1.4¢ shrink, 4–8¢ drying), bin prep/bait, mixing, heating, wet clock, mycotoxin and Night spoil-to-price.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified` + `committed-artifact`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Effective | `corn_early` resolves to corn profile for storage | pass — `grainHandlingCropIdFor` (`drying.ts:429`), used by `safeStorageMoisture` | source-verified |
| Effective | Safe 13–15%, severe 22%, 56 lb/bu, 1.3–1.4¢ shrink, 4–8¢ drying | pass (`grain-handling.json` corn row) | committed-artifact |
| Effective | `safeStorageMoisture` | pass (`drying.ts:414`) | source-verified |
| Effective | `estimateDrying`, `planDryerBatch`, `dryerBatchFuelGallons` | pass (`drying.ts:519,1182,1102`); dry-matter conserving | source-verified |
| Effective | `aerationEquilibriumMoisturePct` | pass (`drying.ts:1278`) | source-verified |
| Effective | `advanceStoredCropQuality` / `grainGradeAfterStorageDays` | pass (`crop-quality.ts:1319,3022`) | source-verified |
| Effective | `advanceWetHoldingClocks` runs at Night | pass — called from `market-system.ts:548` | source-verified |
| Effective | `grainNightShrinkLoss` / `binSpoilageLossBu` | pass — `market-system.ts:686`, `drying.ts:803`; `binSpoilageLossBu` (`storage-logistics.ts:1408`) | source-verified |
| Effective | `siloHeatingRisk` above ~20% moisture / 20 °C | pass (`storage-logistics.ts:1202`) | source-verified |
| Effective | `binMixingSpoilageShare` / `binMixingDecision` | pass (`storage-logistics.ts:1380,1331`) | source-verified |
| Effective | `mycotoxinRiskIndex` → sample grade | pass (`drying.ts:1422`; `effectiveGradeForLot` threshold 50) | source-verified |
| Effective | Bin-entry safety gate | pass — `binEntryAllowed` and `authorizeStorageEntry` | source-verified |
| Observable | Storage status, heating and aeration alerts | pass — `get_storage_status`, aeration alert naming `manage_storage` | source-verified |

## End-to-end trace

1. **Bin entry:** `manage_storage` stores the lot; `binEntryAllowed` enforces safety; the wet clock continues from harvest and `storedDay`/`handlingClass` are stamped.
2. **Preparation:** bin prep/bait multipliers (1.0 unprepped, 0.6 prepped, 0.45 baited) scale spoilage via `BIN_PREP_MULTIPLIER_*`.
3. **Night pass:** `createMarketSystem` calls `advanceWetHoldingClocks`, `grainNightShrinkLoss`/`binSpoilageLossBu`, `siloHeatingRisk` contagion and `advanceStoredCropQuality`; `expireAerationEquilibria` and co-stored risk indexes are refreshed.
4. **Spoilage → price:** the lot's persisted moisture, grade, DON/mycotoxin index and storage loss feed `effectiveGradeForLot` and `settledLotPriceCents`, so a badly stored lot earns less or grades out at the elevator.
5. **Drying:** `estimateDrying`/`planDryerBatch` conserve dry matter, charge the 4–8¢/bu/pt fee and 1.3–1.4¢/bu/pt shrink from the inherited profile, and reset the wet clock.

## Stage verdict

**Functional (source-verified).** Every storage channel runs at Night and reaches the sale price through the shared lot-quality record; `corn_early` correctly inherits the corn profile. No runtime probe was performed.
