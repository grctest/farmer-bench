# Stage 5: Interaction with the enterprise

Entity `compost`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| N reaches soil | `amendmentNitrogenCreditPerTick` is added to the soil pool in the agronomy tick ([[../../../src/farmbench/engine/agronomy.ts]]:1363-1374; [[../../../src/farmbench/engine/crop-nutrients.ts]]:42-59). | source-verified |
| Uptake reaches quality | `amendmentUptakeFactor` multiplies physical quality (agronomy.ts:1762; [[../../../src/farmbench/engine/soil-amendments.ts]]:478-491). | source-verified |
| Water reaches quality | `amendmentWaterFactor` scales water quality (agronomy.ts:2008; soil-amendments.ts:494-505). | source-verified |
| Persisted truth | All three read the persisted `field.amendments` record and the clock, not the tool's claimed effect (soil-amendments.ts:478-519). | source-verified |

## Trace

- Application writes the record (soil-amendments.ts:355).
- Agronomy reads it each tick and folds N into soil, uptake into quality, water into water quality.
- Quality multiplies the stand quality used at harvest (agronomy.ts:1750-1771).

## Stage verdict

**Pass.** The effect reaches quality and the soil pool from persisted state.
