# Stage 6: Reputation and standing — `option position`
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Overview

Standing is remembered; the extent of its effect on instrument pricing is the subject of a finding.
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

**Stage findings:** OP-02.
## Complete trace

| Dimension | Current-source detail |
|---|---|
| Public tool / action + schema | `reputation.ts#COUNTERPARTY`, `reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#recordDefaultReputation`. |
| Registration and availability predicate | Standing read from persisted state where wired. |
| Handler | Defaults remembered via `applyCreditRatingEvent` / `recordLoanDefaultConsequences`. |
| Engine mutation | Terms multipliers applied in buyer-side callers; lender-side wiring is a finding for credit pricing. |
| Scheduler / Night caller | Night default recording. |
| Persisted state and invariants | Standing persisted and invariant-safe. |
| Observation / alert | Status discloses recorded standing where wired. |
| Ledger / NAV settlement | No cash mint from standing. |
| Evidence class | source-verified |
## Evidence matrix

| Claim | Evidence class | Source symbol / artifact | Result |
|---|---|---|---|
| Identity/terms for `option position` | source-verified | `option position` is a purchased option with premium and exercise decision; `optionPremiumCentsPerUnit` defaults volatility 20 with a catalog floor, and `get_options` exposes state-derived values. | present |
| Opening/pricing/night for `option position` | source-verified | `open_option` charges premium once, records a unique position id, dates, strike and expiry; rejected opens post nothing. `shouldExerciseOption` and `settleOptionPosition` price exercise from the underlying and stored premium with integer cents; `optionSettlementCashFlowCents` is live in `financial-lifecycle.ts:93`. `financial-lifecycle.ts` auto-settles/margin-calls options on the clock; expiry and premium decay run in Night. | present |
| Observation for `option position` | source-verified | `get_options` and `buildObservation` disclose the position, premium, expiry, collateral status and enabling tool. | present |
| Standing persisted and buyer-side multipliers live | source-verified | engine/reputation.ts#COUNTERPARTY, #reputationTermsMultiplier:112-114, #recordDefaultReputation | lender-side wiring open (see finding) |
## Stage verdict

**Partially functional** — technical support and economics reported separately; no runtime-success claim.
