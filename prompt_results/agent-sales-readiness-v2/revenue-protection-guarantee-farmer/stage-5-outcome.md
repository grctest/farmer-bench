# Stage 5 - Outcome

- Status: **works**, with a Medium yield-basis finding.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `insurance-engine.ts#indemnityCents` (361), `#indemnityCentsFromPolicy` (371), `insurance-night.ts:268-360`.

## What works

On day-365 settlement the Night pass computes `indemnity = max(0, aph × coverage - actualYield) × price × insuredAcres`, gates it on the claim workflow, and posts one balanced `cash` debit / `other_income` credit, stamping `settledCents` and `settledYear`. A missed deadline, void coverage or duplicate notice pays nothing. The value is state-derived and reaches cash once.

## What is broken

`indemnityCentsFromPolicy` computes actual yield as `harvestedBu / (harvestedAcres + standingAcres)`: every field still standing at settlement contributes acres with no bushels, so leaving a healthy crop unharvested depresses actual yield and raises the indemnity without a recorded loss finding. The adjuster hold is time-based, so this can be claimed and paid.

## Fix

Compute actual yield from harvested acres only (or require a persisted loss record per unharvested acre) before pricing the shortfall.
