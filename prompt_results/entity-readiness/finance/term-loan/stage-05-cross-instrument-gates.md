# Stage 5: Cross-instrument gates — `term loan`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Lien, covenant and insurance-maintained gates apply at every relevant sale/payment outlet.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | pass | source-verified | See trace/evidence matrix. |
| Reachable | pass | source-verified | See trace/evidence matrix. |
| Executed | pass | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | pass | source-verified | See trace/evidence matrix. |

**Stage findings:** none.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE`, covenant checks at day 306. |
| Registration and availability predicate | Every sale/payment outlet consults the guard. |
| Handler | `lender.ts#lienSaleGuard:661-691`, covenant step-up `#covenantNight:788+`, insurance-maintained gate `:374-378`. |
| Engine mutation | Blocked sales post nothing; covenant breach remembered. |
| Scheduler / Night caller | Night covenant evaluation from `COVENANT_CHECK_DAY`. |
| Persisted state and invariants | `assertStateInvariants` holds; no sale without release. |
| Observation / alert | Breach and cure-by-day disclosed. |
| Ledger / NAV settlement | Cash/asset legs gated consistently. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `term loan` | source-verified | `term loan` is a collateral-backed amortising obligation whose terms come from `issueTermLoan`, `refinance_loan` and `creditDecision`; covenants live in `lender.ts#LENDER_COVENANTS` with `COVENANT_CHECK_DAY = 306`. | present |
| Opening/pricing/night for `term loan` | source-verified | `issueTermLoan` validates terms, checks duplicate ids and posts a balanced cash/liability pair; `request_credit` schedules disbursement from the clock. Principal, rate and repayment are computed from persisted state with `creditDecision` and integer cents, not a caller label. `finance/lending-night.ts` accrues interest, charges service fees and evaluates covenants from day 306 onward. | present |
| Observation for `term loan` | source-verified | `get_credit_status` and `buildObservation` disclose principal, rate, next payment, collateral and enabling tool. | present |
| Lien/covenant/insurance gates at every sale or payment outlet | source-verified | engine/lender.ts#lienSaleGuard:661-691, #COVENANT_CHECK_DAY:88, insurance-maintained :374-378 | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; no runtime-success claim.
