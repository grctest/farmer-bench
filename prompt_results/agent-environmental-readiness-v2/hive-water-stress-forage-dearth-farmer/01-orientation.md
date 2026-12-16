# Stage 1 — Orientation

Question: does the apiary readout expose colony water reserve, dearth floor and the next enabling water action?

## What works

- **source-verified** `colonyWaterObservation(colony)` publishes `waterL` and `waterStressed` (reserve below one tick's draw), and `get_apiary_quality` includes them in each colony row (the interface augmentation at `bees.ts:153-158`).
- **source-verified** the apiary desk in the web client has a hive water readout (`apiary-plan.ts`), and the `manage_bees` action `water` is registered with `colonyWaterHaulCostCents` as its price helper.
- **source-verified** `forageIndex` (apiary-quality) exposes the bloom/weather forage read, and a drought raises dearth (severity ≥ 0.6).

## Gaps

- The reserve is shown in litres but the tank maximum (`maxWaterL`) and the litres needed to fill it are not on the readout, so an agent cannot tell how much to haul.
- `waterStressed` is a boolean at one tick's draw; there is no projected days-of-water.

## Fix

- `src/farmbench/engine/bees.ts#colonyWaterObservation`: add `maxWaterL`, `daysOfWater` and `haulsToFull` so the refill quantity is discoverable.
