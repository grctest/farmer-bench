# Stage 4 - Timeliness and dedupe

Question: do `rmaClaimTimeliness` and the policy claim key allow exactly one earned
indemnity per year across a multi-day loss?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Timeliness helper | report | `rmaClaimTimeliness({lossDay, reportedDay})` | `src/farmbench/engine/calibrated-finance.ts:259-276` |
| 72-hour window | report | `reportedDay - lossDay > 3` → `late_72_hour_notice` | `src/farmbench/engine/calibrated-finance.ts:272-274`; `src/farmbench/engine/insurance-engine.ts:1029-1030` | source-verified |
| Dec 10 cutoff | report | `lossDay > 344` → `after_dec10_hard_cutoff` | `src/farmbench/engine/calibrated-finance.ts:269-271` | source-verified |
| Report day authority | tool | `reportedDay = state.clock.day`; caller `reportedDay` ignored | `src/farmbench/tools/registry/insurance.ts:501-507`, `:587` | source-verified |
| Loss-day binding | tool | first noticed loss day wins over a later report | `src/farmbench/tools/registry/insurance.ts:511-519` | source-verified |
| Duplicate report | tool | `claimYearIndex === yearIndex` → `ALREADY_FILED` | `src/farmbench/tools/registry/insurance.ts:488-499` | source-verified |
| Adjuster hold | report | `adjusterHoldUntilDay = reportedDay + 7` | `src/farmbench/engine/insurance-engine.ts:1137`; `:1033` | source-verified |
| Readiness | year end | `cropClaimReadiness` (notice, docs, hold, coverage) | `src/farmbench/engine/insurance-engine.ts:1160-1186` | source-verified |
| One payment/year | settlement | `settledYear === yearIndex` skip; stamped in every branch | `src/farmbench/engine/finance/insurance-night.ts:147-154`, `:340-344` | source-verified |
| Appeal | tool | 60-day window from loss day, docs complete, no merit review | `src/farmbench/engine/insurance-engine.ts:830-880`; `src/farmbench/tools/registry/insurance.ts:1013-1055` | source-verified |

## What works

- The report day is the live clock, never a caller value, and a loss cannot be reported
  before it happens (`reportedDay < lossDay` is rejected in
  `src/farmbench/engine/insurance-engine.ts:1114-1116`).
- A late notice is recorded as late (`claimNoticeMet: false`, `INSURANCE_CLAIM_LATE`) and
  blocks settlement with `late_notice` (`src/farmbench/engine/finance/insurance-night.ts:310-339`, which calls
  `cropClaimReadiness`).
- A second report for the same policy-year returns `ALREADY_FILED`, and the first noticed
  loss day cannot be moved by a later call.
- `settledYear` is stamped on every settlement branch (paid, blocked, fraud, cancelled,
  zero), so a multi-day loss cannot pay twice from the Night pass.

## What is broken or missing

- **The appeal bypasses the timeliness and adjuster gates.** `appeal_insurance_denial`
  feeds `insuranceAppealDecision` only the denied amount, loss day, appeal day and
  document completeness (`src/farmbench/tools/registry/insurance.ts:1013-1026`). It never
  checks the reason the claim was denied, so a denial recorded for `late_notice`,
  `adjuster_hold` or `missing_documents` is overturned and paid whenever the appeal is
  inside 60 days and documents are now complete
  (`src/farmbench/engine/insurance-engine.ts:855-879`). The 72-hour notice and 7-day hold
  are therefore advisory once a denial exists.
- **Settlement stamps a denial but the report tool cannot re-open the year.** After a
  blocked settlement the policy is stamped `settledYear`, so the only recovery is the
  appeal above - which is exactly the bypass.
- **Prevented planting does not use `rmaClaimTimeliness`.** It checks the final-planting
  and Dec-10 gates itself (`src/farmbench/tools/registry/insurance.ts:734-764`) and dedupes
  by `policy/event/year` (`src/farmbench/engine/insurance-engine.ts:587-603`), which is a
  different rule set from the crop-loss path. That is intentional for an event claim, but
  the two indemnities for the same year are not reconciled: a policy can receive both a
  prevented-planting payment and a crop-loss/APH indemnity in the same year.

## Verdict for this stage

Partially functional: the report path is strict and pays once, but the appeal path treats
every denial as appealable on procedure alone, and the two insurance indemnity paths are
not mutually exclusive.

## Fixes

1. In `insuranceAppealDecision` (or the registry before calling it), require a
   denial reason that is appealable on the merits, or re-run `cropClaimReadiness` /
   `rmaClaimTimeliness` at the appeal day; a late notice should stay late unless a
   documented force-majeure filing exists.
2. When a prevented-planting claim has been paid for a policy-year, mark it on the policy
   and refuse or net the APH indemnity (`insuranceSettlementNight`).
3. Add a `claimId` registry on the policy so an agent can see which denial it is appealing.

## Regression scenarios

- Positive: report a loss on day 300, wait past the adjuster hold, settle on day 365 → one
  indemnity posts; a second report returns `ALREADY_FILED`.
- Negative: report a loss 5 days late → settlement blocks; an appeal without a
  force-majeure document stays denied (currently it would pay).
- Negative: a prevented-planting payment and an APH indemnity for the same policy-year
  cannot both settle.
