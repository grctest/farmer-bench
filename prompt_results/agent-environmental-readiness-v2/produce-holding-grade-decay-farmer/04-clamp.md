# Stage 4 — Clamp

Question: does a cool, humid clamp reduce the multiplier enough to preserve a premium grade?

## What works

- **source-verified** `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` maps `protected`/`warm`/`wet`/`frozen` to multipliers 1/1.8/2.4/3 and is applied to root-lot monthly rot in `advanceStoredCropQuality` (line 1485), so a protected clamp really preserves roots longer.
- **source-verified** `protect_clamp` and `store_root_crop` set the clamp condition as paid/validated state, and `rootCellarConditionMultiplier` prices warm/cold/dry holding from recorded temperature/RH.
- **source-verified** for produce lots, `produceHoldingLoss` prices the temperature/RH band directly (chill below the band, heat above, dry/wet humidity), so a cool humid hold reduces the multiplier.

## Gaps

- Produce lots do not use `clampCondition` at all; the two paths (root clamp vs. produce temp/RH) are different authorities for a similar idea, and a produce lot held in a "protected" clamp gets no benefit unless the temperature/RH fields were stamped.
- `quality.holdingTempC`/`holdingRhPct` are stamped at harvest from the cooling record, not updated by the daily weather; a warm spell while holding does not raise the lot temperature.
- The pumpkin chilling injury adds loss for *too cold* holding, so "cooler is better" is not monotone - the optimum is a band the agent cannot see.

## Fix

- Persist the holding structure's daily setpoint (or outdoor temperature when unstored) onto the lot each Night, and publish the optimal band per crop in the storage readout.
