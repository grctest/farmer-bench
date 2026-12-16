# Stage 5 — Profit

Question: does the regraded lot settle at the lower grade through every outlet, with a fixed-seed counterfactual showing the protected lot earns more?

## What works

- **source-verified** the regraded lot carries a lower grade and reduced quantity/value, and `settledLotPriceCents`/`effectiveGradeForLot` price that same persisted lot at spot, direct, elevator and processing outlets, so the loss reaches cash once.
- **source-verified** protecting the clamp costs a bounded fee but keeps grade and quantity - on a cold fixed seed the protected lot plainly earns more per lot.

## Gaps

- **committed-artifact** the prompt notes no paired lens; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares
  protected vs unprotected root storage. The protection payoff is inferred from the per-lot arithmetic.
- The 5% nightly cap and permanent protection make the comparison seed-dependent: a mild winter may never trigger the loss, so the protection fee is pure cost.
- The exposure only runs when `active: frost`, which is a field frost gate; a sub-zero night without the gate flag does not charge root storage.

## Fix

- Add a `roots_protected`/`roots_unprotected` lens with a forced sub-zero night, a multi-week horizon and a NAV metric; publish the protection fee, quantity and grade deltas.
- Align the `active` flag with the actual minimum temperature (`tMinC < 0`) rather than a separate frost gate.
