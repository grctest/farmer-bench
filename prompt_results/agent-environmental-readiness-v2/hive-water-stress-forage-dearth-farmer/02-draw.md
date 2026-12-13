# Stage 2 - Draw

Does `consumeColonyWater` debit the documented litres per tick from persisted colony state?

**Verdict: YES for the debit; the demand curve is flat.**

## Source path

`src/farmbench/engine/bees.ts#consumeColonyWater` (lines 129-139):

```
const reserve = colony.waterL ?? COLONY_WATER_DEFAULT_L;   // 4 L default
const drawn = Math.min(Math.max(0, reserve), COLONY_WATER_L_PER_TICK); // 1 L
const stressed = drawn < COLONY_WATER_L_PER_TICK;
return { waterL: Math.max(0, reserve - drawn),
         nectarFactor: stressed ? 0.5 : 1,
         healthLoss: stressed ? 0.5 : 0,
         stressed };
```

The apiary tick calls it once per tick and persists `waterL: water.waterL` back into the
colony (`src/farmbench/engine/bees.ts`, lines 1304-1306). With the four-phase clock that is
4 L/day. The reserve is a real field on `ColonyState` (`waterL?: number`, line 116) and is
carried in state, not recomputed per read.

## What works

- The debit is persisted and bounded at zero; an empty reserve fails closed (stress) rather
  than going negative.
- The implicit 4 L reserve means a newly placed colony has one day of water before stress,
  which is a meaningful, if undocumented-in-tools, buffer.

## What is weak

- `COLONY_WATER_L_PER_TICK` is a constant 1 L for every colony, every weather and every
  season (line 83). A 40 C drought day draws exactly what a cool spring day draws, and a
  large colony draws no more than a small one. The lens premise is that water draw and
  dearth act *jointly*; here the draw is weather-blind (HWS-04).
- The default is applied in `consumeColonyWater` but not in the refill path or the tool
  status, which disagree (HWS-02).
- The reserve is not exposed as days remaining (`waterL / COLONY_WATER_L_PER_TICK`), so the
  agent must know the hidden constant (HWS-07).

## References

- Design intent: `lat.md/livestock.md#Apiary` (colony state, ration and water).
- Source: `src/farmbench/engine/bees.ts#COLONY_WATER_L_PER_TICK`,
  `src/farmbench/engine/bees.ts#COLONY_WATER_DEFAULT_L`.
