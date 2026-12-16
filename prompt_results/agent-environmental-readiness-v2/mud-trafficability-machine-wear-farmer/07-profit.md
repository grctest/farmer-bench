# Stage 7 — Profit

Question: does a fixed-seed year punish pushing through mud and reward patience?

## What works

- **source-verified** the mechanics price both sides: waiting costs nothing but calendar risk; forcing pays fuel and wear and raises breakdown odds. A fixed seed therefore does produce a real cost difference.
- **source-verified** trafficability has non-zero blocked days in the shipped profiles (mostly freeze-driven), so the decision is reachable in a 365-day run.

## Gaps

- **committed-artifact** the prompt notes a 1-day condition proxy; **source-verified** no
  lens in `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  pairs "wait for fit" vs "force the pass". The net profit direction is unproven.
- Because the wet threshold is rarely reached, a seed may never present a mud decision; a
  lens would need a saturated opening transform.

## Fix

- Add a `traffic_wait`/`traffic_force` lens with a saturated-soil opening transform, a
  multi-day horizon and a NAV metric; publish fuel, wear and yield deltas.
