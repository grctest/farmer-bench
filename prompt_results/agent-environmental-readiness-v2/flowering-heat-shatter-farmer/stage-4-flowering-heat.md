# Stage 4 — Flowering heat

**Verdict: LIVE code, unreachable thresholds.**

## Design intent

`lat.md/weather.md#Climate regimes` expects hot days at anthesis to cut grain set and extreme heat to be fatal.

## Traced caller chain

`FLOWERING_HEAT_RULES` (`timing-curves.ts:595-653`) → `agronomy.ts:1310-1324` factor, `:1404-1415` kill after 5 hot days.

## What works (evidence)

- [source-verified] A stage-specific heat factor and 5-hot-day kill are implemented.

## What is broken or missing for an AI agent (evidence)

- [runtime-probed] Max tMax 32.8/33.2/33.6 °C; 0 days ≥35 °C, best streak 0; thresholds corn 35/sunflower 36/sorghum 38 °C.
- [source-verified] `floweringHeatFactor` (`timing-curves.ts:269-280`) has no production caller.

## How to fix

- Recalibrate grain thresholds to a reachable band (e.g. 30–32 °C) or add a fixed-seed heat scenario; re-run the 5-day kill; collapse to one heat curve.
