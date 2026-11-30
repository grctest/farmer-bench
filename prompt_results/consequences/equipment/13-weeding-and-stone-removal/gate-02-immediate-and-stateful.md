# Gate 02 — Immediate and stateful

The first material effect changes persisted implement condition, field stone, seedbank, injury, compaction or liability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Stone load | Persisted field stone mutation | src/farmbench/engine/soil-grading.ts#initialStoneLoadForTexture |
| Seedbank | Seedbank writer on pass | src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter |
| Stage | Stage band from seedbank | src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank |
| Wear | Condition wear writer | src/farmbench/engine/machinery.ts#applyMachineWear |
| Compaction | Wet-pass uplift persisted | src/farmbench/engine/soil-grading.ts#compactionUplift |
| Spill | Implement spill stamped | src/farmbench/engine/machinery.ts#recordMachineSpill |
| Fire damage | Condition/downtime write | src/farmbench/engine/machinery.ts#applyMachineFireDamage |
| Service hours | Hours-until-service counter | src/farmbench/engine/machinery.ts#machineHoursUntilService |
| Cold loss | Exposure loss pct | src/farmbench/engine/machinery.ts#machineColdExposureLossPct |
| Work rate | Zero rate at low condition | src/farmbench/engine/machinery.ts#machineWorkRateFactor |

Verdict: Pass — first effects are persisted state changes.

Evidence class: source-verified
