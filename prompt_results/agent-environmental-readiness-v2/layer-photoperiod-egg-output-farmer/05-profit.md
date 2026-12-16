# Stage 5 — Profit

Question: does a fixed-seed season show a real revenue difference between maintained and short-day lighting, with molt correctly suppressing output?

## What works

- **source-verified** the lay multiplier directly scales nightly egg units, and egg lots sell at the catalog product price, so 14 h vs 10 h is a large, monotone revenue difference on the same flock; molt suppression is exact (phase gate).
- **source-verified** the flock's feed and housing costs do not change with light, so the revenue difference is nearly a profit difference.

## Gaps

- **committed-artifact** no paired lens exists; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares a
  14 h flock with a 10 h flock. The prompt notes no paired lens.
- Because lighting is free, the comparison cannot show an optimal light level - more is always weakly better until 14 h.
- Molt economics (2,500c reset) versus its output suppression is unmeasured.
- A fixed seed's flock age drives the age factor, which the lens would not control.

## Fix

- Add `layer_long_day`/`layer_short_day` and `layer_molted`/`layer_not_molted` lens pairs with a NAV metric, and price light so the optimum is not trivial.
