# Stage 5 — Outcome

Question: does a fixed-seed year show a real feed, cash or loss delta, and are forged moisture labels rejected?

## What works

- **source-verified** the outcome is real: a baled lot feeds livestock at its quality, sells at forage price, or burns (Night loss), and the forage enterprise carries a per-crop budget. On a fixed seed, a rained-on windrow yields a lower-quality lot than a dry-cured one.
- **source-verified** forged moisture labels have no live path in the windrow model: moisture lives on the engine windrow record, which is written by the cut and Night cure, not by the bale caller.
- **source-verified** the forage path is optional, so a run without the seam is byte-identical (comparability preserved).

## Gaps

- **committed-artifact** the prompt notes no forage counterfactual; **source-verified** no lens
  in `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` prices
  "bale dry" vs "bale wet" or "cut now" vs "wait". The feed/cash delta is inferred, not
  published.
- A fixed seed's rain pattern decides the outcome; one seed proves little.
- The combustion cap means a worst-case wet bale loses only the cap, which may be less than the drying cost it avoided.

## Fix

- Add a `hay_dry_cured`/`hay_rained_on` lens with a forced rain night, a multi-day horizon and a NAV/feed metric; publish quality, feed and burn deltas.
