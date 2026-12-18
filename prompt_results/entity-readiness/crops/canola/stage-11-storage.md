# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Verdict: fully functional.** Gates E/R/X/F/O/S/P pass. Evidence class:
**source-verified**.

## Public tool / action and schema

- `manage_storage` (`storage.ts#storageToolEntries`), `dry_batch`, `sell_spot`
  haul, `get_storage_status`, `get_field_status` lot storage readouts. Storage
  intake capacity-gated (`storageCapacityAvailable`); `binEntryAllowed` is a
  confined-space human-entry gate distinct from lot intake.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| 8–10% safe band, ideal 8–9% | `grain-handling.json#canola.safe_storage_moisture_pct (8–10)`, `#ideal_harvest_moisture_pct (8–9)`; `drying.ts#safeStorageMoisture` | source-verified |
| Bin prep multipliers 0.6 / 0.45 / 1.0, fresh 180 days | `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED/BAITED/UNPREPPED` (340–344), `#prepMultiplierFor` (685–703); `sprayer-hygiene.ts#storageEfficacyFactor` 180-day decay | source-verified |
| No mixing lots >2 moisture points; aerate to equilibrium | `storage-logistics.ts#binMixingDecision` (1168), `#binMixingSpoilageShare` (1217); `drying.ts#aerationEquilibriumMoisturePct` (1191), `#planDryerBatch` (1095) | source-verified |
| Drying conserves dry matter | `drying.ts#estimateDrying` (`output = qty×(100−m)/(100−target)`), `#MAX_DRYER_BUSHELS_PER_CALL`, `#clearWetClockIfDry` | source-verified |
| Wet holding clock, Night shrink, bin spoilage | `storage-logistics.ts#advanceWetHoldingClocks` (796), `#binSpoilageLossBu` (1245); `drying.ts#grainNightShrinkLoss` (726); `market-system.ts` Night shrink path (665–683) | source-verified |
| Small-seed self-heating accelerated path | `storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS` (15% / 15 °C / 12 h), `#siloHeatingRisk` (1039); `market-system.ts` passes `handlingClass === 'oilseed'` (661), `siloHeatingLossBu` applied as a real one-night bushel loss (675–683); canola `handling_class = oilseed`, `storage_sensitive` → 1.25× spoilage (`drying.ts#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`) | source-verified |
| Mycotoxin pushes damp lot to sample grade | `drying.ts#MYCOTOXIN_RISK_COEFFICIENT = 0.02`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50`, `#mycotoxinRiskIndex` (1330), `#effectiveGradeForLot` (1382, 1472) | source-verified |
| Night-grade aging feeds sale price | `crop-quality.ts#advanceStoredCropQuality` (1264), `#grainGradeAfterStorageDays` (2838); `market-system.ts` aged grade; `market-sale-paths.ts#settledLotPriceCents` prices persisted grade/lot | source-verified |
| Bin-entry safety gate exists | `drying.ts#binEntryAllowed` (confined-space procedure), `infrastructure-assets.ts#authorizeStorageEntry`; distinct from `storageCapacityAvailable` intake | source-verified |

## Complete trace

- **Registration/availability:** storage tools phase M/A/E, capacity-gated;
  `bin_entry_allowed` is an ergonomics gate, not an intake substitute.
- **Handler → engine mutation:** bin entry stamps `storedDay`/`handlingClass`,
  continues the wet clock; drying rewrites the persisted quality record and
  restarts the aging clock (`storage-logistics.ts#transferGrainLot`,
  `drying.ts#dryGrainLot`).
- **Scheduler/Night:** `createMarketSystem` Night shrink/heating/grade aging;
  `advancePostharvestNight`/`applyCoStoredRiskIndexesNight` refresh risk stamps.
- **Persisted state/invariants:** one `InventoryStorageQualityState` per lot;
  `assertDryingBatchState`, state invariants on quantities/moisture.
- **Observation/alert:** `get_storage_status` publishes grain temperature
  (`PROVISIONAL_WARM_GRAIN_TEMP_C` labelled provisional), heating/mycotoxin/
  next-day spoilage, enabling tools; bin-mixing warnings.
- **Ledger/NAV:** shrink write-downs and drying/fuel fees post once; lot value
  and NAV reflect the aged grade at every outlet.
- **Repeatability:** once-keyed batch/fee postings; replay-safe once stamps.

No open finding unique to this stage.
