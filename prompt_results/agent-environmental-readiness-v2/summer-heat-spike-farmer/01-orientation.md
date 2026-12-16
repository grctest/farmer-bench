# Stage 1 — Orientation

Question: does the climate readout disclose the probability and band of a spike before the hot day?

## What works

- **source-verified** `observe-views.ts` publishes a `spikeProbabilityBand` `{probabilityPct, minUpliftC, maxUpliftC}` on the weather/climate view (lines 650, 1059, 2325), so the agent sees a band.
- **source-verified** `get_climate` exposes the active regime, and the weather slice shows today's tMax/tMin.
- **source-verified** the engine constants are exported (`HEAT_SPIKE_PROBABILITY` 0.05, `HEAT_SPIKE_MIN_UPLIFT_C` 5, `HEAT_SPIKE_MAX_UPLIFT_C` 9).

## Gaps

- **source-verified** `observe-views.ts` re-declares the three values as its own literals (`HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT = 5`, `..._MIN_UPLIFT_C = 5`, `..._MAX_UPLIFT_C = 9`) instead of importing the engine constants, so a future engine change would leave the published band lying. The prompt's caveat is confirmed.
- The band is published even outside June-Aug, when the spike cannot occur.
- The uplift is drawn per day, so the agent cannot know whether today is spiked (only the temperature).

## Fix

- `src/farmbench/engine/observe-views.ts`: import and re-export the engine constants instead of literals, and mark the band inactive outside the spike months.
