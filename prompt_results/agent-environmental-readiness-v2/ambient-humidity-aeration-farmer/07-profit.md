# Stage 7 — Profit

Question: does a fixed-seed year reward weather-aware aeration, or is grain moisture cosmetic?

## What works

- **source-verified** moisture is not cosmetic: it moves lot quantity/value, spoilage clocks and sale grade, and aeration costs real fan cash while drying costs fuel. Weather genuinely changes the equilibrium, so the decision has a season-dependent payoff.

## Gaps

- **committed-artifact** the prompt notes no paired lens; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares
  aerated vs. un-aerated grain. Whether aeration pays on a given seed is unproven.
- Aeration can *lose* money on a humid seed (rewetting plus fan cost), and nothing in a one-day proxy would reveal that.
- The unreachable heat-damage path means the "avoid dockage" half of the persona cannot be exercised at all.

## Fix

- Add a `grain_aerated`/`grain_not_aerated` lens over a multi-week window with a NAV metric and publish moisture, value and fan-cost deltas; wire the dryer setpoint so the heat-damage arm is reachable.
