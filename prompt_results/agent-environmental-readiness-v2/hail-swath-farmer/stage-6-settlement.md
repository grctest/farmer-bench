# Stage 6 — Settlement

## What the agent needs

Field-specific hail losses must flow into harvested bushels, revenue and any claims.

## What works

- `hailDamageFactor` enters `physicalQualityRaw` per field (`agronomy.ts:1223-1244`), which flows to `biologicalYield` (`yield.ts:28-33`) and lot revenue; failed stands settle at ~0. [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Yield and harvest`, `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`. [source-verified]

## What is broken or missing

- With no hail on the default seed and a 0.3 background floor on clean fields, the field-specific spread is muted in a standard year. [runtime-probed][source-verified]
- H-07: no hail breakdown in the harvest report. [source-verified]

## How to fix

Assert an armed-hail year produces different harvested bushels for inside vs outside fields; publish the hail factor in settlement.

## Renewal (current source)

Stage is functionally wired: field-specific `hailDamageFactor` enters `physicalQualityRaw` (`agronomy.ts:1223-1244`) and `biologicalYield` (`yield.ts:28-33`). The inside-vs-outside spread is muted by the 0.3 background floor (F1) and no hail breakdown is published (F5).
