# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

**Verdict: Partially functional.** The storage risk model is rich and oilseed-aware: wet-holding clock, prep/bait multipliers, bin mixing, oilseed self-heating, mycotoxin, grade ageing and bin-entry safety all run at Night and feed the sale price. One High finding: `dry_batch` refuses non-bushel lots, so a wet sunflower lot can never be dried (SUF-02).

## Claim under test

Sunflower stores best dry, cool, clean and aerated at 8-10% moisture with a prepped/baited bin, no mixes more than two moisture points apart and aeration to equilibrium. It rots fastest wet and warm: wet holding clock, `grainNightShrinkLoss`, `binSpoilageLossBu`, `siloHeatingRisk` (oilseed self-heating), `binMixingSpoilageShare`, `mycotoxinRiskIndex` -> sample grade. `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `advanceWetHoldingClocks` and `binMixingDecision` must run at Night and feed `settledLotPriceCents`, drying must conserve dry matter, and a bin-entry safety gate must exist.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Safe storage 8-10% | Present | Grain-handling sunflower `safe_storage_moisture_pct {8,10}`; `drying.ts#safeStorageMoisture`; `clearWetClockIfDry` uses the profile max | source-verified |
| Bin prep/bait | Live | `storage-logistics.ts#BIN_PREP_FRESH_DAYS 180`, `BIN_PREP_MULTIPLIER_PREPPED 0.6`, `BIN_PREP_MULTIPLIER_BAITED 0.45`, unprepped 1.0; `binPrepSpoilageMultiplier` consumed by the Night market pass | source-verified |
| Wet-holding clock | Live | `crop-completion-harvest.ts:1507` seeds `wetHoldingHours/Limit` from the handling profile (24 h min); `storage-logistics.ts#advanceWetHoldingClocks` advances it; limits raise notices | source-verified |
| Night shrink on lb lots | Live | `drying.ts#grainNightShrinkLoss` normalizes an oilseed lb lot to bushel-equivalent on the catalog test weight, applies the canonical curve and converts the loss back to pounds | source-verified |
| Oilseed self-heating path | Live | `SILO_HEATING_OILSEED_THRESHOLDS` {15% moisture, 15 C, 12 h} vs grain {20/20/24}; `siloHeatingRiskLots` reads the lot handling class; Night heating loss 0.2%/day | source-verified |
| Bin mixing | Live | `binMixingDecision` (> `BIN_MOISTURE_SPREAD_LIMIT_PCT`), `binMixingSpoilageShare` (capped 0.25), applied by the Night market pass and read at elevator settlement | source-verified |
| Mycotoxin -> grade | Live | `mycotoxinRiskIndex` (moisture x warmth x hours x coefficient, DON-adjusted) -> `effectiveGradeForLot` sample at threshold 50, all outlets | source-verified |
| Grade ageing in storage | Live | `crop-quality.ts#advanceStoredCropQuality` (single nightly shrink writer) and `#grainGradeAfterStorageDays`; `market-system.ts` ages grades once per ordinal | source-verified |
| Spoilage reaches sale price | Live | Persisted lot grade/moisture/risk indexes read by `effectiveGradeForLot` and `settledLotPriceCents` at every outlet | source-verified |
| Aeration to equilibrium | Live | `drying.ts#aerationEquilibriumMoisturePct`, `aerateGrainLot` (accepts lb lots), `manage_storage action=aerate` | source-verified |
| Drying conserves dry matter | Formula verified | `estimateDrying`: `output = qty x (100 - m)/(100 - target)`; `dryGrainLot` rewrites moisture, quantity and value proportionally | source-verified |
| `dry_batch` on a sunflower lot | **Refused** | `tools/registry/storage.ts:1172` returns `NON_GRAIN_LOT` "only bushel grain lots can be dried"; `drying.ts#dryGrainLot:800` throws `RangeError` for `unit !== 'bu'` (SUF-02) | source-verified |
| Bin-entry safety gate | Live | `bin-entry.ts#resolveBinEntrySafety` (oxygen probe, harness SKU, standby observer), `drying.ts#binEntryAllowed`, `get_bin_safety_status`; caller attestations ignored | source-verified |

## Finding

**SUF-02 (High) - wet sunflower cannot be dried.** Sunflower lots are minted with `unit: 'lb'` (`stand.yieldUnit`), and both the tool guard (`storage.ts:1172`) and the engine writer (`dryGrainLot:800`) accept only `'bu'`. A 15-25% harvest therefore has no `dry_batch` remedy: the wet-holding clock, self-heating risk and mycotoxin index accrue with only aeration (which approaches equilibrium but cannot remove water moisture-removing-style) and natural grade ageing. Combined with SUF-01 (no severe-moisture sale gate for lb lots) the incentives invert: selling the wet lot immediately pays a flat `high moisture` haircut, while storing it risks sample grade with no way to dry. Exact fix in `findings-and-fixes.md`.

## Trace

- Storage: `store_grain` -> `tools/registry/storage.ts` -> capacity converted to bushels via `oilseedLbPerBushel` for oilseed lots -> lot gets `storageStructureId` and `storageQuality`.
- Night: `market-system.ts#createMarketSystem` -> grade ageing, `grainNightShrinkLoss`, `siloHeatingRiskLots`, `binMixingSpoilageShare`, `applyCoStoredRiskIndexesNight`; `finance-system`/labour Night passes -> `advanceWetHoldingClocks`; `crop-quality.ts#advanceStoredCropQuality` is the single nightly shrink writer.
- Drying: `manage_storage action=dry_batch` -> `dryGrainLot` (refuses lb) / Night dryer controller `planDryerBatch`.
- Aeration: `manage_storage action=aerate` -> `aerateGrainLot` -> `withAerationMetadata`.
- Sale: `effectiveGradeForLot` + `settledLotPriceCents`.
- Invariants: storage lot bounds, moisture 0-100, non-negative quantities, cash = ledger.
