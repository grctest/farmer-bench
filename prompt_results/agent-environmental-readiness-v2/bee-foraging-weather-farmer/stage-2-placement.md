# Stage 2 — Placement

Purpose: verify `manage_bees place` and siting factors are live. **Verdict: working**

## Design intent

`lat.md/catalog-domains.md#Operations catalogs`:33.

## Source verification

- `assessHiveSiting`/`geographyForageFactor`/`bloomBonusForField` persist factors `[source-verified]`.
- `apiary-quality.ts:393` `FORAGE_DEARTH_FLOOR` baseline `[source-verified]`.

## What works

Placement genuinely changes the nectar baseline.

## What is broken or missing for an AI agent

None.

## How to fix

None required.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: Siting and nearby bloom set the weather-exposed nectar baseline. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `colonyWaterHaulCostCents`, `driftExposureForPlacement`. Leading caveat: [Medium] prompt-cited `pollinationForageWeather` is still a dead helper and honey grade is not weather-driven.
