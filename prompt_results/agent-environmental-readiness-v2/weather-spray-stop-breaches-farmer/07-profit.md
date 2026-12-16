# Stage 7 — Profit

Question: does a fixed-seed year reward obeying stops and punish breaches?

## What works

- **source-verified** a breach costs real rebook hours, files a violation and can dock neighbour standing; obeying the stop keeps those costs at zero but may lose the application window, so the trade-off is genuine. On a fixed seed, the difference between a strict and a lax policy is measurable in cash and standing.

## Gaps

- **committed-artifact** the prompt notes no paired lens; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares
  "stop on rule" vs "continue". The direction is inferred from constants, not measured.
- The flat 2-hour penalty means continuing is often cheaper than stopping (which loses the pass), so the mechanic may actually reward breaching; without a lens this is unknown.
- Rainfast is one-sided (no post-spray washoff), so the cost of spraying before rain is understated.

## Fix

- Add a `spray_stop_obey`/`spray_stop_continue` lens with a forced windy/rainy day, a multi-day horizon and a NAV metric; publish the stop cost, complaint standing and drift fallout.
