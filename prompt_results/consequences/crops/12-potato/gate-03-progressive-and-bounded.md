# Gate 03 — Progressive and bounded (potato)

Gate statement: blight, frost, bruise and cellar rot worsen with exposure under explicit clamps and integer hundredweight.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Time advance via tick | `src/farmbench/engine/tick.ts#runTick` |
| Registration/availability predicate | Time tools phase-gated | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Tick applies decay | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Frost exposure loss, root holding loss, cellar multiplier bounded | `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct`, `#produceHoldingLoss`, `#rootCellarConditionMultiplier` |
| Scheduler/Night caller | Holding windows advance nightly | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` |
| Persisted state | Integer cwt settlement; 1–12% per-30-day storability decay | `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt`, `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` |
| Observation/alert | Holding alerts with window status | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Re-cure/sort bounded; residual decay remains | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` |
| Buyer/disposal gate | Stored-quality advance degrades grade | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Ledger/NAV settlement | Rot removed before pricing | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Gap | 7–14 day holding-life and 4–10 C band lack direct potato consumer | MISSING — potato holding-life/temperature-band consumer |

Verdict: Partially functional
Evidence class: source-verified
