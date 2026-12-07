# Stage 5 - Stale lime ceiling drag

Question: is stale lime tracked and does it drag pH response?

## Design intent

`lat.md/crops.md` "Soil": the published three-season rule is `LIME_STALE_SEASONS` (3, 1,095 days), but a 365-day run cannot mature it, so the default window is the within-horizon `LIME_STALE_DAYS_WITHIN_HORIZON`; an explicit three-season request is honoured and reported with `paybackBeyondHorizon`.

## What works

- `LIME_STALE_SEASONS` is 3 and `LIME_STALE_DAYS_WITHIN_HORIZON` is 274 (`round(0.75 * 365)`) (`src/farmbench/engine/soil-grading.ts:397-410`).
- `limeStaleStatus` (`soil-grading.ts:443`) computes seasons and days since application, clears on a retest inside the window, and returns `paybackBeyondHorizon` when the three-season rule is requested but cannot mature.
- `limeStalenessYieldFactor` drags the harvest grading factor (`crop-completion-harvest.ts:713`) and `soilGradingQualityFactor` multiplies it in (`soil-grading.ts:557`).
- Observation alerts use `limeStaleStatus` too (`observe-alerts.ts:2920`).

## What is broken or missing for an AI agent

- The within-horizon window (274 days) is shorter than the published three-season rule, so a field can be flagged stale inside one season even though the "real" rule is three seasons; the disclosure exists but only when the caller explicitly requests the three-season rule.
- Lime state and the stale drag are not in the compact observation; an agent must call `get_soil_report`.

## How to fix

- Default the agent-facing status to the disclosed within-horizon reason, and surface `limeStale` plus the enabling `soil_test` tool in the compact observation.
