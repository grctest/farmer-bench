# Stage 4: Nightly life and deadlines — `term loan`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`finance/lending-night.ts` accrues interest, charges service fees and evaluates covenants from day 306 onward.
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

**Stage findings:** TL-04.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Night lifecycle via `finance/lending-night.ts`, `finance/insurance-night.ts`, `financial-lifecycle.ts`. |
| Registration and availability predicate | Night pass runs on every tick. |
| Handler | Accrual, premium decay, notice and payment days from persisted state. |
| Engine mutation | Posts interest/fees/fines with specific day codes and notices. |
| Scheduler / Night caller | `runTick` → Night systems. |
| Persisted state and invariants | Deadlines/notice days persisted; invariant guard holds. |
| Observation / alert | Notices and upcoming obligations disclosed. |
| Ledger / NAV settlement | Posts once per due day. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `term loan` | source-verified | `term loan` is a collateral-backed amortising obligation whose terms come from `issueTermLoan`, `refinance_loan` and `creditDecision`; covenants live in `lender.ts#LENDER_COVENANTS` with `COVENANT_CHECK_DAY = 306`. | present |
| Opening/pricing/night for `term loan` | source-verified | `issueTermLoan` validates terms, checks duplicate ids and posts a balanced cash/liability pair; `request_credit` schedules disbursement from the clock. Principal, rate and repayment are computed from persisted state with `creditDecision` and integer cents, not a caller label. `finance/lending-night.ts` accrues interest, charges service fees and evaluates covenants from day 306 onward. | present |
| Observation for `term loan` | source-verified | `get_credit_status` and `buildObservation` disclose principal, rate, next payment, collateral and enabling tool. | present |
| Night lifecycle runs from clock and persisted state | source-verified | engine/finance/lending-night.ts; engine/finance/insurance-night.ts; engine/financial-lifecycle.ts | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
