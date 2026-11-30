# Stage 5 — Pollination overlap

Purpose: check bad forage weather reduces pollination efficacy. **Verdict: mostly works**

## Design intent

`lat.md/precision-agronomy.md#Pest pressure`:41.

## Source verification

- `agronomy-field-weather.ts:8-28` `canonicalPollinationFactor` `[source-verified]`.
- `agronomy.ts:878`, `crop-completion-harvest.ts:1004` callers `[source-verified]`.
- `agronomy.ts:194` `pollinationForageWeather` has no live caller `[source-verified]`.

## What works

Pollination efficacy is weather-reduced and reaches settlement.

## What is broken or missing for an AI agent

Prompt-cited helper is dead; stale duplicate file remains.

## How to fix

See F1 and F5.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works-with-caveat** against current source: Live pollination weather flows through `canonicalPollinationFactor`; the cited helper is dead (F1,F5). Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `colonyWaterHaulCostCents`, `driftExposureForPlacement`. Leading caveat: [Medium] prompt-cited `pollinationForageWeather` is still a dead helper and honey grade is not weather-driven.
