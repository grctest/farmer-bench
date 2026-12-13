# Stage 7 - Profit: is a fixed-seed 365-day year made consequential by drainage repairs?

## What works (source-verified)

- The repair decision has real stakes: a blown tile cuts effective drainage to 15%, which raises
  WFPS and ponding, cuts waterlogging relief and trafficability, and drives denitrification and
  leaching through the soil-water path. The repair bill is 8% of the installed tile value per
  field (for a 120-acre field at the 95,000c/acre default, 912,000 cents) - large enough to matter
  against the yield drag it removes.
- Annual maintenance is charged, and the sediment debit is real (Stage 6).
- A flood/drainage scenario exists for fixed seeds (`flood-response-year`), and the paired lens
  for this prompt prices machine/soil counterfactuals
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## What is broken or missing

- **The paired lens is a proxy.** The counterfactual for `storm-tile-blowout-farmer` compares
  soil N/P/K (fertile vs depleted), not drainage capacity or repair economics. Nothing exercises
  "repair promptly" vs "ignore the blowout" on the same seed, so the profit claim is not
  evidenced.
- **Uncalibrated hazard treadmill.** A per-day application of a per-season probability means
  blowouts recur far more often than the documented curve implies; the repair cost stream is
  therefore uncalibrated (Stage 2).
- **Repair can over-earn.** The free condition restoration (Stage 4) and the labour-free direct
  path make the repair more profitable than a real operation would be, while the double-post risk
  makes it less predictable.
- **Waterway economics are inert.** With fraction 0, no waterway maintenance is ever paid and no
  erosion is prevented, so the "drainage-aware" edge is only tile-deep (Stage 1/6).

## How to fix

1. Add a paired driver/test: same seed, one arm repairs at first notice, one ignores; assert
   terminal NAV and cash favour the repairing arm and the difference is within the published costs.
2. Calibrate the blowout cadence and publish the daily hazard (Stage 2).
3. Fix the repair cash key, condition restoration and labour price (Stage 4).
4. Make waterways configurable, maintainable and repairable so sediment prevention is a real lever
   (Stage 1/4/6).
