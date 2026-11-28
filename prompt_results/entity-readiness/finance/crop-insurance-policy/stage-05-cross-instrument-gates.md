# Stage 5: Cross-instrument gates — `crop insurance policy`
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
| Identity/terms for `crop insurance policy` | source-verified | `crop insurance policy` is a per-crop policy with notice and claim deadlines; `createInsurancePolicy` defaults are days 15/137/200 but the live tool passes `RMA_DEADLINES` 74/196/227, and `preventedPlantingCents` factor 0.55 is current. | present |
| Opening/pricing/night for `crop insurance policy` | source-verified | `enroll_insurance` checks notices/deadlines, debits premium once and records a unique policy id with dates; a rejected enrollment posts nothing. `indemnityCents` prices settlement from persisted guarantee/actual bushels, price and insured acres with integer cents; `preventedPlantingCents` 0.55 is live. `finance/insurance-night.ts` settles at day 365, detects over-insurance fraud, charges premium on due day and posts notices/appeals. | present |
| Observation for `crop insurance policy` | source-verified | `get_insurance_status` and `buildObservation` disclose policy terms, deadlines, hold flags and enabling tool. | present |
| Lien/covenant/insurance gates at every sale or payment outlet | source-verified | engine/lender.ts#lienSaleGuard:661-691, #COVENANT_CHECK_DAY:88, insurance-maintained :374-378 | present |
## Stage verdict

**Functionally supported in source** — technical support and economics reported separately; no runtime-success claim.
