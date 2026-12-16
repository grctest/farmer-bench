# Stage 4 - Anthesis heat

## What works (source-verified)

- `FLOWERING_HEAT_RULES` publishes per-crop thresholds, graded loss and kill thresholds at the flowering stage, and `floweringHeatYieldFactor`/`evaluateCropKillGates` apply them to the crop stand (see the flowering-heat audit).
- The heat-dome extreme can raise tMax by 5-9 C, and the flowering kill gate requires `floweringHeatMinimumHotDays()` consecutive hot days.
- The pollination path prices crop benefit with `pollinationFactor` and forage weather with `forageWeatherFactor` (`canonicalPollinationFactor`).

## Gaps for an agent

- **Anthesis heat never reaches the bees.** Heat at flowering reduces the crop stand's grain set/kills it, but the colony, honey gain and pollination settlement read no heat term: `pollinationFactor` (bees.ts) reads hives, spray-at-bloom and sensitivity, not temperature kill. The agent cannot see that a hot bloom destroyed the nectar source (High - the prompt's caveat).
- The heat-dome arm rarely fires (see the heat-dome audit), so extreme heat at bloom is doubly rare.

## Fix

Pass the stand's flowering-heat factor (or a bloom-heat multiplier) into `canonicalPollinationFactor` and the colony's bloom multiplier, so a blasted bloom reduces pollination service and, where the crop is killed, marks the nectar source failed.

## Verdict

**Live for crops, absent for bees.**
