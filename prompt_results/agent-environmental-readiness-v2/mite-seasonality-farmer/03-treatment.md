# Stage 3 - Treatment

## What works (source-verified)

- `manage_bees treat` is routed through `manageBeesTreat`: it validates the colony, refuses treatment when one is active or a withdrawal is running, charges the product/lot and sets `miteTreatment` for `mite_treatment_days` using catalog efficacy (`mite_immediate_efficacy`, `mite_cumulative_efficacy`).
- A withdrawal period (`mite_post_treatment_withdrawal_days`) blocks honey sale through the food-safety hold, and the treatment guard read advises before/after.
- Mite knockdown reduces health damage and winter loss.

## Gaps for an agent

- **Growth is added on top of the knockdown in the same tick**: `updateColony` applies `miteGrowth` as an input while the treatment's knockdown is applied separately, so the net reduction is less than the published efficacy (Medium - the prompt's caveat).
- The expected post-treatment mite level is not shown before buying, so the agent cannot compare products (Low).

## Fix

Apply the knockdown to the post-growth mite level (or skip growth on a treatment tick) so the realized efficacy matches the catalog value, and publish `expectedMiteAfterTreatment`.

## Verdict

**Reachable and functional**: treatment reduces mites and imposes a withdrawal.
