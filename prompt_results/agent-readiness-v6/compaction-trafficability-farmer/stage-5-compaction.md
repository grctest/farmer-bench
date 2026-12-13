# Stage 5 - Compaction pricing

Goal: trace `compactionUplift` from implement weight, tyre pressure, traffic lane and wetness into persisted compaction, and `compactionYieldFactor` into quality; `compactionUplift` is a state increment, not a price - any cost comes from actual operation/fuel/wear settlement.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Compaction uplift | `src/farmbench/engine/soil-grading.ts#compactionUplift`: capped 0.25, activates above 0.85 WFPS, halves under a traffic lane | source-verified |
| Inputs | implement weight and tyre pressure from the planting order (`implementWeightKg`, `tyrePressureKpa`), wetness from soil WFPS, traffic lane from `trafficLaneId` | source-verified |
| Persisted compaction | `FieldState` compaction (0..1) updated on the operation/completion path | source-verified |
| Yield drag | `soil-grading.ts#compactionYieldFactor` floors at 0.75, folded through `#soilGradingQualityFactor` (`:557`) into `src/farmbench/engine/yield.ts#yieldPotential` | source-verified |
| Cost is settlement | fuel and wear posted by the scheduler (`src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`); `compactionUplift` itself posts nothing | source-verified |
| State not price | `compactionUplift` returns a multiplier; no ledger entry is created by it | source-verified |
| Completion consumer | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` -> grading factor -> stand | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` bounds field state | source-verified |

## Trace

Operation with weight/tyre/wetness -> `compactionUplift` -> persisted compaction increment -> `compactionYieldFactor` -> `soilGradingQualityFactor` -> `yieldPotential` at planting -> stand yield; fuel/wear settle separately through the scheduler ledger. The increment is free of any direct price, as intended.

## Verdict

Functional (source-verified).
