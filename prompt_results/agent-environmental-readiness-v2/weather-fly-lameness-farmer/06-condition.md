# Stage 6 - Condition

## What works (source-verified)

- `bodyConditionScore` (livestock-depth) maps live/target weight ratios to 1-5, `bcsTrend` fits a nightly slope, and the herd condition drifts with disease, water and feed shortage (`conditionDrift`).
- Fly and lameness penalties reduce health and add mortality, which in turn lowers condition and weight, so managed versus unmanaged herds diverge.
- Condition is enqueued nightly for tracked herds (`nextBcsHistory`, 14 entries) and surfaced in `get_welfare_report`/`get_herd_status` (prompt note).

## Gaps for an agent

- Condition is a downstream consequence, not a direct fly/lameness term; the agent cannot attribute a condition drop to flies (Low).
- With a footbath-only programme the lameness leg is off (stage 3), so an unmanaged herd can look better-conditioned than a partially managed one (High consequence).

## Verdict

**Functional** for the general drift; attribution is indirect.
