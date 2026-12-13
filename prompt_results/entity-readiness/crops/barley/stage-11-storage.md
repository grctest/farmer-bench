# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**. The prompt's own implementation notes say the
storage/drying/mycotoxin chain is source-live but not runtime-probed; that agrees with this read.

## Intended reality

Barley stores best dry, cool, clean and aerated: bring it to 12-13%, prep and bait the bin (fresh 180 days,
multipliers 0.6 prepped / 0.45 baited / 1.0 unprepped), avoid mixing lots more than two moisture points
apart, and aerate to equilibrium. It rots fastest wet and warm: a wet holding clock counts down at harvest,
`grainNightShrinkLoss` and `binSpoilageLossBu` remove bushels, `siloHeatingRisk` fires above roughly 20%
moisture and 20 C for a day, `binMixingSpoilageShare` spreads damage after an over-large moisture spread, and
`mycotoxinRiskIndex`/DON can push a lot toward sample grade and out of malting. All of it must run at Night
and feed the price through `settledLotPriceCents`.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Safe storage ceiling | `src/farmbench/engine/drying.ts#safeStorageMoisture` (boolean against the profile max), used by `#clearWetClockIfDry` | source-verified |
| Drying estimate and batch plan | `drying.ts#estimateDrying`, `#planDryerBatch`, `#dryerBatchFuelGallons`, `#MAX_DRYER_BUSHELS_PER_CALL` (500 bu/h x 10 h = 5,000) | source-verified |
| Aeration equilibrium | `drying.ts#aerationEquilibriumMoisturePct`, `#withAerationMetadata`; readout in `src/farmbench/tools/registry/observability.ts` | source-verified |
| Stored quality ages at Night | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` called from `src/farmbench/engine/agronomy.ts`; regrades in place and caps loss at 0.95 | source-verified |
| Grade after storage days | `crop-quality.ts#grainGradeAfterStorageDays` (storage-sensitive 1.5x) called from `advanceStoredCropQuality` and `src/farmbench/engine/market-system.ts` | source-verified |
| Wet holding clocks | `drying.ts` / `storage-logistics.ts#advanceWetHoldingClocks`, called from `market-system.ts` | source-verified |
| Night shrink and bin spoilage | `drying.ts#grainNightShrinkLoss` (uses `binMixingSpoilageShare`, `binSpoilageLossBu`), called from `market-system.ts` | source-verified |
| Heating risk | `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, consumed by `drying.ts#grainStorageRiskReadout`, `market-system.ts`, `infrastructure-assets.ts` |
| Mixing spoilage | `storage-logistics.ts#binMixingSpoilageShare` consumed by `grainNightShrinkLossBase` | source-verified |
| Mycotoxin/DON | `drying.ts#mycotoxinRiskIndex`, `#mycotoxinRiskContextForLot`, `#coStoredMycotoxinRisk`, `#effectiveGradeForLot` (sample at every grain outlet at index >= `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` 50) | source-verified |
| Bin prep multipliers | `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED` (0.6), `#BIN_PREP_MULTIPLIER_BAITED` (0.45), `#BIN_PREP_MULTIPLIER_UNPREPPED` (1.0), `#BIN_PREP_FRESH_DAYS` (180), `#binPrepSpoilageMultiplier`, `#binPrepFreshDaysRemaining` | source-verified |
| Capacity bound | `storage-logistics.ts#storageCapacityAvailable`, `#storedQuantityInStructure`; harvest intake `crop-completion-harvest.ts#storageCapacityAvailable` | source-verified |
| Spoilage reaches price | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket` | source-verified |
| Pest population | `storage-logistics.ts#storagePestNightGrowth`, `#advanceStoragePestsNight`, `#baitStoragePests`, `#storagePestBuyerGate` | source-verified |

## End-to-end trace

- **Public tool/action:** `manage_storage` (store/prep/bait/aerate/dry_batch/dispose), `get_storage_status`.
- **Schema/registration/availability:** `src/farmbench/tools/registry/storage.ts#storageToolEntries` and
  `#storageIntakeRuleReadout`.
- **Handler:** store -> `transferGrainLot`/capacity check; dry -> `dryGrainLot`; aeration -> `withAerationMetadata`.
- **Engine mutation:** lot `storageQuality`, moisture copy, `wetHoldingHours`, `aerationEquilibriumTargetPct`,
  quantity shrink, grade.
- **Scheduler/Night caller:** `src/farmbench/engine/market-system.ts#createMarketSystem` runs
  `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `applyCoStoredRiskIndexesNight` and grade aging.
- **Persisted state/invariants:** `InventoryLotState.storageQuality`; `assertDryingBatchState`; daily-totals
  invariant survives zero-quantity lot drops.
- **Observation/alert:** `get_storage_status` publishes grain temperature (recorded or
  `PROVISIONAL_WARM_GRAIN_TEMP_C` labelled `provisional_assumption`), heating risk, mycotoxin risk,
  equilibrium target, bin prep freshness and enabling tools.
- **Ledger/NAV settlement:** inventory book value shrinks with spoilage; sale price reads the same lot record.

## Discrepancies

- **BAR-05 (Medium):** the 43 C malting drying ceiling is not enforced, so a malting lot can be overheated
  during drying even though the profile documents the limit.
- Otherwise the chain is source-live: wet clock, shrink, heating, mixing, DON and grade aging all persist on
  the lot and are read by settlement. None of it was runtime-probed.
