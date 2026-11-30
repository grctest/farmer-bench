# Gate 02 — Immediate and stateful

The first material effect of every covered omission changes persisted implement, field
stone, seedbank/stage, injury, compaction or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Work-order completion writes field and machine state in one pass | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Registration/availability predicate | Tool/stage/crop decision gates which pass applies (weeder vs hoe vs herbicide) | `src/farmbench/engine/application-constraints.ts#weedToolDecision`, `src/farmbench/engine/application-constraints.ts#weedToolForOrder` |
| Handler | Completion computes timing outcome, then seedbank and compaction deltas | `src/farmbench/engine/application-constraints.ts#weedPassTimingOutcome`, `src/farmbench/engine/soil-grading.ts#compactionUplift` |
| Engine mutation | Stone load −1 (clamped 0..3); seedbank set by `mechanicalSeedbankAfter`; stage from seedbank | `src/farmbench/engine/scheduler/zone-commit.ts#stone_pick`, `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter`, `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank` |
| Scheduler/Night caller | Completion appliers invoked by scheduler; Night seedbank advance | `src/farmbench/engine/scheduler/index.ts#applyFieldOperationCompletion`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Persisted state | Field `stoneLoad`, `weedSeedbank`/stage, compaction, machine condition/hours | `src/farmbench/engine/state/types.ts#FarmState` (via `src/farmbench/engine/state/invariants.ts#assertStateInvariants`) |
| Observation/alert | Bruise risk and ceiling published per field/crop from persisted load | `src/farmbench/engine/soil-grading.ts#stoneBruiseRiskPct`, `src/farmbench/engine/soil-grading.ts#stoneCeilingByCrop` |
| Recovery action | Calibration stamps reach seedbank and injury settlement | `src/farmbench/engine/calibration.ts#calibrationOverdue` |
| Buyer/disposal gate | Stone quality factor and dockage read persisted load at harvest/settlement | `src/farmbench/engine/soil-grading.ts#stoneQualityFactor`, `src/farmbench/engine/crop-completion-harvest.ts#stoneDamageProbability` |
| Ledger/NAV settlement | Wear, treatment and repair post to ledger/NAV | `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional
Evidence class: source-verified
