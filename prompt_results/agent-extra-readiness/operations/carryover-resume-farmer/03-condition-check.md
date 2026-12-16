# Stage 3 — Condition check

Question: does `resumeConditionsMet` gate auto-resume on real state?

## What works

- **source-verified** `carry-over.ts#resumeConditionsMet` (:222) evaluates every attached gate
  against `ObservedConditions` (soil temperature, soil moisture, wind, rain next ticks, smoke,
  lightning window); an order without gates passes, and gates are conjunctive.
- **source-verified** `autoResumeDecision` (:640) refuses to resume when gates exist but
  `observed` is absent (hold `FIELD_NOT_TRAFFICABLE`), and holds with
  `reason: 'resume conditions are not met'` when a gate fails.
- **source-verified** the Night resume pass supplies `observed` from
  `observedConditionsForOrder(state, order, completedClock, seed)`
  (`scheduler/index.ts:1837-1849`), i.e. real weather/soil state, not caller input.
- **source-verified** `predictedClearTick` (:506) uses the same function for the published ETA.

## Gaps

- A failing gate is reported with `code: 'FIELD_NOT_TRAFFICABLE'`, the same code used for a closed work window, so the agent cannot tell "too wet" from "too windy" without parsing prose.

## Fix

- Return the failed gate key in the hold payload (e.g. `failedCondition: 'wind_below'`).
