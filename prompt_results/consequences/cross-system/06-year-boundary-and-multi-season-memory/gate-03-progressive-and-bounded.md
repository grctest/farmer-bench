# Gate 03 — Progressive and bounded

Gate 3 requires that legacy effects age and compound under clamps with no unbounded carry or instant reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Seedbank age | Seedbank ages under published decay with clamps | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Carryover decay | Herbicide carryover decays under bounds | `src/farmbench/engine/soil.ts#decayHerbicideCarryover` |
| Compaction carry | Deep-compaction carryover applies a clamped persisted factor | `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` |
| Advisory bound | Advisory uplift projection never writes state | `src/farmbench/engine/soil-grading.ts#compactionUplift` |
| Soil memory | Soil-memory yield factor bounds next-year drag | `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` |
| Lime bound | Lime staleness factor bounds amendment decay | `src/farmbench/engine/soil-grading.ts#limeStalenessYieldFactor` |
| Rotation bound | Rotation quality factor bounds tight-rotation penalty | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` |
| Stored quality | Stored-crop quality advance bounds lot decay | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Overdraft bound | Overdraft distress accrues under published rules | `src/farmbench/engine/credit.ts#applyOverdraftDistress` |
| Integer cents | All accruals settle in integer cents and quantities | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass

Evidence class: source-verified
