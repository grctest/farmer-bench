# Stage 6 — Harvest settlement

## What the agent needs

The water-stress yield factor must flow into actual harvested bushels and revenue at settlement.

## What works

- Daily `waterChannel` enters the quality history (`agronomy.ts:1431-1461` telemetry `etDeficitFactor`, `waterStressKyStage`) and `biologicalYield` multiplies the accumulated daily quality product (`yield.ts:28-33`). [source-verified]
- `harvestedYield` applies harvest efficiency/delay spoilage (`yield.ts:75-85`); settlement derives lots and revenue from the biological yield. [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Yield and harvest`, `lat.md/enterprise-economics.md#Enterprise economics#Ancillary income`. [source-verified]

## What is broken or missing

- No new settlement break this pass. The remaining attribution weakness is W-06 (silent Ky fallback) and W-07 (no ET flux in observation), not the settlement multiplication itself. [source-verified]

## How to fix

Keep the single quality-product channel; publish the applied Ky and ET factor in the harvest report for attribution.

## Renewal (current source)

Stage is functional: the daily `etDeficitFactor`/`waterStressKyStage` quality channel (`agronomy.ts`) multiplies into `biologicalYield` (`yield.ts:28-33`), and the applied Ky with `kyStageFallback` is now observable. No settlement defect remains; only the dormant default-seed drought (F1) limits proof.
