# Stage 5 - Compaction pricing

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | No new tool; compaction is an engine state increment from real operations. |
| Reachable | pass | Any field pass with a machine. |
| Executed | pass | `src/farmbench/engine/soil-grading.ts#compactionUplift` derives uplift from implement weight, tyre pressure, traffic lane and wetness; `#compactionYieldFactor` converts persisted compaction into quality drag.
| Effective | pass | Compaction persists on the field and reduces yield through the agronomy quality channel (`soilGradingQualityFactor`).
| Observable / recoverable | pass | Field status publishes compaction; tillage is the relief.
| Settled / durable | pass | Persisted across ticks.
| Repeatable / economical | pass | Per-pass increments.

## Trace

- Engine: `compactionUplift`, `compactionYieldFactor`, `soilGradingQualityFactor`.
- Consumers: `applyCropWorkOrderCompletion`, agronomy system.
- Cost: actual operation fuel/wear settlement (uplift is a state increment, not a price).
- Exact symbols as above.

## Notes

No defect found.
