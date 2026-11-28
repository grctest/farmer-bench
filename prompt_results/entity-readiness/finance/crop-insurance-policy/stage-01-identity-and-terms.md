# Stage 1: Identity and terms — `crop insurance policy`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`crop insurance policy` is a per-crop policy with notice and claim deadlines; `createInsurancePolicy` defaults are days 15/137/200 but the live tool passes `RMA_DEADLINES` 74/196/227, and `preventedPlantingCents` factor 0.55 is current.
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

**Stage findings:** CI-01.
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
| Identity/terms for `crop insurance policy` | source-verified | `crop insurance policy` is a per-crop policy with notice and claim deadlines; `createInsurancePolicy` defaults are days 15/137/200 but the live tool passes `RMA_DEADLINES` 74/196/227, and `preventedPlantingCents` factor 0.55 is current. | present |
| Opening/pricing/night for `crop insurance policy` | source-verified | `enroll_insurance` checks notices/deadlines, debits premium once and records a unique policy id with dates; a rejected enrollment posts nothing. `indemnityCents` prices settlement from persisted guarantee/actual bushels, price and insured acres with integer cents; `preventedPlantingCents` 0.55 is live. `finance/insurance-night.ts` settles at day 365, detects over-insurance fraud, charges premium on due day and posts notices/appeals. | present |
| Observation for `crop insurance policy` | source-verified | `get_insurance_status` and `buildObservation` disclose policy terms, deadlines, hold flags and enabling tool. | present |
| Terms are catalog/state-derived, not caller-supplied | source-verified | engine/credit.ts#DEFAULT_PRIME_PCT:686 / engine/calibrated-finance.ts#RMA_DEADLINES:216 / engine/options.ts#optionPremiumCentsPerUnit:136 | present (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
