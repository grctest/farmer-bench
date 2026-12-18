# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/crop-operations.md#Hauling and storage` makes one persisted lot quality the sale
authority; the soybean profile publishes 11-13% safe, 13% target, 72-120 h short-term holding.

## Trace (Night order: scheduler -> agronomy -> markets)

| Step | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| 1. Wet clock | Advances ~24 h/day per phase window; limit notices | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; called `src/farmbench/engine/market-system.ts` | source-verified |
| 2. Bin prep | 0.6 prepped / 0.45 baited / 1.0 unprepped; 180-day freshness; small fill forfeits prep | `#binPrepSpoilageMultiplier`, `#BIN_PREP_FRESH_DAYS`, `#BIN_PREP_MULTIPLIER_*` | source-verified |
| 3. Mixing | >2 pt spread: 0 at 2, `min(0.25,(spread-2)*0.04)` | `#binMixingSpoilageShare`, `#BIN_MOISTURE_SPREAD_LIMIT_PCT` | source-verified |
| 4. Shrink | One formula for wet/open-air/bin loss + mixing share, x1.25 for `storage_sensitive` (soybean) | `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`; `src/farmbench/catalog/crops.ts#isStorageSensitiveCrop` | source-verified |
| 5. Heating | >20% moisture, >20 C, >24 h (grain class) -> one-night bushel loss + notice | `storage-logistics.ts#siloHeatingRisk`, `#siloHeatingLossBu`; `market-system.ts` | source-verified |
| 6. Grade aging | `ageStoredGrainGradesNight` regrades bushel lots without storability; 1.5x days for storage-sensitive | `market-system.ts#ageStoredGrainGradesNight`; `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` | source-verified |
| 7. Storability aging | `advanceStoredCropQuality` at Night for lots carrying storability - skips soybean's ordinary bin lot | `crop-quality.ts#advanceStoredCropQuality`; `src/farmbench/engine/agronomy.ts#createAgronomySystem` | source-verified |
| 8. Co-stored risk | Refreshes mate indexes | `drying.ts#applyCoStoredRiskIndexesNight`, `#coStoredContagionUplift` | source-verified |
| 9. Pests | Night population growth in warm moist unbaited lots; buyer gate | `storage-logistics.ts#advanceStoragePestsNight`, `#storagePestNightGrowth`, `#baitStoragePests`, `#storagePestBuyerGate` | source-verified |
| 10. Ledger | Storage/heating loss posted loss/inventory | `market-system.ts#postMarketRealizedLoss`; `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| 11. Aeration | Equilibrium target persisted on the lot and read at sale | `storage-logistics.ts#withAerationMetadata`; `drying.ts#aerationEquilibriumMoisturePct`, `#mycotoxinRiskContextForLot` | source-verified |
| 12. Sale price | Same lot quality at every grain outlet | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `drying.ts#effectiveGradeForLot`, `#mycotoxinRiskIndex` | source-verified |
| Dry | Dry-matter conserving `qty*(100-m)/(100-target)`; 5,000 bu/window cap | `drying.ts#estimateDrying` (estDrying), `#planDryerBatch`, `#MAX_DRYER_BUSHELS_PER_CALL` | source-verified |
| Bin entry | Safety gate: O2, harness, standby observer; dust/fire loss above risk 60 | `drying.ts#binEntryAllowed`; `src/farmbench/engine/bin-entry.ts#performBinEntry` | source-verified |

## Evidence matrix

| Gate | Result |
|---|---|
| 11-13% safe band drives storage | Yes - safe max 13 gates wet clocks and drying; ideal 13 drives grades |
| 3 c/pt shrink from the 60 lb/bu profile | Yes at elevator settlement (soybean shrink row is 3%/pt); not applied at direct/specialty |
| Prep/bait/freshness multipliers | Yes - 0.6/0.45/1.0 and 180 days |
| Rot by condition reaches price | Yes - Night shrink + grade aging + mycotoxin index at sale + co-stored risk |
| Soybeans specially affected by wet/warm storage | Yes - `storage_sensitive` x1.25 shrink, x1.5 grade aging, heating and mycotoxin |
| Drying dry-matter conserving | Yes |
| Bin-entry safety gate exists | Yes (`performBinEntry`); `authorizeStorageEntry` is an unused duplicate (SOY-12) |

## Findings

- **SOY-02 / SOY-03 (High / Medium)** - the shrink that storage makes real is not applied at the specialty and direct outlets.
- **SOY-12 (Low)** - `authorizeStorageEntry` has no caller; the live gate is `performBinEntry`.

## Verdict

Supported. The storage chain from condition to price is real and mostly single-writer; the
exceptions are the outlets that skip shrink.
