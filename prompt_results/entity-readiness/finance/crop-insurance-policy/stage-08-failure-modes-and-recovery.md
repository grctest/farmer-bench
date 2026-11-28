# Stage 8: Failure modes and recovery — `crop insurance policy`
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

**Stage findings:** CI-02.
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
| Identity/terms for `crop insurance policy` | source-verified | `crop insurance policy` is a per-crop policy with notice and claim deadlines; `createInsurancePolicy` defaults are days 15/137/200 but the live tool passes `RMA_DEADLINES` 74/196/227, and `preventedPlantingCents` factor 0.55 is current. | present |
| Opening/pricing/night for `crop insurance policy` | source-verified | `enroll_insurance` checks notices/deadlines, debits premium once and records a unique policy id with dates; a rejected enrollment posts nothing. `indemnityCents` prices settlement from persisted guarantee/actual bushels, price and insured acres with integer cents; `preventedPlantingCents` 0.55 is live. `finance/insurance-night.ts` settles at day 365, detects over-insurance fraud, charges premium on due day and posts notices/appeals. | present |
| Observation for `crop insurance policy` | source-verified | `get_insurance_status` and `buildObservation` disclose policy terms, deadlines, hold flags and enabling tool. | present |
| Guard paths specific, non-destructive, recoverable | source-verified | engine/ledger.ts; engine/lender.ts; engine/state/invariants.ts#assertStateInvariants | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
