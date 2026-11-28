# Stage 2 — Thermal band detection: thresholds and tMax crossing into heat stress

Purpose: verify band thresholds are real and reached. **Verdict: working, but thresholds are duplicated literals.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth`:29; `lat.md/nutrient-herd-detail.md#Body condition and hazards`:47.

## Source verification

- `livestock-ration.ts:787-800` `heatIntakeFactor` slides intake from 32 °C (0.95) to 38 °C (0.7); `thermalBandsForDay` bands at 32/35 °C (`:917-926`) `[source-verified]`.
- `livestock-tick.ts:236-253` and `livestock-husbandry.ts:214-239` both call `heatIntakeFactor` on tick weather `[source-verified]`.
- Fertility threshold 27 °C and THI danger constants are separate literals (L6) `[source-verified]`.

## What works

A daily tMax crossing 32 °C genuinely reduces intake and enters a health band; the heat factor is applied in both the health and gain paths.

## What is broken or missing for an AI agent

- **L6:** thresholds are unsynchronised across intake/health/fertility/THI helpers, so a "heat stress" label can differ by surface `[source-verified]`.
- **M4:** the two call sites use different fallbacks `[source-verified]`.

## How to fix

Publish one `HEAT_BANDS` table and compute one heat factor per tick. See `findings-and-fixes.md` L6, M4.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
