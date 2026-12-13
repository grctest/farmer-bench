# Stage 6 - Rainfast: does post-spray rain revoke efficacy and force rework?

## What works (source-verified)

- `rainfastMet(hoursSinceRain, requiredHours)` is a real comparison, and the label gate refuses a
  spray with the `RAINFAST` reason when recent rain has not dried long enough
  (`src/farmbench/engine/application-constraints.ts#rainfastMet`,
  `#checkApplicationLabel`).
- Application conditions are assembled from geometry and field state
  (`applicationConditionsFromGeometry`), and the refusal reason is part of the canonical label
  reason set.

## What is broken or missing

- **No post-spray washoff.** `rainfastMet` is only consulted before the spray (label check at
  order time and in the work-order label checks). Once the product is applied, rain does not
  revoke efficacy, force rework, or trigger a re-spray - so the rainfast interval is a pre-spray
  gate only, not the post-spray physics the stage asks about.
- `hoursSinceRain` is a caller/condition input at order time; the actual rain after the application
  is not tracked against the label's rainfast hours.
- There is no observation of "rainfast window remaining" for a just-sprayed field.

## How to fix

1. Persist the application time and label rainfast hours on the spray record, and at Night check
   rain since application; if the window was not met, debit efficacy and emit a rework notice
   with the enabling tool (re-spray).
2. Publish the remaining rainfast window in the field status.
3. Price the rework (product + labour) rather than silently keeping full efficacy.
