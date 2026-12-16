# Gate 3 - Progressive and bounded

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Bounded legacy: `src/farmbench/engine/soil.ts#advanceWeedSeedbank` clamps 0..1; `#decayHerbicideCarryover` clamps 0..1; `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` reads the last four seasons and clamps 0.72-1.05 (committed-artifact); `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` clamps 0.6-1.2.
- **Gap F-06-01 (High)**: `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_ANNUAL_PERSISTENCE` (0.9) is applied only by `#deepCompactionCarryover`, whose sole caller is the read-only `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`. No boundary pass writes the carried value back to `field.deepCompaction`; the field instead persists unchanged and is priced at full value by `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`. The disclosure says the factor decays; settlement does not.
- **Gap F-06-02 (High)**: the missed-waste-collection clock stops at the boundary (see gate 5).
- No unbounded carry or instant reset was found in the weed/rotation/perennial paths.
