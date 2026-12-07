# Gate 2 — Immediate and stateful

Verdict: **Partially verified**.

| Trigger | First persisted mutation | Symbol | Evidence |
|---|---|---|---|
| Ration switch | ration policy + penalty | `rationSwitchPenalty` (`engine/livestock-ration.ts:460`) | source-verified (symbol) |
| Feed hazard | herd health/intake | `feedHazardFromCatalog` (`:367`) | source-verified (symbol) |
| Tank temperature | tank temp each tick | `nextTankTempC`/`dairyTankTick` (`engine/dairy-operations.ts`) | source-verified (symbols) |
| Cooling failure | spoilage/dump | `tankDumpNotice`, `tankDumpShare` (`dairy-operations.ts`) | source-verified (symbols) |
| Milking | milk quantity/SCC/grade | `dailyMilkKg`, `milkGrade`, `missedMilkingFactor` (`dairy-operations.ts`) | source-verified (symbols) |

Machine condition/fuel/out-of-service mutations follow `engine/machinery.ts` (not re-read in full here).
