# Stage 5 - Outcome

Question: does the day-365 Night pass post one state-derived cash indemnity while a missed
deadline, over-reported acres or duplicate notice pays nothing?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Day-365 gate | `insuranceSettlementNight` | returns unless `clock.day === 365` | `src/farmbench/engine/finance/insurance-night.ts:140` |
| Yield measurement | same | harvested bu / planted acres from `harvestLog` + fields | `src/farmbench/engine/finance/insurance-night.ts:155` |
| Indemnity | `indemnityCentsFromPolicy` | shortfall x harvest price x insured acres | `src/farmbench/engine/insurance-engine.ts:264` |
| Zero-plant fraud | same | denies indemnity with `INSURANCE_FRAUD` | `src/farmbench/engine/finance/insurance-night.ts:169` |
| Over-insured fraud | same | denies + 25% premium fine | `src/farmbench/engine/finance/insurance-night.ts:192` |
| Missed deadline | `cropClaimReadiness` | blocked with denial notice | `src/farmbench/engine/finance/insurance-night.ts:310` |
| Cash posting | `applyEffects` post | cash debit / other_income credit | `src/farmbench/engine/finance/insurance-night.ts:345` |

## What works

- Exactly one settlement per policy year; `settledYear` is stamped in every branch.
- Over-reported insured acres are caught against planted acres (105% tolerance) and fined.
- A zero-planted policy is denied rather than paid.
- A claim without a timely, documented, adjusted notice is blocked and the denial is appealable.
- The posting is balanced and cash is refreshed from the ledger.

## What is broken or missing

- **Unharvested standing acres count as zero actual yield.** `plantedAcres` includes fields that
  still have a `cropStand`, while `harvestedBu` comes only from `harvestLog`
  (`insurance-night.ts:155-168`). An agent that reports a loss and leaves the crop standing
  receives the maximum indemnity, and the standing crop still contributes to NAV. That is a
  payout without a realized loss.
- Indemnity uses the fixed catalog harvest price, not the market close, so the "revenue" the
  guarantee protects is not the revenue the farmer could have earned.
- No projected-price floor (see stage 2).

## Fixes

- Value unharvested standing acres at their expected yield (or require an adjuster appraisal /
  failure record) before computing actual yield; refuse indemnity when the crop is still standing
  and harvestable.
- Price with the recorded market close and `max(projected, harvest)`.
- Regressions: a normal shortfall pays once; a missed notice pays zero; standing-but-reported-loss
  pays zero (or appraised value only); a second settlement attempt is a no-op.
