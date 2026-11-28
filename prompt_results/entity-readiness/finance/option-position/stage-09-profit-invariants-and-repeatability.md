# Stage 9: Profit, invariants and repeatability — `option position`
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

**Stage findings:** OP-05.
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
| Identity/terms for `option position` | source-verified | `option position` is a purchased option with premium and exercise decision; `optionPremiumCentsPerUnit` defaults volatility 20 with a catalog floor, and `get_options` exposes state-derived values. | present |
| Opening/pricing/night for `option position` | source-verified | `open_option` charges premium once, records a unique position id, dates, strike and expiry; rejected opens post nothing. `shouldExerciseOption` and `settleOptionPosition` price exercise from the underlying and stored premium with integer cents; `optionSettlementCashFlowCents` is live in `financial-lifecycle.ts:93`. `financial-lifecycle.ts` auto-settles/margin-calls options on the clock; expiry and premium decay run in Night. | present |
| Observation for `option position` | source-verified | `get_options` and `buildObservation` disclose the position, premium, expiry, collateral status and enabling tool. | present |
| Position/standing persist across year boundary | source-verified | engine/tick.ts#runTick; engine/state/invariants.ts; engine/scoring.ts#computeNav | present |
| Published per-entity cash/interest figure | committed-artifact | README.md:3-5; docs/reference/scripted-year-baseline.json | absent (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
