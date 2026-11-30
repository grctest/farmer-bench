# Stage 6 — Harvest and grade

Purpose: check harvest and settlement reflect forage weather. **Verdict: mostly works**

## Design intent

`lat.md/enterprise-economics.md` (apiary quality/revenue); `lat.md/livestock.md#Apiary`:31.

## Source verification

- `registry-apiary-harvest.ts:225-253` grade from persisted state `[source-verified]`.
- `apiary-quality.ts:123` `honeyGrade` `[source-verified]`.

## What works

Quantity and cash respond to weather; grade responds to quality/storage.

## What is broken or missing for an AI agent

No direct weather-to-grade link (F4).

## How to fix

See F4.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works-with-caveat** against current source: Weather-depressed nectar reduces extractable honey and cash; grade is not weather-driven (F4). Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `colonyWaterHaulCostCents`, `driftExposureForPlacement`. Leading caveat: [Medium] prompt-cited `pollinationForageWeather` is still a dead helper and honey grade is not weather-driven.
