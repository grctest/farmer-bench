# Stage 6 — Harvest settlement

## What the agent needs

Heat and shatter factors must flow into real harvested bushels and revenue.

## What works

- `floweringHeatFactor` enters `dailyQualityProduct` (`agronomy.ts:1497`), and `biologicalYield` multiplies it (`yield.ts:28-33`); heat-killed stands settle at ~0 (`agronomy.ts:1399-1412`). [source-verified]
- `shatterLossFactor` is applied in the harvest path (`crop-completion-harvest.ts:537`) before lot minting and revenue. [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Yield and harvest`, `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`. [source-verified]

## What is broken or missing

- **F-06 (Medium):** harvest reports record quantities/quality but not the heat/shatter factor breakdown, so an auditing agent cannot attribute a yield change to either mechanism. [source-verified]

## How to fix

Publish `floweringHeatFactor`, `shatterLossFactor` and `daysDelayed` in the harvest report pre- and post-settlement.

## Renewal (current source)

Stage is functional: heat enters `dailyQualityProduct` (`agronomy.ts`) and `shatterLossFactor` is applied before lot minting (`crop-completion-harvest.ts:537`). The remaining gap is attribution — no heat/shatter factor breakdown in the harvest report (F4).
