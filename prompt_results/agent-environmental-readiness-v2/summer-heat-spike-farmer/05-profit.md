# Stage 5 — Profit

Question: does a fixed-seed spike year settle a real loss versus a counterfactual seed without the spike?

## What works

- **source-verified** the spike reaches three settled paths at once - flowering yield, livestock heat loss/value, and worker injury probability - so on a spiked seed the year is measurably worse than on a non-spiked one with the same base weather.
- **source-verified** the draw is deterministic per seed/day, so a paired seed comparison is reproducible.

## Gaps

- **committed-artifact** no paired lens is published; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` isolates a
  heat-spike arm. The loss is inferred from the paths, not measured.
- There is no run-config toggle to force or suppress a spike (the prompt's caveat), so a controlled comparison would need an opening-state weather transform or a forced event.
- A 5% daily probability over 90 summer days makes a spike almost certain somewhere in the summer (about 99%), so "spike vs no spike" is really "which days", not "whether" - a single-seed comparison is noisy.
- No heat-safety alert means the agent's decisions (rest, shade) are not prompted by the event.

## Fix

- Add a `heat_spike`/`no_heat_spike` lens pair by transforming the opening state or by exposing a run-config toggle that zeroes `HEAT_SPIKE_PROBABILITY`; publish crop yield, livestock value and injury deltas, and regenerate the reference artifact.
