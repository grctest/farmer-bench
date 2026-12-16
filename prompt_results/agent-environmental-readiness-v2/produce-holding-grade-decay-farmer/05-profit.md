# Stage 5 — Profit

Question: does the decayed grade settle at a lower price through every outlet, with a fixed-seed clamp counterfactual?

## What works

- **source-verified** the decayed lot value and grade are the persisted lot that every outlet prices through `settledLotPriceCents`/`effectiveGradeForLot`, so a rotted produce lot settles lower once.
- **source-verified** the incremental `keep` accounting means the same loss is not charged twice across Nights, and the sale pays the remaining value.
- **source-verified** protecting a lot (cooler/clamp) costs cash, so both arms of a comparison exist.

## Gaps

- **committed-artifact** no paired lens is published; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares a
  clamped vs unclamped produce lot. The prompt notes no paired lens exists.
- Weather does not reach the held lot, so a "cool season" seed does not by itself preserve produce; only the structure setpoints do.
- Without a quantity shrink, a fully rotted lot still has volume and can be sold cheap rather than disposed, which weakens the loss signal.

## Fix

- Add a `produce_clamped`/`produce_unclamped` lens with a harvested opening lot, a multi-week horizon and a NAV metric; publish value, grade and final sale deltas.
