# Gate 03 — Progressive and bounded (dry bean)

Gate statement: pod shatter, shrink, bin spoilage and mycotoxin risk worsen with exposure under explicit clamps and integer units.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | End-day / end-phase advances time; no instant reset | `src/farmbench/engine/tick.ts#runTick` |
| Registration/availability predicate | Time tools available in running phase | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Tick applies per-hour spoilage and per-night shrink | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Wet-bin spoilage rate per hour with storage-sensitive multiplier; night shrink bounded | `src/farmbench/engine/drying.ts#WET_BIN_SPOILAGE_RATE_PER_HOUR`, `#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`, `#grainNightShrinkLoss`, `#wetBinSpoilageBu` |
| Scheduler/Night caller | Night caller applies shrink; wet clocks accumulate hours | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Loss posts in bu/lb integers; moisture bounded by equilibrium | `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`, `src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu` |
| Observation/alert | Risk index rises with moisture/temp/hours; sample threshold 50 | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` |
| Recovery action | Drying plan bounds hours and fuel per batch | `src/farmbench/engine/drying.ts#estimateDrying`, `#planDryerBatch` |
| Buyer/disposal gate | Progressive grade via stored-quality advance | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `#grainGradeAfterStorageDays` |
| Ledger/NAV settlement | Shrink and spoilage remove inventory before pricing; integer settlement | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Gap | Overheat progression uses 60 C cap; 35 C bean ceiling unbounded | MISSING — 35 C progressive heat-damage curve for `dry_bean` |

Verdict: Partially functional
Evidence class: source-verified
