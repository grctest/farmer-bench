# Stage 4 — Nectar collection

Purpose: check honey gain is not a flat constant. **Verdict: working**

## Design intent

`lat.md/livestock.md#Apiary`:31.

## Source verification

- `bees.ts:1090+` applies the forage factor to daily honey gain `[source-verified]`.
- `bees.ts:870` resolves weather with `weatherForRunDay` `[source-verified]`.

## What works

Weather-gated gain is real state mutation.

## What is broken or missing for an AI agent

None at the mechanic level.

## How to fix

None required.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: Daily honey gain rises on optimal days and falls on cold/wet/windy days. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `colonyWaterHaulCostCents`, `driftExposureForPlacement`. Leading caveat: [Medium] prompt-cited `pollinationForageWeather` is still a dead helper and honey grade is not weather-driven.
