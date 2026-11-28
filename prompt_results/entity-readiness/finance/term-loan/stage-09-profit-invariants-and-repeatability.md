# Stage 9: Profit, invariants and repeatability — `term loan`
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

**Stage findings:** TL-05.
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
| Identity/terms for `term loan` | source-verified | `term loan` is a collateral-backed amortising obligation whose terms come from `issueTermLoan`, `refinance_loan` and `creditDecision`; covenants live in `lender.ts#LENDER_COVENANTS` with `COVENANT_CHECK_DAY = 306`. | present |
| Opening/pricing/night for `term loan` | source-verified | `issueTermLoan` validates terms, checks duplicate ids and posts a balanced cash/liability pair; `request_credit` schedules disbursement from the clock. Principal, rate and repayment are computed from persisted state with `creditDecision` and integer cents, not a caller label. `finance/lending-night.ts` accrues interest, charges service fees and evaluates covenants from day 306 onward. | present |
| Observation for `term loan` | source-verified | `get_credit_status` and `buildObservation` disclose principal, rate, next payment, collateral and enabling tool. | present |
| Position/standing persist across year boundary | source-verified | engine/tick.ts#runTick; engine/state/invariants.ts; engine/scoring.ts#computeNav | present |
| Published per-entity cash/interest figure | committed-artifact | README.md:3-5; docs/reference/scripted-year-baseline.json | absent (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
