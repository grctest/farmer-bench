# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

**Verdict: Fully functional.** Canola lots are bushel lots with an oilseed handling class, so every storage mechanic applies: wet clock, prep/bait, mixing, accelerated self-heating, mould, grade ageing, bushel drying with dry-matter conservation, aeration and bin-entry safety.

## Claim under test

Store dry, cool, clean and aerated at 8-10% (ideal 8-9%), prep and bait the bin (180 days; 0.6/0.45/1.0), avoid > 2-point mixes, aerate to equilibrium. Rot is fastest wet and warm: wet clock, `grainNightShrinkLoss`, `binSpoilageLossBu`, `siloHeatingRisk` (small oilseed self-heats), `binMixingSpoilageShare`, `mycotoxinRiskIndex` -> sample. `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks` and `binMixingDecision` must run at Night and feed `settledLotPriceCents`; drying must conserve dry matter; a bin-entry safety gate must exist.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Safe 8-10% | Present | Grain handling canola `safe_storage_moisture_pct {8,10}`; `drying.ts#safeStorageMoisture`; `clearWetClockIfDry` | source-verified |
| Bin prep/bait | Live | `BIN_PREP_FRESH_DAYS 180`, `BIN_PREP_MULTIPLIER_PREPPED 0.6`, `_BAITED 0.45`, unprepped 1.0; consumed by the Night market pass | source-verified |
| Wet-holding clock | Live | Seeded at harvest from `short_term_holding_hours.min` (24 h); `advanceWetHoldingClocks`; limit notices | source-verified |
| Night shrink | Live | `grainNightShrinkLossBase` on bu quantity (canola is already bu); `market-system.ts` Night pass | source-verified |
| Oilseed self-heating | Live | `siloHeatingRiskLots` keys on `storageQuality.handlingClass === 'oilseed'`; oilseed gate {15%, 15 C, 12 h}; Night heating loss 0.2%/day | source-verified |
| Bin mixing | Live | `binMixingDecision` + `binMixingSpoilageShare` (cap 0.25) at Night and settlement | source-verified |
| Mycotoxin -> sample | Live | `mycotoxinRiskIndex` -> `effectiveGradeForLot` (threshold 50), all outlets | source-verified |
| Grade ageing | Live | `advanceStoredCropQuality` + `grainGradeAfterStorageDays`; `storage_sensitive` multiplier applies | source-verified |
| Spoilage reaches price | Live | Persisted grade/moisture/risk read by `effectiveGradeForLot`/`settledLotPriceCents` | source-verified |
| Drying conserves dry matter | Formula verified | `estimateDrying` output = qty x (100-m)/(100-target); `dryGrainLot` rewrites moisture/quantity/value proportionally; canola bu lots are accepted | source-verified |
| Dryer capacity bounded | Live | `MAX_DRYER_BUSHELS_PER_CALL`; `planDryerBatch` discloses effective hours and overflow | source-verified |
| Aeration | Live | `aerationEquilibriumMoisturePct`, `aerateGrainLot`, `manage_storage action=aerate` | source-verified |
| Bin-entry safety | Live | `bin-entry.ts#resolveBinEntrySafety` (oxygen probe, harness SKU, standby observer); caller attestations ignored | source-verified |

## Trace

- Store: `store_grain` -> capacity check -> `storageStructureId` + `storageQuality`.
- Night: `market-system.ts#createMarketSystem` (grade ageing, shrink, heating, mixing, co-stored risk), `advanceWetHoldingClocks`, `advanceStoredCropQuality`.
- Dry: `manage_storage action=dry_batch` -> `dryGrainLot`; Night dryer controller -> `planDryerBatch` -> `recordFinishedDryingBatch` (once-keyed fuel/fee).
- Aerate: `manage_storage action=aerate` -> `aerateGrainLot` -> `withAerationMetadata`.
- Sale: `effectiveGradeForLot` + `settledLotPriceCents`.
- Invariants: storage lot bounds, moisture 0-100, non-negative quantities, cash = ledger, `assertDryingBatchState`.

## Notes

- The 200 bu drying cap and dryer capacity are bushel quantities, which is correct for a canola bushel lot; the sunflower pound-lot problem (SUF-02 in that audit) does not apply here.
- Canola's `storage_sensitive` flag drives an accelerated Night shrink multiplier, so a badly stored lot visibly loses grade and value before sale.
