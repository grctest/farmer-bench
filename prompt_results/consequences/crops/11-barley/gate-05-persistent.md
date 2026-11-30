# Gate 05 — Persistent (barley)

Gate statement: failed stands, rotation pressure, straw/stubble state, hot-bin state and receivables survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Snapshots preserve fields, inventory, ledger | Persistence layer |
| Registration/availability predicate | Rollover does not reset schemas | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Handler | Invariants asserted after replay | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Engine mutation | Rotation pressure multi-year; stored quality never heals | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#advanceStoredCropQuality` |
| Scheduler/Night caller | Wet clocks persist until dried | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Sample/feed grade persists; straw income once-keyed | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/market-sale-paths.ts#strawIncomeOnceKey` |
| Observation/alert | Aged lots still report risk | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Recovery leaves residual dock | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Persisted grade drives all outlets after rollover | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | NAV includes legacy inventory/receivables | `src/farmbench/engine/scoring.ts#computeNav` |
| Gap | Stubble/straw residue and mulch bonus persistence lack explicit barley alert | MISSING — `MULCH_BONUS_CROPS` barley residue carry alert |

Verdict: Partially functional
Evidence class: source-verified
