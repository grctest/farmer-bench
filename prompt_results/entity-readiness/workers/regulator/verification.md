# Verification ledger — regulator counterparty

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No `bun test`, check chain, live provider or dispatcher probe was run.

| Claim | Evidence class | Result |
|---|---|---|
| `COUNTERPARTY.regulator` exists and is pre-seeded | source-verified | `reputation.ts:37`, `#createReputationState:383-391` |
| Neutral 50 price/terms multiplier is exactly 1.0 | source-verified | arithmetic from `reputation.ts:106-114` |
| Violation hit is −12 severe / −4 otherwise | source-verified | `reputation.ts#recordViolationReputation:276` |
| Violation marks are keyed by kind + absolute day | source-verified | `reputation.ts:56-68,284-292` |
| One-hit-per-day suppression matches the writer | source-verified (absent) | `reason='violation: <kind>'` never matches `kind` at `:217-220` |
| Regulator standing affects priced buyers | source-verified | `buyer-standing.ts:60-72,100,112,115` |
| Filing penalty is not double-counted | source-verified | `compliance.ts:366-373` |
| Regulator-specific observation slice exists | source-verified (absent) | only generic counterparty slice at `observe-views.ts:1030-1042` |
| A fixed-seed 365-day regulator path succeeds | not re-probed | no operator authorization |
| Prior CHANGELOG/design notes | committed-artifact | dated evidence only |

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed** (none here), **historical** (stale report lead). No file outside this output folder was modified.
