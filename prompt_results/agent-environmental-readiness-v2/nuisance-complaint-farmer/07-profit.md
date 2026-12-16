# Stage 7 — Profit

Question: does a fixed-seed year reward good neighbourship and punish complaints?

## What works

- **source-verified** a complaint docks standing, standing prices local terms and the NAV bucket, and the loss is bounded but persistent (standing does not recover by itself). On a fixed seed, a complained neighbour is worse off than a clean one.

## Gaps

- **committed-artifact** the prompt notes a fixed 7-day dedup; combined with a ±5% price band, several complaints may barely move the year's NAV. Whether neighbourship is profitable is not measured.
- **source-verified** no lens in `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` pairs a complained vs. clean neighbour. The prompt's "[Low]" caveat is confirmed.
- The standing lever is neighbour-gated only: a farm with no sensitive neighbour sees no economics from standing at all.

## Fix

- Add a `neighbour_clean`/`neighbour_complained` lens over a multi-week horizon with a NAV metric, and record the standing delta and terms multiplier in the result.
