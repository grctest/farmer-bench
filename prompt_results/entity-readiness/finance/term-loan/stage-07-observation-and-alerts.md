# Stage 7: Observation and alerts — `term loan`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`get_credit_status` and `buildObservation` disclose principal, rate, next payment, collateral and enabling tool.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | partial | source-verified | See trace/evidence matrix. |
| Reachable | partial | source-verified | See trace/evidence matrix. |
| Executed | partial | source-verified | See trace/evidence matrix. |
| Effective | pass | source-verified | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified | See trace/evidence matrix. |
| Settled and durable | pass | source-verified | See trace/evidence matrix. |
| Repeatable and economical | pass | source-verified | See trace/evidence matrix. |

**Stage findings:** TL-01.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Status tool plus `buildObservation` with next due/deadline, collateral and enabling tool. |
| Registration and availability predicate | Provider-visible status entry. |
| Handler | Reads persisted position and terms. |
| Engine mutation | None for observation. |
| Scheduler / Night caller | Night notices feed observations. |
| Persisted state and invariants | n/a. |
| Observation / alert | Hidden covenant breach / margin call would be agent friction (finding where applicable). |
| Ledger / NAV settlement | n/a. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `term loan` | source-verified | `term loan` is a collateral-backed amortising obligation whose terms come from `issueTermLoan`, `refinance_loan` and `creditDecision`; covenants live in `lender.ts#LENDER_COVENANTS` with `COVENANT_CHECK_DAY = 306`. | present |
| Opening/pricing/night for `term loan` | source-verified | `issueTermLoan` validates terms, checks duplicate ids and posts a balanced cash/liability pair; `request_credit` schedules disbursement from the clock. Principal, rate and repayment are computed from persisted state with `creditDecision` and integer cents, not a caller label. `finance/lending-night.ts` accrues interest, charges service fees and evaluates covenants from day 306 onward. | present |
| Observation for `term loan` | source-verified | `get_credit_status` and `buildObservation` disclose principal, rate, next payment, collateral and enabling tool. | present |
| Status and observation disclose terms/deadline/collateral/enabling tool | source-verified | tools/registry/finance.ts#get_credit_status:930-1025; tools/registry/insurance.ts; tools/registry/advanced-systems.ts; engine/observe.ts#buildObservation | present (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
