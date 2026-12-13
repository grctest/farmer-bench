# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

**Verdict: Partially functional.** The storage risk stack is live and `storage_sensitive` is a real 1.25x branch, but `dry_batch` and the Night dryer controller refuse the pound dry-bean lot, so the crop can never be brought from its 16-22% harvest moisture to the 15% safe band and the 35 C drying-air ceiling is unreachable (DRY-01).

## Claim under test

Store at 15% moisture with drying air below 35 C, prep/bait the bin (180 days; 0.6/0.45/1.0), avoid > 2-point mixes, aerate to equilibrium. `storage_sensitive` must rot faster wet and warm: wet clock, `grainNightShrinkLoss`, `binSpoilageLossBu`, `siloHeatingRisk` above ~20%/20 C/day, `binMixingSpoilageShare`, `mycotoxinRiskIndex` -> sample. `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks` and `storageCapacityAvailable` must run at Night and feed `settledLotPriceCents`; drying must be dry-matter conserving with heat damage only above 35 C.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Safe storage 15% | Present | Grain handling dry_bean `safe_storage_moisture_pct {15,15}`; `safeStorageMoisture`; `clearWetClockIfDry` | source-verified |
| Bin prep/bait | Live | `BIN_PREP_FRESH_DAYS 180`, 0.6/0.45/1.0; `binPrepSpoilageMultiplier` by the Night market pass | source-verified |
| Wet-holding clock | Live | Seeded at harvest from `short_term_holding_hours.min` (48 h); `advanceWetHoldingClocks`; limit notices | source-verified |
| Night shrink and `storage_sensitive` | Live | `grainNightShrinkLoss` x `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` (1.25); `advanceStoredCropQuality`; `grainGradeAfterStorageDays` at 1.25 sensitivity | source-verified |
| Bin mixing | Live | `binMixingDecision` + `binMixingSpoilageShare` at Night and settlement | source-verified |
| Silo heating | Live | Grain gate {20%, 20 C, 24 h}; the lot is `grain` handling class, so the standard gate applies | source-verified |
| Mycotoxin -> sample | Live | `mycotoxinRiskIndex` -> `effectiveGradeForLot` (threshold 50) | source-verified |
| Spoilage reaches price | Live | Persisted grade/moisture/risk read by `settledLotPriceCents` | source-verified |
| Aeration | Live | `aerationEquilibriumMoisturePct`, `aerateGrainLot`, `manage_storage action=aerate` | source-verified |
| Drying conserves dry matter | Formula verified | `estimateDrying` dry-matter formula; `dryGrainLot` proportional rewrite | source-verified |
| `dry_batch` on a dry-bean lot | **Refused** | `storage.ts:1172` `NON_GRAIN_LOT`; `drying.ts#dryGrainLot:800` throws for `unit !== 'bu'`; the Night controller also filters `lot.unit !== 'bu'` (`automation-effects.ts:631`) (DRY-01) | source-verified |
| 35 C air ceiling | **Unreachable** | `DRY_BEAN_MAX_DRYING_AIR_TEMP_C` is read by `planDryerBatch` only with crop options; the reachable lb-lot paths never call it (DRY-01) | source-verified |
| Heat damage only above 35 C | **Unreachable** | `cropHeatDamageShare`/`heatDamageApplied` are inside `dryGrainLot`'s dry-bean branch after the unit guard | source-verified |
| Bin entry safety | Live | `resolveBinEntrySafety`, `binEntryAllowed`, `get_bin_safety_status`; caller attestations ignored | source-verified |

## Finding

**DRY-01 (High) - wet dry-bean lots cannot be dried.** Dry beans harvest at 16-22% while safe storage is 15%; both the tool guard and the engine writer accept only `unit === 'bu'`, and dry-bean lots are minted in `lb`. The wet-holding clock, the 1.25x storage-sensitive rot and mycotoxin accrue with only aeration as mitigation. The documented 35 C ceiling and heat-damage recovery cannot be exercised, so their correctness is unverifiable by design. This is near-critical because it blocks the intended harvest -> dry -> store loop for the crop's normal moisture range.

## Trace

- Store: `store_grain` -> `storage.ts` -> capacity check -> `storageStructureId`/`storageQuality`.
- Night: `market-system.ts` grade ageing/shrink/heating/mixing; `advanceWetHoldingClocks`; `advanceStoredCropQuality`.
- Dry: `manage_storage action=dry_batch` -> `dryGrainLot` (refuses lb); Night dryer controller `planDryerBatch` (filters non-bu).
- Aerate: `manage_storage action=aerate`.
- Sale: `effectiveGradeForLot` + `settledLotPriceCents`.
- Invariants: storage bounds, moisture 0-100, non-negative quantities, `assertDryingBatchState`.
