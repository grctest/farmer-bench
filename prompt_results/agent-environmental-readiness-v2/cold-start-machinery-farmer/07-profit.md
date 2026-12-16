# Stage 7 — Profit

Question: does a fixed-seed year reward cold readiness and punish ignored freeze risk?

## What works

- **source-verified** the mechanics are priced end to end: cold risk raises breakdown
  probability, a breakdown pauses work and needs a paid repair, and cold wear lowers condition
  and resale. Over a winter that is a real NAV and cash drag.
- **source-verified** lay-up and winter diesel are real state that changes those outcomes.

## Gaps

- **committed-artifact** the prompt's note: the profit lens is a 1-day condition proxy.
  **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` pairs
  "winterized" vs "summer diesel" machinery.
- Because breakdown is a probability roll, a single fixed seed can show no failure; a one-day
  lens is especially weak evidence.
- The 8× wear ratio makes winter work expensive, but there is no way to compare "work in
  winter" vs "stay idle" over a season.

## Fix

- Add a paired `machine_winterized`/`machine_summer_diesel` lens over a multi-day horizon with
  a NAV metric, and another `work_vs_idle_winter` to show whether the wear cost exceeds the
  work value.
- Publish the per-machine condition and repair deltas in the lens result.
