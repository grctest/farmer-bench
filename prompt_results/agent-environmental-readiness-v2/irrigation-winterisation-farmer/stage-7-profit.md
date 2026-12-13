# Stage 7 - Profit: does a fixed-seed year reward close-out and punish neglect?

## What works (source-verified)

- The arithmetic strongly favours close-out before the deadline: 6,000c for winterisation versus
  a 65,000c bill plus 21 days of irrigation outage (or another 65,000c to repair immediately)
  (`WINTERISATION_COST_CENTS`, `BURST_PIPE_REPAIR_COST_CENTS`).
- Both sides settle through the ledger, so the difference is real cash, and the outage gate is
  physically enforced on irrigation.
- A paired environmental lens is registered for this prompt
  (`soilLens('irrigation-winterisation-farmer', 'soil.waterMm + N', ...)`,
  `src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## What is broken or missing

- **The paired lens prices soil water/N, not the winterisation decision.** Nothing compares
  "winterise" vs "neglect" on the same seed, so the profit claim is not evidenced by the
  counterfactual machinery that exists.
- **After one burst the incentive collapses.** The once-per-year notice and charge mean a
  repaired-but-unwinterised field cannot burst again that year (Stage 4/6), so "repair and skip"
  dominates "winterise" once a freeze has passed.
- **The fee can be paid without the service** (Stage 3), so the careful arm can pay 6,000c and
  still burst if the work order is cancelled.
- Flat costs (6,000/65,000) make the economics identical for a 20-acre drip system and a
  500-acre pivot, so calibration across farm sizes is absent.

## How to fix

1. Add a paired driver/test: same seed, winterise-at-day-250 vs neglect; assert terminal NAV and
   cash favour winterising and that a burst in the neglect arm is posted.
2. Remove the post-repair immunity so neglect stays exposed (Stage 4).
3. Post the fee at completion so paid implies done (Stage 3).
4. Scale both costs by system size/type.
