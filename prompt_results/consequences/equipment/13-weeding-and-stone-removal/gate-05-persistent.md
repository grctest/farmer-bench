# Gate 05 — Persistent

Stone load, seedbank, resistance stamps, compaction, wear, debt and damaged output survive documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Seedbank advance | Nightly advance persists | src/farmbench/engine/soil.ts#advanceWeedSeedbank |
| Projection | Multi-season projection | src/farmbench/engine/soil.ts#projectWeedSeedbank |
| Rotation memory | History pressure persists | src/farmbench/engine/crop-quality.ts#rotationWeedPressure |
| Stone ceiling | Ceiling persists per crop | src/farmbench/engine/soil-grading.ts#STONE_CEILING_BY_CROP |
| Compaction note | Persisted-vs-advisory split | src/farmbench/engine/soil-grading.ts#compactionUplift |
| Wear | Condition persists | src/farmbench/engine/machinery.ts#applyMachineWear |
| Spill stamp | Spill record persists | src/farmbench/engine/machinery.ts#recordMachineSpill |
| NAV | Write-downs persist | src/farmbench/engine/scoring.ts#computeNav |
| Invariants | Replay guards | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Resistance accrual | Accrual helper exists, caller untraced | src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass |

Verdict: Pass for implemented state; resistance persistence is helper-only (F-13-11).

Evidence class: source-verified
