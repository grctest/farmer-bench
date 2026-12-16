# Stage 5 — Profit

Question: does a fixed-seed rain night show a real bushel loss versus a covered and promptly
binned counterfactual?

## What works

- **source-verified** the staged loss is real in quantity, value, grade and NAV (roughly 0.29%/night for an uncovered staged lot: `1 − 0.999 × 1.5 × 1.4`), versus near-zero once stored in a prepared bin - so the counterfactual difference is large.
- **source-verified** a sale later prices the reduced lot through the shared outlet path, so the loss reaches cash once.

## Gaps

- **committed-artifact** no paired lens exists; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares
  "staged overnight" with "binned immediately". The prompt's counterfactual is asserted, not measured.
- Because there is no cover state, the "covered" arm cannot be expressed in the current engine; a lens could only compare staged vs. binned.
- The rain night is not special: the loss rate ignores weather, so any night demonstrates the same delta.

## Fix

- Add a `grain_staged`/`grain_binned` lens with a harvested opening lot, a multi-day horizon and a NAV metric; once a cover state exists, add a `grain_covered` arm.
