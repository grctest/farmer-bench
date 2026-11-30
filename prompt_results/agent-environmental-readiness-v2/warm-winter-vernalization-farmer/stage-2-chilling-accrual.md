# Stage 2 — Chilling accrual

Purpose: check warm winter actually short-circuits chilling. **Verdict: working**

## Design intent

`lat.md/crops.md#Crop development` and `lat.md/weather.md#Daily weather`. [committed-artifact]

## Source verification

- `agronomy.ts:636,658-679` `CHILLING_SOIL_TEMP_C = 7`, hourly rate 1 below / 0.15 above.
- `agronomy.ts:1476-1483` nightly `vernalizationHoursDelta` from `updated.soil.temperatureC`.
- `phenology.ts:582-609` accumulates the delta irreversibly.

## Runtime probe

- 50 days at 3 C -> 1,200 h (satisfied); 50 days at 12 C -> 180 h (short). [runtime-probed]

## What works

Warm nights accrue only 15% credit, so calendar GDD can look normal while chill remains short.

## What is broken or missing for an AI agent

No gap at this stage.

## How to fix

None.

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: chill accrues only in the cold band (:733) and is crop-specific at 600 h (:233).
