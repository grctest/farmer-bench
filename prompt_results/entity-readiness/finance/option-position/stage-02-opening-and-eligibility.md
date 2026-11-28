# Stage 2: Opening and eligibility — `option position`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

`open_option` charges premium once, records a unique position id, dates, strike and expiry; rejected opens post nothing.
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

**Stage findings:** OP-01, OP-04.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | Opening tool with amount/product/quantity; integer validation and eligibility gates. |
| Registration and availability predicate | Eligibility from applications, collateral headroom, cash. |
| Handler | Engine opening function validates bounded inputs and records a unique id + dates. |
| Engine mutation | Debits/credits cash once; position/loan/policy appended with unique id. |
| Scheduler / Night caller | Disbursement/activation scheduled from clock + published lag. |
| Persisted state and invariants | `postLedgerEntry` balanced pair; `assertStateInvariants` holds; rejection posts nothing. |
| Observation / alert | Status discloses id, dates and next enabling tool. |
| Ledger / NAV settlement | Cash flows posted once; liabilities in `computeNav`. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `option position` | source-verified | `option position` is a purchased option with premium and exercise decision; `optionPremiumCentsPerUnit` defaults volatility 20 with a catalog floor, and `get_options` exposes state-derived values. | present |
| Opening/pricing/night for `option position` | source-verified | `open_option` charges premium once, records a unique position id, dates, strike and expiry; rejected opens post nothing. `shouldExerciseOption` and `settleOptionPosition` price exercise from the underlying and stored premium with integer cents; `optionSettlementCashFlowCents` is live in `financial-lifecycle.ts:93`. `financial-lifecycle.ts` auto-settles/margin-calls options on the clock; expiry and premium decay run in Night. | present |
| Observation for `option position` | source-verified | `get_options` and `buildObservation` disclose the position, premium, expiry, collateral status and enabling tool. | present |
| Opening debits once, unique id, rejection posts nothing | source-verified | engine/finance.ts#borrowOperatingLine / #issueTermLoan; tools/registry/insurance.ts; tools/registry/advanced-systems.ts | present (see findings) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
