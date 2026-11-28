# Stage 8: Failure modes and recovery — `term loan`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

All named guard paths are specific and non-destructive with an actionable recovery.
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

**Stage findings:** TL-03, TL-04, TL-06.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Guard paths: insufficient cash, ineligible collateral, missed notice, covenant breach, forged price, duplicate settlement, blocked sale. |
| Registration and availability predicate | Guards precede mutation; enablingTool disclosed. |
| Handler | Engine validation errors mapped to specific result codes. |
| Engine mutation | Rejections non-destructive; no cash mint. |
| Scheduler / Night caller | Night re-evaluates after enabling action. |
| Persisted state and invariants | `assertStateInvariants` holds across rejection/retry. |
| Observation / alert | Specific codes and reasons. |
| Ledger / NAV settlement | No posting on rejection. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `term loan` | source-verified | `term loan` is a collateral-backed amortising obligation whose terms come from `issueTermLoan`, `refinance_loan` and `creditDecision`; covenants live in `lender.ts#LENDER_COVENANTS` with `COVENANT_CHECK_DAY = 306`. | present |
| Opening/pricing/night for `term loan` | source-verified | `issueTermLoan` validates terms, checks duplicate ids and posts a balanced cash/liability pair; `request_credit` schedules disbursement from the clock. Principal, rate and repayment are computed from persisted state with `creditDecision` and integer cents, not a caller label. `finance/lending-night.ts` accrues interest, charges service fees and evaluates covenants from day 306 onward. | present |
| Observation for `term loan` | source-verified | `get_credit_status` and `buildObservation` disclose principal, rate, next payment, collateral and enabling tool. | present |
| Guard paths specific, non-destructive, recoverable | source-verified | engine/ledger.ts; engine/lender.ts; engine/state/invariants.ts#assertStateInvariants | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
