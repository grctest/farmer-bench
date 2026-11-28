# Stage 3 — Planting steer

**Verdict: Not reachable as a decision.**

## Design intent

`lat.md/information-programs.md` expects stage timing and coverage deadlines to be plannable.

## Traced caller chain

`plant_field` → stand with plantingDay → `predictedFloweringDayFor` (flat 12 GDD/day).

## What works (evidence)

- [source-verified] Planting date changes projected flowering via `predictedFloweringDayFor`.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Projection uses flat `CALIBRATED_DAILY_GDD = 12` (`phenology.ts:14,23-50`); no forecast coupling.
- [source-verified] No registered heat-steering advice tool.

## How to fix

- Register the advice tool with real weather-path flowering projection and heat-window comparison.
