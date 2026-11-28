# Stage 6 — Harvest settlement

**Verdict: Functional settlement, weak attribution.**

## Design intent

`lat.md/crops.md#Yield and harvest` expects the water-stress yield factor to flow into harvested bushels and revenue.

## Traced caller chain

`etWaterQualityFactor` → `fieldPestQuality` → lot value → cash/NAV at `crop-completion.ts`.

## What works (evidence)

- [source-verified] The ET-deficit factor multiplies realized lot quality/value at settlement.

## What is broken or missing for an AI agent (evidence)

- [source-verified] No numeric `etDeficitFactor`/Ky in the harvest-report breakdown; advisory `waterStressFactor` is the only published number.

## How to fix

- Publish the numeric applied factor in the harvest report and observation.
