# Stage 5 — Profit

Question: does the sample dockage reach cash once, and does a cool dry bin show a real counterfactual advantage?

## What works

- **source-verified** the sample grade prices through the canonical discount table at settlement once per ticket (the elevator ticket id is the idempotency key), and `computeNav` values the stored lot at the same grade, so the dockage is consistent between sale and mark.
- **source-verified** drying/aeration really lower moisture and the index (`dryGrainLot`, `aerateGrainLot`), so a cool dry bin is physically different from a warm wet one.

## Gaps

- **committed-artifact** no paired lens is published; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares a
  warm wet holding arm with a dried/aerated arm. The counterfactual advantage is inferred.
- The DON floor comes from the field, not the bin, so drying cannot clear a high-DON lot; a "cool dry bin" only removes the storage component.
- The sample dockage is applied to the lot price but not to any forward contract already priced on that lot (contract settlement uses its own price path).

## Fix

- Add a `grain_dried`/`grain_warm_held` lens with a damp opening lot and a NAV metric; publish the index, grade and dockage deltas.
