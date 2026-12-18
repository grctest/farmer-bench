# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Verdict: Fully functional machinery; no reachable winter-wheat lot in the 365-day scored horizon.** Evidence class: `source-verified`.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Ideal/safe 12–13.5%, bin prep 180-day freshness, multipliers 0.6 prepped / 0.45 baited / 1.0 unprepped | `grain-handling.json#winter_wheat:64` (safe 12–13.5); `engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED/BAITED/UNPREPPED:340-344`, `#binPrepSpoilageMultiplier:674` | source-verified |
| Avoid mixing lots > 2 moisture points; aerate to equilibrium | `engine/storage-logistics.ts#binMixingSpoilageShare:1217`; `engine/drying.ts#aerationEquilibriumMoisturePct:1191` | source-verified |
| Wet holding clock counts down at harvest; shrink/rot remove bushels | `engine/storage-logistics.ts#advanceWetHoldingClocks:796`, `#binSpoilageLossBu:1245`; `engine/drying.ts#grainNightShrinkLoss:726` | source-verified |
| `siloHeatingRisk` above ~20% moisture and 20 °C for a day | `engine/storage-logistics.ts#siloHeatingRisk:1039`, `#siloHeatingRiskLots:1069` | source-verified |
| `mycotoxinRiskIndex` / Fusarium-DON path pushes damp lot to sample | `engine/drying.ts#mycotoxinRiskIndex:1330`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD:1238` (50), `#effectiveGradeForLot:1382`, `MYCOTOXIN_RISK_COEFFICIENT` | source-verified |
| `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays` run at Night and feed sale price | `engine/drying.ts#safeStorageMoisture:409`, `#estimateDrying:460`, `#planDryerBatch:1095`; `engine/crop-quality.ts#advanceStoredCropQuality:1264`, `#grainGradeAfterStorageDays:2838`; `engine/agronomy.ts:2196`; `engine/market-system.ts:248` | source-verified |
| Drying dry-matter conserving; heat damage only above stated temperature; bin-entry safety gate | `lat.md/crop-operations.md#Hauling and storage` (`output = qty × (100−moisture)/(100−target)`); `engine/drying.ts#cropHeatDamageShare`, `#binEntryAllowed:1863`; `engine/bin-entry.ts#binEntryAllowed` caller | source-verified |
| Storage quality is one persisted lot record, not per-outlet recompute | `lat.md/crop-operations.md:45`; `engine/drying.ts#effectiveGradeForLot` + `engine/market-sale-paths.ts#settledLotPriceCents` at every outlet | source-verified |

## Complete trace

- **Public tool / action + schema:** `manage_storage` (storage domain — `store`, `dry_batch`, `aerate`, `transfer`, `bin_prep`, `bait`), `get_storage_status`, `dry_batch`, `sell_spot`/`settle_elevator` (price from persisted lot), `manage_harvest` (wet-holding provenance).
- **Registration / availability:** `tools/registry/storage.ts#storageToolEntries`, `tools/registry/logistics.ts#logisticsToolEntries`, `tools/registry/observability.ts` (`get_storage_status`).
- **Handler:** `engine/storage-logistics.ts#transferGrainLot`, `#setStrawFate`, `#baitStoragePests`; `engine/bin-entry.ts` gates intake via `binEntryAllowed`; `engine/drying.ts#dryGrainLot`, `#withAerationMetadata`.
- **Engine mutation:** lot `storageQuality` record (moisture copy, loss share, stored day, handling class, aeration equilibrium, risk indexes), wet-holding clocks, bin prep/pest stamps; Night shrink quantized to safe-integer bushels.
- **Scheduler / Night caller:** `engine/market-system.ts#createMarketSystem` nightly (grades age via `grainGradeAfterStorageDays`, `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `applyCoStoredRiskIndexesNight`); `engine/agronomy.ts:2196` `advanceStoredCropQuality`.
- **Persisted state / invariants:** `InventoryLotState.storageQuality`, `dryingBatches`, bin structures; `engine/state/invariants.ts`, `engine/drying.ts#assertDryingBatchState`, `engine/state/invariants-extra.ts` (untilDay ≤ 730).
- **Observation / alert:** `get_storage_status` publishes grain temperature (recorded or `PROVISIONAL_WARM_GRAIN_TEMP_C` with `provisional_assumption` label), heating/sample-grade flags with enabling tools; `engine/observe-views-slices.ts:252-256` publishes `mycotoxinRiskIndex`/`siloHeatingRisk` and enabling tool.
- **Ledger / NAV settlement:** drying fuel/fee posted once per `dryerBatchOnceKey`; storage loss/co-storage cleanup posted at Night; sale price from `settledLotPriceCents` on the aged lot.
- **Exact symbols:** as in matrix; all `source-verified`.

## Findings

No storage-mechanic defect. A badly stored lot visibly earns less through `effectiveGradeForLot` → `settledLotPriceCents`, and the bin-entry safety gate exists. However, in the 365-day scored horizon no winter-wheat lot exists to store (WW-01), so this entire chain is dormant for this entity in the benchmark run. At-harvest DON stamp missing (WW-04) leaves the mycotoxin story to the storage index alone.

## Resolved since prior audit

- "Storage-sensitivity mirror" resolved (`catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS` includes winter wheat).
- "Storage grade/price not from persisted truth" resolved (`effectiveGradeForLot` + `settledLotPriceCents`, one lot record).
