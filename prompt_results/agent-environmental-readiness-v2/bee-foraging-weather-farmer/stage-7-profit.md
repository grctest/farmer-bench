# Stage 7 — Profit

Purpose: check weather is consequential, not cosmetic. **Verdict: working**

## Design intent

Counterfactual lens present `[committed-artifact]`; `lat.md/livestock.md#Apiary`:31.

## Source verification

- `lifecycle-drivers-environmental.ts:875` lens `bee-foraging-weather-farmer` `[source-verified]`.
- `docs/reference/scripted-year-baseline.json` contains the lens `[committed-artifact]`.

## What works

Rain/wind/temperature changes realized honey revenue.

## What is broken or missing for an AI agent

F1/F2/F4/F5 are code-hygiene and documentation gaps, not cosmetic mechanics.

## How to fix

Prioritize F1, F5, then F2/F4.

## Evidence

`[source-verified]` + `[committed-artifact]` + `[runtime-probed]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: A fixed-seed year rewards weather-aware placement and harvest through honey cash. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `colonyWaterHaulCostCents`, `driftExposureForPlacement`. Leading caveat: [Medium] prompt-cited `pollinationForageWeather` is still a dead helper and honey grade is not weather-driven.
