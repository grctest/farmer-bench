# Stage 2 - Risk score: does hot humid grain raise a real, actionable score?

## What works (source-verified)

- `binDustFireRisk` returns a bounded 0-100 score: the shared mycotoxin curve
  (`mycotoxinRiskIndex(moisturePct, grainTemperatureC, wetHoldingHours, profile)`) multiplied by a
  humidity factor (1.15 at >=70% RH, 0.9 below 40%) (`src/farmbench/engine/bin-entry.ts#binDustFireRisk`).
- `mycotoxinRiskIndex` is monotone in moisture above 14%, temperature above 10C and storage hours,
  is catalog-profile-aware (mould coefficient from safe-storage moisture/test weight) and is
  DON-adjusted (`src/farmbench/engine/drying.ts#mycotoxinRiskIndex`,
  `#mycotoxinCoefficientForProfile`, `#mycotoxinRiskContextForLot`).
- The score is actionable: it selects advisory (>40) and loss (>60) in the status read and drives
  the real loss in `recordBinEntry`. Worked reachability: 20% moisture, 30C, 24 wet hours,
  coefficient 0.02 -> 57.6, and 66.2 at >=70% RH, so the 60 threshold is reachable.

## What is broken or missing

- **It is a mycotoxin proxy, not a dust-explosion model.** The score is exactly the mould index
  times humidity, and the mould index is zero whenever `wetHoldingHours` is 0 or moisture is at
  or below 14%. Bone-dry grain with a heavy dust load scores 0, so the classic dry-grain dust
  explosion is unrepresentable. Risk can only rise for lots already carrying a wet-holding clock.
- The humidity factor is a coarse three-step multiplier on the lot's stamped humidity; it does
  not use today's air after the first entry.
- The score is not used by any Night heating event (Stage 4).

## How to fix

1. Add a dust-load term driven by bin condition/handling and grain dustiness, independent of
   moisture, so dry grain can carry fire risk.
2. Refresh the lot's atmosphere from aeration/probe state each Night.
3. Publish the score components so an agent can see which term dominates.
