# Stage 1: Identity and terms — `term loan`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`term loan` is a collateral-backed amortising obligation whose terms come from `issueTermLoan`, `refinance_loan` and `creditDecision`; covenants live in `lender.ts#LENDER_COVENANTS` with `COVENANT_CHECK_DAY = 306`.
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
| Public tool / action + schema | `get_credit_status` / `get_insurance_status` / `get_options` with bounded args; caller rate/price echoed in `ignoredArgs`. |
| Registration and availability predicate | One registry entry per tool in `tools/registry/finance.ts`, `finance-credit.ts`, `insurance.ts`, `advanced-systems.ts`; provider-visible, finance/insurance/market domain. |
| Handler | Reads persisted state and publishes catalog/state-derived terms. |
| Engine mutation | None (identity is read-only). |
| Scheduler / Night caller | n/a for identity. |
| Persisted state and invariants | Terms live in catalog/engine constants, never in a caller label. |
| Observation / alert | Terms, next deadline, collateral status and `enablingTool` disclosed. |
| Ledger / NAV settlement | n/a for identity. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `term loan` | source-verified | `term loan` is a collateral-backed amortising obligation whose terms come from `issueTermLoan`, `refinance_loan` and `creditDecision`; covenants live in `lender.ts#LENDER_COVENANTS` with `COVENANT_CHECK_DAY = 306`. | present |
| Opening/pricing/night for `term loan` | source-verified | `issueTermLoan` validates terms, checks duplicate ids and posts a balanced cash/liability pair; `request_credit` schedules disbursement from the clock. Principal, rate and repayment are computed from persisted state with `creditDecision` and integer cents, not a caller label. `finance/lending-night.ts` accrues interest, charges service fees and evaluates covenants from day 306 onward. | present |
| Observation for `term loan` | source-verified | `get_credit_status` and `buildObservation` disclose principal, rate, next payment, collateral and enabling tool. | present |
| Terms are catalog/state-derived, not caller-supplied | source-verified | engine/credit.ts#DEFAULT_PRIME_PCT:686 / engine/calibrated-finance.ts#RMA_DEADLINES:216 / engine/options.ts#optionPremiumCentsPerUnit:136 | present (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
