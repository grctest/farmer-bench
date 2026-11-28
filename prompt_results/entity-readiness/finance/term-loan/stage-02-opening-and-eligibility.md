# Stage 2: Opening and eligibility — `term loan`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`issueTermLoan` validates terms, checks duplicate ids and posts a balanced cash/liability pair; `request_credit` schedules disbursement from the clock.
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

**Stage findings:** TL-06, TL-04.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Opening tool with amount/product/quantity; integer validation and eligibility gates. |
| Registration and availability predicate | Eligibility from applications, collateral headroom, cash. |
| Handler | Engine opening function validates bounded inputs and records a unique id + dates. |
| Engine mutation | Debits/credits cash once; position/loan/policy appended with unique id. |
| Scheduler / Night caller | Disbursement/activation scheduled from clock + published lag. |
| Persisted state and invariants | `postLedgerEntry` balanced pair; `assertStateInvariants` holds; rejection posts nothing. |
| Observation / alert | Status discloses id, dates and next enabling tool. |
| Ledger / NAV settlement | Cash flows posted once; liabilities in `computeNav`. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `term loan` | source-verified | `term loan` is a collateral-backed amortising obligation whose terms come from `issueTermLoan`, `refinance_loan` and `creditDecision`; covenants live in `lender.ts#LENDER_COVENANTS` with `COVENANT_CHECK_DAY = 306`. | present |
| Opening/pricing/night for `term loan` | source-verified | `issueTermLoan` validates terms, checks duplicate ids and posts a balanced cash/liability pair; `request_credit` schedules disbursement from the clock. Principal, rate and repayment are computed from persisted state with `creditDecision` and integer cents, not a caller label. `finance/lending-night.ts` accrues interest, charges service fees and evaluates covenants from day 306 onward. | present |
| Observation for `term loan` | source-verified | `get_credit_status` and `buildObservation` disclose principal, rate, next payment, collateral and enabling tool. | present |
| Opening debits once, unique id, rejection posts nothing | source-verified | engine/finance.ts#borrowOperatingLine / #issueTermLoan; tools/registry/insurance.ts; tools/registry/advanced-systems.ts | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
