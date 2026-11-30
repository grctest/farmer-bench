# Stage 4 — Provisional haircut

Purpose: check the published haircut is called, not dead. **Verdict: working**

## Design intent

`lat.md/crops.md#Planting timing and weather losses`. [committed-artifact]

## Source verification

- `timing-curves.ts:320-387` `CALIBRATED_PLANTING_WINDOWS.winter_wheat` (244-263, -0.5%/day then -1%/day).
- `crop-completion.ts:697-703` applies `calibratedPlantingYieldFactor` to `plantingFitness`.
- `observability.ts:1774` exposes spring-grain soil-temp gate in status.

## Runtime probe

- Day 250 -> 1, day 270 -> 0.965, day 290 -> 0.79. [runtime-probed]

## What works

The haircut is live at settlement and reaches final grade/cash through the yield fold.

## What is broken or missing for an AI agent

No gap at this stage.

## How to fix

None.

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: CALIBRATED_PLANTING_WINDOWS (:326) haircut reaches yield via crop-completion.ts.
