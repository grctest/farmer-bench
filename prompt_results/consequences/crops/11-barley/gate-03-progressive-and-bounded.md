# Gate 03 — Progressive and bounded (barley)

Gate statement: protein drift, shatter, shrink, bin spoilage and DON risk worsen with exposure under explicit clamps and integer bushels.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Time advance via end-day/end-phase | `src/farmbench/engine/tick.ts#runTick` |
| Registration/availability predicate | Time tools phase-gated | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Tick applies hourly spoilage and nightly shrink | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Per-hour spoilage with sensitive multiplier; shatter/lodging factors bounded | `src/farmbench/engine/drying.ts#WET_BIN_SPOILAGE_RATE_PER_HOUR`, `#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`, `src/farmbench/engine/timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor` |
| Scheduler/Night caller | Night shrink and wet-clock advance | `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Integer bu settlement; protein band clamped 9–12.5 | `src/farmbench/engine/crop-quality.ts#MALTING_PROTEIN_BAND_PCT`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Observation/alert | Mycotoxin/DON risk rises with hours; sample threshold 50 | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `src/farmbench/engine/crop-quality.ts#MALTING_DON_REJECT_RISK_PCT` |
| Recovery action | Dryer plan bounds hours/fuel | `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Stored-quality advance degrades grade over days | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `#grainGradeAfterStorageDays` |
| Ledger/NAV settlement | Spoilage removed before pricing | `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` |
| Gap | DON-adjusted risk helper exists but lot-level progression consumer is partial | MISSING — `donAdjustedMycotoxinRisk` lot-progression wiring |

Verdict: Partially functional
Evidence class: source-verified
