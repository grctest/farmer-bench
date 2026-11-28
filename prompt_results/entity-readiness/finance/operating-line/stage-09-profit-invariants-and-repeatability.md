# Stage 9: Profit, invariants and repeatability — `operating line`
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

**Stage findings:** OL-05.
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
| Identity/terms for `operating line` | source-verified | `operating line` is a revolving short-term credit line priced from `DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`) with `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`credit.ts:78`); terms are state-derived in `get_credit_status`. | present |
| Opening/pricing/night for `operating line` | source-verified | `borrow_operating_line` / `request_emergency_micro` debit once, record a unique position id and schedule disbursement from clock + lag. `creditDecision` (`credit.ts:215-273`) and `borrowOperatingLine` (`finance.ts:234-267`) price the draw from persisted prime and standing with integer cents. `finance/lending-night.ts#interestAccrualNight` accrues interest and rolls the line over with specific notice/payment days. | present |
| Observation for `operating line` | source-verified | `get_credit_status` and `buildObservation` disclose the position, rate, next due, collateral status and `enablingTool`. | present |
| Position/standing persist across year boundary | source-verified | engine/tick.ts#runTick; engine/state/invariants.ts; engine/scoring.ts#computeNav | present |
| Published per-entity cash/interest figure | committed-artifact | README.md:3-5; docs/reference/scripted-year-baseline.json | absent (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
