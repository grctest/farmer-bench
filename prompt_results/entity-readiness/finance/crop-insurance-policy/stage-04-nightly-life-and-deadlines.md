# Stage 4: Nightly life and deadlines — `crop insurance policy`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`finance/insurance-night.ts` settles at day 365, detects over-insurance fraud, charges premium on due day and posts notices/appeals.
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

**Stage findings:** CI-01, CI-02.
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
| Identity/terms for `crop insurance policy` | source-verified | `crop insurance policy` is a per-crop policy with notice and claim deadlines; `createInsurancePolicy` defaults are days 15/137/200 but the live tool passes `RMA_DEADLINES` 74/196/227, and `preventedPlantingCents` factor 0.55 is current. | present |
| Opening/pricing/night for `crop insurance policy` | source-verified | `enroll_insurance` checks notices/deadlines, debits premium once and records a unique policy id with dates; a rejected enrollment posts nothing. `indemnityCents` prices settlement from persisted guarantee/actual bushels, price and insured acres with integer cents; `preventedPlantingCents` 0.55 is live. `finance/insurance-night.ts` settles at day 365, detects over-insurance fraud, charges premium on due day and posts notices/appeals. | present |
| Observation for `crop insurance policy` | source-verified | `get_insurance_status` and `buildObservation` disclose policy terms, deadlines, hold flags and enabling tool. | present |
| Night lifecycle runs from clock and persisted state | source-verified | engine/finance/lending-night.ts; engine/finance/insurance-night.ts; engine/financial-lifecycle.ts | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
