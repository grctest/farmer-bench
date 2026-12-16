# Stage 5 — Consequence

Question: do `compactionYieldFactor` and the cell infiltration modifier reach final yield and cash, with the same persisted value used by every reader?

## What works

- **source-verified** `compactionYieldFactor(compaction)` is `max(0.75, 1 − clamp(compaction,0,1) × 0.6)`, so a smeared field loses at most 25%, and it is folded into `soilGradingQualityFactor` (class ceiling × compaction × stone × rooting depth × lime status) that yield settlement reads.
- **source-verified** the 1 m grid kernel reduces infiltration by `1 − 0.5 × compaction01`, so the same compaction affects soil water and trafficability on the next tick.
- **source-verified** one persisted `field.compaction` is the value both readers consume; there is no second model.

## Gaps

- The two consequences use different scales (yield factor linear to 0.75; infiltration linear to 0.5), and neither is published to the agent as a combined number.
- The 0.75 floor means compaction beyond 0.417 (the clamp point) has no further yield effect, while infiltration keeps degrading to 0.5 - so the yield signal saturates before the physics does.
- `compactionUplift` is described in its own doc comment as "advisory and not read by settlement" at the projection id, while `compactionAfterPass` does read it; the documentation and the call graph disagree.

## Fix

- Align the yield floor to the infiltration curve (or publish both), and correct the `compactionUplift` advisory comment to name `compactionAfterPass` as the live caller.
