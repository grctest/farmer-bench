# Stage 8 — Profit, invariants and repeatability

## Claim under audit

Does a fixed-seed year of input purchases reconcile through price/term changes and reputation movement, and does a second season prove standing persists — with technical support and economics reported separately?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `input-market.ts:380-414` | source-verified | one prepaid-expense posting per order; cancellation marker |
| `input-supplier-standing.ts:45-48` | source-verified | marker stored in `programsState.applications` (persisted) |
| `reputation.ts#adjustReputation:233-242` | source-verified | immutable update; score survives tick |
| `state/invariants.ts#assertStateInvariants` | source-verified | ledger/reputation validation |
| `scoring.ts#scoreFarmRun` | source-verified | NAV consumes ledger balances |
| Fixed-seed 365-year terminal state | not re-probed | no dispatcher probe; economics not verifiable |
| Prior design notes | committed-artifact | dated evidence only |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | input purchase | live tool | prepaid expense + standing marker | Night ETA receipt | `state.ledger`, `programsState` | order data | single posting | `input-market.ts:380-414,915` | source-verified |
| Durable | score effect on later orders | live tool | available units + price | purchase-time | score + markers persist | counterparty slice | adjusted cash | `input-market.ts:622-628,737` | source-verified (no runtime probe) |
| Repeatable | second-season path | n/a | n/a | n/a | n/a | n/a | economics not verifiable | n/a | not re-probed |

## Verdict

**Technical support: partial (source)** — posting, markers and score-derived pricing are source-verified. **Economics: not verifiable** — no fixed-seed 365-day probe; no entity-profitability claim. The global-key defect (I-01) means even a probed score cannot be attributed to one supplier.

## Regression scenarios

Positive: a seeded year posts one prepaid expense per order and a second-year order reads the persisted score. Negative: a duplicate order credits standing twice; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
