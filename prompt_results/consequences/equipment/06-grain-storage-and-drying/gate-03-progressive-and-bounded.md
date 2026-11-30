# Gate 03 — Progressive and bounded

Heating, shrink, spoilage, storage-day grade decay, and debt worsen under explicit clamps with integer bushels and cents and no instant reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated Night passes accrue loss without caller re-entry | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Registration/availability predicate | Batch window capped at `MAX_DRYER_BUSHELS_PER_CALL` (5,000 bu) | `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL` |
| Handler | Night handler applies one day of shrink per lot per pass | `src/farmbench/engine/drying.ts#grainNightShrinkLoss` |
| Engine mutation | Wet-bin, open-air, and quality-decay curves bounded in [0,1] rates with rounding | `src/farmbench/engine/drying.ts#wetBinSpoilageBu`, `src/farmbench/engine/drying.ts#openAirExposureLossBu`, `src/farmbench/engine/storage-logistics.ts#grainQualityDecayBu` |
| Scheduler/Night caller | Wet clocks, silo heating loss, and failed-bin step applied nightly | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/storage-logistics.ts#siloHeatingLossBu`, `src/farmbench/engine/infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP` |
| Persisted state | Quantity/money rounded to integer bu/cents; heat-damage stamp stops recompounding | `src/farmbench/engine/drying.ts#dryingHeatDamageApplies` |
| Observation/alert | Next-day spoilage pct published from same bounded curve | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Aeration capped at 24 h/call; drying capped by throughput and hours | `src/farmbench/engine/drying.ts#AERATION_MAX_AIRFLOW_HOURS_PER_CALL`, `src/farmbench/engine/drying.ts#planDryerBatch` |
| Buyer/disposal gate | Storage-day grade decay bounded by catalog bands | `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` |
| Ledger/NAV settlement | Drying cost, commercial fee, and storage value use whole-cent math | `src/farmbench/engine/drying.ts#dryingCostCents`, `src/farmbench/engine/drying.ts#commercialDryingFeeCents`, `src/farmbench/engine/drying.ts#storageValueCents` |

Verdict: Fully functional

Evidence class: source-verified
