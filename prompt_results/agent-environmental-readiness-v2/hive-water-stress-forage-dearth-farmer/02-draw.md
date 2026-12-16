# Stage 2 — Draw

Question: does `consumeColonyWater` debit the documented litres per tick from persisted colony state?

## What works

- **source-verified** `consumeColonyWater(colony)` draws `min(max(0, reserve), COLONY_WATER_L_PER_TICK)` where the reserve is `waterL ?? COLONY_WATER_DEFAULT_L` (4 L), returning the remaining litres, a nectar factor, health loss and a stressed flag. It is called in the colony tick (`bees.ts:1302`) and the result is folded into the colony's health and honey gain.
- **source-verified** the draw is per tick (four per day), so 4 L/day by default, and the reserve persists on the colony record.
- **source-verified** a colony whose water was never recorded gets a 4-litre implicit reserve rather than failing.

## Gaps

- **source-verified** the draw is a flat 1 L/tick: it ignores temperature, drought severity and colony population (a 60,000-bee colony drinks far more than a 5,000-bee one, and a hot day more than a cool one). The prompt's "[Medium-High]" caveat is confirmed.
- The implicit 4 L reserve means a colony with no recorded water is silently half-full rather than unknown.

## Fix

- `src/farmbench/engine/bees.ts#consumeColonyWater`: scale by `population / base` and by a heat/drought factor from the day's weather, and record the reserve explicitly at establishment instead of defaulting.
