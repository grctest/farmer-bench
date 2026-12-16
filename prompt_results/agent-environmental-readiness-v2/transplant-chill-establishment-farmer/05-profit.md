# Stage 5 — Profit

Question: does a fixed-seed cold night show a real yield and cash loss versus a warm counterfactual?

## What works

- **source-verified** the chill reduces the establishment bonus (up to 10% of the profile bonus lost at ≤0 °C) and health, which flows into population/quality and then yield and grade, so the loss reaches NAV and cash at sale.
- **source-verified** the batch itself cost money to raise, so a chilled hand-off wastes part of a paid asset while the warm one does not.

## Gaps

- **committed-artifact** no paired lens exists; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares a
  cold-night transplant with a warm-night one. The yield and cash loss is inferred.
- The maximum loss is small (bonus capped at 5% and only 10% of it lost in the worst cold), so the profit signal may be tiny compared with weather noise.
- A fixed seed's night minimum decides it; a lens must force both arms.

## Fix

- Add a `transplant_cold_night`/`transplant_warm_night` lens with a fixed opening nursery batch, a multi-week horizon and a NAV metric; publish bonus, population and yield deltas.
