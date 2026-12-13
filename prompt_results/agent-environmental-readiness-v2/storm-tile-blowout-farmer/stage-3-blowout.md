# Stage 3 - Blowout: does a blowout actually reduce drainage capacity?

## What works (source-verified)

- `applyTileBlowout` sets `tileBlowout: true`, clears a blocked outlet, multiplies
  `tileCondition` by 0.6 and `waterwayCondition` by 0.7 (floored at 0.2), and returns the repair
  bill `acres * installCostCentsPerAcre * 0.08`
  (`src/farmbench/engine/tile-drainage.ts#applyTileBlowout`,
  `#tileBlowoutRepairCostCents`).
- Capacity loss is real and published: `effectiveDrainageCoefficientMmPerDay` applies a 0.15
  blowout factor (and 0.25 for a blocked outlet) to the design coefficient
  (`src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`). Downstream,
  `tileDrainageForSoilWater` is the sole writer of tile drainage into soil water, so a blowout
  raises WFPS/ponding and cuts the waterlogging relief and trafficability gain
  (`#drainedWaterloggingFactor`, `#drainageTrafficabilityGain`, `#tileReopensField`).
- A blowout emits one `TILE_BLOWOUT` notice and queues a real `construct`/`repair_tile` work order
  through `planOperation` + `createWorkOrder` with the priced `repairCostCents`
  (`src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`).
- Re-rolling is suppressed while a repair order is pending (`repairPending`).

## What is broken or missing

- The queued order is a proposal with no machine bound; unless the agent activates it (or uses
  the direct tool) it never runs, and the field stays at 15% capacity with no further blowout
  rolls (which is fine physically, but the order can sit forever).
- The blowout's waterway damage is economically inert because `waterwayFraction` is always 0
  (Stage 1) and no action restores `waterwayCondition` (Stage 4).
- The blowout roll can fire on any phase, so the "nightly" wiring claim is only true in the sense
  that the agronomy system runs at Night among other ticks (Stage 5).

## How to fix

1. Auto-activate the repair order (or bind resources) when queued, or surface a clear
   `activate_work_order` enabling hint on the `TILE_BLOWOUT` notice.
2. Make the waterway real (configure fraction, restore on repair).
3. Gate the roll to Night (Stage 2).
