# Stage 4 — Weighting change

Does changing a standing band actually change the advice weighting, not just the displayed text?

## What works

- Advice from a real source is weighted by published source properties: `adviceObservation` (`src/farmbench/engine/info-network.ts:315-354`) pulls value toward `source.bias` with noise scaled by `1 - accuracy`, and `adviceQualityMultiplier` (`info-network.ts`) folds bias/conflict scores into fidelity. **[source-verified]**

## What is broken / missing

- None of these weights is the `standingRating` band. `advisorAdvice` ignores standing entirely (02-advice-shaping.md), and `get_advice` never calls `standingRating`. A band change can only alter displayed text in `get_standing`, not any advice recommendation or its confidence. **[source-verified]**
- `get_info_network` does not call `advisorAdvice` at all (`observe.ts:1438-1442`), so it cannot reflect a weighting change. **[source-verified]**
- No runtime standing-variation probe was executed (`bun` unavailable). **[environment-verified]**

## Fix

Thread `standingRating(...).standing` into both `advisorAdvice` and the source-shaped path (`adviceQualityMultiplier`), and publish the applied multiplier in the advice payload so a verifier can observe the change.
