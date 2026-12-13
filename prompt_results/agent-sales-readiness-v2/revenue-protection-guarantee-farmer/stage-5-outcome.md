# Stage 5 - Outcome

Question: does the day-365 Night pass post one state-derived cash indemnity while a missed
deadline, over-reported acres or duplicate notice pays nothing?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Day-365 gate | `insuranceSettlementNight` | returns unless `clock.day === 365` | `src/farmbench/engine/finance/insurance-night.ts:131-142` | source-verified |
| Night wiring | finance system | billing then settlement, settlement before sweeps | `src/farmbench/engine/finance-system.ts:174-176`, `:195` | source-verified |
| Yield measurement | settlement | `harvestLog` bushels/acres + standing fields | `src/farmbench/engine/finance/insurance-night.ts:155-168` | source-verified |
| Indemnity | `indemnityCentsFromPolicy` | shortfall × harvest price × insured acres | `src/farmbench/engine/insurance-engine.ts:383-411` | source-verified |
| Zero-plant fraud | settlement | denies with `INSURANCE_FRAUD` | `src/farmbench/engine/finance/insurance-night.ts:169-191` | source-verified |
| Over-insured fraud | settlement | denies + 25% premium fine | `src/farmbench/engine/finance/insurance-night.ts:192-259` | source-verified |
| Coverage void | settlement | `coverageVoidForFilings` (acreage report, sales closing) | `src/farmbench/engine/finance/insurance-night.ts:277-309`; `src/farmbench/engine/insurance-engine.ts:1208-1226` | source-verified |
| Claim readiness | settlement | notice, documents, adjuster hold | `src/farmbench/engine/finance/insurance-night.ts:310-339` | source-verified |
| Cash posting | settlement | `cash` debit / `other_income` credit via `applyEffects` | `src/farmbench/engine/finance/insurance-night.ts:345-366`; `src/farmbench/engine/effects.ts:106-140` | source-verified |
| Standing crop value | NAV | `growingCropValueCents` | `src/farmbench/engine/crop-valuation.ts:47-73`; `src/farmbench/engine/scoring.ts:1515` | source-verified |
| Harvest log write | harvest completion | `harvestLog: [...(state.harvestLog ?? []), { cropId, yearIndex, bushels, acres }]` | `src/farmbench/engine/crop-completion-harvest.ts:1655-1665` | source-verified |

## What works

- Exactly one settlement per policy year: `settledYear` is stamped in the paid, blocked,
  fraud, cancelled and zero-indemnity branches (`insurance-night.ts:169-344`).
- Over-reported insured acres are caught against planted acres at a 105% tolerance and
  fined 25% of premium, with the uncovered portion booked to `accounts_payable`
  (`insurance-night.ts:192-259`).
- A policy with no planted acres is denied rather than paid
  (`insurance-night.ts:169-191`).
- A claim without a timely, documented, adjuster-cleared notice is blocked, and the denial
  is recorded as an appealable notice (`insurance-night.ts:310-339`).
- The posting is balanced (cash debit / other income credit) and cash is refreshed from
  the ledger (`effects.ts:126-140`).

## What is broken or missing

- **Standing unharvested acres count as zero actual yield (money mint).** `plantedAcres`
  adds `harvestLog` acres *and* every field that still has a stand of the crop
  (`insurance-night.ts:155-168`), while `harvestedBu` comes only from `harvestLog`. A
  field left standing at day 365 therefore drives `actualBuPerAcre` down (to zero if
  nothing was harvested) and pays the full guarantee
  `(APH × coverage − 0) × price × insuredAcres`, while `growingCropValueCents` keeps the
  standing crop in NAV and annual stands are not expired at the year boundary
  (`src/farmbench/engine/crop-completion.ts:1811-1823` expires only perennials). The
  agent can report a loss, collect, and harvest the crop next year. The only required
  timing is that the notice is filed by day ~355-358 so the 7-day hold clears before day
  365.
- **Indemnity is priced off a fixed catalog harvest price, not the market close (see
  stage 2).** The payout does not track what the crop was worth.
- **`policy.fields` is ignored.** Settlement counts every field of the crop, not the
  fields named on the policy (`insurance-night.ts:164-168`), so policy scope and payout
  can disagree.
- **A legitimate prevented-planting year is labelled fraud.** If nothing was planted
  because of a covered event and the prevented-planting indemnity was already paid, the
  day-365 pass still emits `INSURANCE_FRAUD` with "No acres planted ... indemnity
  denied" and stamps `settledYear` (`insurance-night.ts:169-191`). The label is
  misleading even though paying zero APH indemnity is correct.
- **Indemnity is computed on `insuredAcres`, not on the planted acres it measured.** Within
  the 5% fraud tolerance (e.g. 96 planted vs 100 insured) the payout is inflated by the
  difference.

## Verdict for this stage

Partially functional: the settlement pipeline, fraud checks and posting are real and
once-only, but the payout can be collected without a realized loss and is not
market-priced.

## Fixes

1. In `insuranceSettlementNight`, value standing acres at their expected yield (or require
   an adjuster appraisal / recorded crop-failure event) and refuse the indemnity when the
   crop is still standing and harvestable. Prefer capping `indemnity` at the loss actually
   measured from harvested acres.
2. Use `min(policy.insuredAcres, plantedAcres)` as the indemnity acre basis.
3. Price with `max(projected, harvestClose)` (stage 2).
4. Restrict the planted-acre audit and yield measurement to `policy.fields` when the list
   is non-empty.
5. Skip the zero-plant fraud notice when a prevented-planting claim was paid for the same
   policy-year; emit a neutral `INSURANCE_NO_APH_INDEMNITY` notice instead.

## Regression scenarios

- Positive: a field with a recorded failure and a partial harvest pays the measured
  shortfall once, and the second settlement attempt is a no-op.
- Negative: a fully standing, healthy field with a reported loss pays zero indemnity (or
  appraised value only), and the crop stays in NAV without cash.
- Negative: a missed notice pays zero; a duplicate notice pays zero.
- Negative: insured 100 acres, planted 96 → the payout uses 96 acres.
