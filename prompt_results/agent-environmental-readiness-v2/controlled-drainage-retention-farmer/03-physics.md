# Stage 3 — Physics

Question: do `effectiveDrainageCoefficientMmPerDay` and `tileDrainageForSoilWater` change the daily water balance on the very next tick?

## What works

- **source-verified** `effectiveDrainageCoefficientMmPerDay(field)` = design coefficient × condition × blowout (0.15 if blown) × outlet (0.25 if blocked) × control (`1 − retention`) × assetServiceFactor, so every management factor is in one place.
- **source-verified** `tileDrainageForSoilWater({field, waterMm, fieldCapacityMm, drainageRetentionFactor, hours})` raises the ponding threshold to `fieldCapacity × (1 − retention)` before draining the excess at the effective coefficient; the agronomy field-weather settlement (`agronomy-field-weather.ts:304-320`) supplies `controlledDrainageRetention(...)` and feeds the result to `updateSoilWithFlux`, the sole writer of tile drainage to soil water.
- **source-verified** `dailyTileDrainageMm` caps drainage at the design capacity and the available excess, so retention cannot drain more than exists.

## Gaps

- Retention is applied twice to the same water in one path? `tileDrainageForSoilWater` uses retention for the threshold, and `effectiveDrainageCoefficientMmPerDay` uses it again (through `outletControlFactor`) to derate capacity - that is physically coherent (hold more, drain slower) but means the marginal effect of one more day of retention is the product of two curves, which is not documented.
- `assetServiceFactor` comes from failed ditch/culvert/lane/entrance assets; a failed outlet structure is not separately modelled.

## Fix

- Document the double application as intentional (threshold + rate) and publish the combined effective retention in the status read.
