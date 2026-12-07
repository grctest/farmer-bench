# Gate 03 — Progressive and bounded

Legacy effects age and compound under clamps; no unbounded carry or instant reset.

- Weed seedbank advances and herbicide carryover decays under bounded functions
  (`advanceWeedSeedbank`, `decayHerbicideCarryover`, `soil.ts:1249-1330`).
- Deep-compaction carryover clamps to [0,1] with a documented annual persistence
  (`DEEP_COMPACTION_ANNUAL_PERSISTENCE = 0.9`, `soil-grading.ts:138-215`); the projection is
  bounded to ten elapsed years (`yearsElapsed = Math.min(10, ...)`, `:196`).
- Soil quality factors clamp (`soilGradingQualityFactor`, `soil-grading.ts:548-551`;
  `compactionYieldFactor` floor 0.75, `:221-226`).
- Obligations and interest post in whole cents per Night (`postUncoveredObligation`).
- Standing is bounded by the community multiplier (`community.ts#communityStandingMultiplier`).

See F-01: the carryover is bounded and disclosed, but the persisted field is never decayed by
it.

Verdict: **pass with a readout inconsistency** (source-verified bounds).
