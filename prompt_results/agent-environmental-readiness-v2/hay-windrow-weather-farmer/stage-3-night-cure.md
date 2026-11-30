# Stage 3 — Night cure

Question: does the Night pass dry windrows on the forage stream and charge spoilage independently?

## Design intent

`lat.md/weather.md#Daily weather` and `lat.md/crops.md#Forage enterprise` define nightly curing under rain and heat.

## What works (source-verified)

- `forage.ts#advanceForageNight:408` runs the Night cure, applying seeded rain/heat to windrow moisture and charging storage spoilage on a separate stream; it is wired from the `labor-system.ts` Night passes (prior wiring, source-reverified). `#advanceCuring` uses weather rather than caller labels.

## What is broken / missing for an AI agent

- No Night-cure defect remains — drying and spoilage are real, separate mutations. The combustion consequence is capped and settled, but its magnitude is not forecast in status (finding 5).

## How to fix

Expose `expectedNightlyCombustionLossKg` so the agent can decide whether to bale before a wet night.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: advanceForageNight (:409) dries windrows and charges spoilage on real Night ticks.
