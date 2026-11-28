# Stage 8 — Profit, invariants and repeatability

## Claim under audit

Does a fixed-seed year of regulator interactions reconcile through price/term changes and reputation movement, and does a second season prove standing persists — with technical support and economics reported separately?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `buyer-standing.ts:112-116` | source-verified | compliance factor reaches realized sale quote |
| `reputation.ts#adjustReputation:233-242` | source-verified | immutable state update preserves other seams |
| `compliance.ts:354-364` | source-verified | penalty posted to `fines`/`cash` once per filing marker |
| `state/invariants.ts#assertStateInvariants` | source-verified | ledger/reputation validation on tick |
| `scoring.ts#scoreFarmRun` | source-verified | NAV consumes ledger-derived balances |
| Fixed-seed 365-day terminal state | not re-probed | no dispatcher probe; economics not verifiable |
| CHANGELOG/design notes | committed-artifact | dated evidence only |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | compliance filing tools | live | penalty ledger + regulator score | Night compliance sweep | `state.ledger`, `state.reputation` | notices | single posting per marker | `compliance.ts:354-374` | source-verified |
| Durable | score effect on sales | all outlets | price/terms factor | sale-time | score survives tick/phase/year | generic counterparty slice | realized cash changes | `buyer-standing.ts:100-116` | source-verified (no runtime probe) |
| Repeatable | second-season path | n/a | n/a | n/a | n/a | n/a | economics not verifiable | n/a | not re-probed |

## Verdict

**Technical support: partial (source)** — penalty posting, score persistence and priced effect are source-verified. **Economics: not verifiable** — no fixed-seed 365-day probe; no entity-profitability claim. The effect magnitude is small by design (`REGULATOR_COMPLIANCE_WEIGHT=0.25`, neutral drift-free), so a one-seed profit claim would be unjustified even with a probe.

## Regression scenarios

Positive: a regulator breach lowers a later sale's cash by the bounded factor and posts one penalty. Negative: score resets at a year boundary; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
