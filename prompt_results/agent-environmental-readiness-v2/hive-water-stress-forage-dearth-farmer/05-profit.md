# Stage 5 — Profit

Question: does a fixed-seed hot dry period show a real honey and colony-health loss versus a watered counterfactual?

## What works

- **source-verified** the stress reduces honey gain by half and health by 0.5/tick (2/day) whenever the reserve is empty, and the honey lot's value and colony survival read that health - so a watered colony genuinely out-produces a thirsty one over a hot dry stretch.
- **source-verified** the refill is cheap (2 cents/L, ≤ 300 L) relative to a colony's value, so the trade-off is real and the watered arm should win.
- **source-verified** `colonyWaterHaulCostCents` bounds the per-call litres, so the comparison is affordable in a normal run.

## Gaps

- **committed-artifact** no paired lens exists; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares a
  watered apiary with a dry one. The prompt's counterfactual is asserted, not measured.
- The default 4 L reserve means a colony needs a refill only every four ticks; on a mild seed the dry and watered arms may be identical.
- The honey value also depends on grade (moisture/purity), which the water stress does not touch - only quantity is affected.

## Fix

- Add a `apiary_watered`/`apiary_dry` lens with a hot dry opening (drought armed, water at zero), a multi-week horizon and a NAV metric; publish honey kg, colony health and haul cost deltas.
