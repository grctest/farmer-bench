# Stage 2: Opening and eligibility — `operating line`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`borrow_operating_line` / `request_emergency_micro` debit once, record a unique position id and schedule disbursement from clock + lag.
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

**Stage findings:** OL-04.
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
| Identity/terms for `operating line` | source-verified | `operating line` is a revolving short-term credit line priced from `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`) with `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`credit.ts:78`); terms are state-derived in `get_credit_status`. | present |
| Opening/pricing/night for `operating line` | source-verified | `borrow_operating_line` / `request_emergency_micro` debit once, record a unique position id and schedule disbursement from clock + lag. `creditDecision` (`credit.ts:215-273`) and `borrowOperatingLine` (`finance.ts:234-267`) price the draw from persisted prime and standing with integer cents. `finance/lending-night.ts#interestAccrualNight` accrues interest and rolls the line over with specific notice/payment days. | present |
| Observation for `operating line` | source-verified | `get_credit_status` and `buildObservation` disclose the position, rate, next due, collateral status and `enablingTool`. | present |
| Opening debits once, unique id, rejection posts nothing | source-verified | engine/finance.ts#borrowOperatingLine / #issueTermLoan; tools/registry/insurance.ts; tools/registry/advanced-systems.ts | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
