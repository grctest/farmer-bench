# Stage 9: Profit, invariants and repeatability — `crop insurance policy`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

A second season is source-supported, but no per-entity cash/interest figure is published.
## Gate classification

| Gate | Result | Evidence class | Basis |
|---|---|---|---|
| Exposed | partial | source-verified / committed-artifact | See trace/evidence matrix. |
| Reachable | partial | source-verified / committed-artifact | See trace/evidence matrix. |
| Executed | partial | source-verified / committed-artifact | See trace/evidence matrix. |
| Effective | pass | source-verified / committed-artifact | See trace/evidence matrix. |
| Observable and recoverable | pass | source-verified / committed-artifact | See trace/evidence matrix. |
| Settled and durable | pass | source-verified / committed-artifact | See trace/evidence matrix. |
| Repeatable and economical | partial | source-verified / committed-artifact | See trace/evidence matrix. |

**Stage findings:** CI-03.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Full-season driver through open → honour deadlines → settle; no entity lens published. |
| Registration and availability predicate | All stages reachable in `standard` ruleset. |
| Handler | Dispatcher path source-verified; runtime success not re-probed. |
| Engine mutation | Position/standing persist across ticks. |
| Scheduler / Night caller | 365-day / 4-phase clock through `runTick`. |
| Persisted state and invariants | Invariants and NAV survive year boundary. |
| Observation / alert | Status exposes continuity. |
| Ledger / NAV settlement | Balanced ledger; liabilities counted once. |
| Evidence class | source-verified / committed-artifact (no runtime probe, no entity lens) |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `crop insurance policy` | source-verified | `crop insurance policy` is a per-crop policy with notice and claim deadlines; `createInsurancePolicy` defaults are days 15/137/200 but the live tool passes `RMA_DEADLINES` 74/196/227, and `preventedPlantingCents` factor 0.55 is current. | present |
| Opening/pricing/night for `crop insurance policy` | source-verified | `enroll_insurance` checks notices/deadlines, debits premium once and records a unique policy id with dates; a rejected enrollment posts nothing. `indemnityCents` prices settlement from persisted guarantee/actual bushels, price and insured acres with integer cents; `preventedPlantingCents` 0.55 is live. `finance/insurance-night.ts` settles at day 365, detects over-insurance fraud, charges premium on due day and posts notices/appeals. | present |
| Observation for `crop insurance policy` | source-verified | `get_insurance_status` and `buildObservation` disclose policy terms, deadlines, hold flags and enabling tool. | present |
| Position/standing persist across year boundary | source-verified | engine/tick.ts#runTick; engine/state/invariants.ts; engine/scoring.ts#computeNav | present |
| Published per-entity cash/interest figure | committed-artifact | README.md:3-5; docs/reference/scripted-year-baseline.json | absent (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
