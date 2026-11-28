# Stage 8 — Profit, invariants and repeatability

## Claim under audit

Does a fixed-seed year of processor interactions reconcile through price/term change and reputation movement, and does a second season prove standing persists — with technical support and economics reported separately?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `markets.ts:1364-1392` | source-verified | one dated `kind:'processing'` receivable posts once to `receivables`/`livestock_sales` |
| `markets.ts:1393-1406` | source-verified | `scheduled` item collected at pickup day; daily slot usage persisted |
| `reputation.ts#adjustReputation:233-242` | source-verified | immutable state update preserves other `extendedSystems` |
| `state/invariants.ts#assertStateInvariants` | source-verified | ledger balance / reputation / scheduled validation on the tick path |
| `scoring.ts#scoreFarmRun` | source-verified | NAV consumes ledger-derived receivables |
| Fixed-seed 365-day terminal state | not re-probed | no dispatcher probe; economics not verifiable |
| CHANGELOG reputation notes | committed-artifact | dated evidence only, not proof of current behavior |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | `send_to_processing` | markets tool | receivable + scheduled item | Night collection of `kind:'processing'` | `state.ledger`, `state.scheduled` | sale `data` | single posting; NAV via ledger | `markets.ts:1376-1398`, `scoring.ts#scoreFarmRun` | source-verified |
| Durable | reputation update | n/a | immutable spread | tick/phase/year boundary (source-only) | `state.reputation` | counterparty slice | score persists in state | `reputation.ts:233-242`, `invariants.ts` | source-verified (no runtime probe) |
| Repeatable | second-season path | n/a | n/a | n/a | n/a | n/a | economics not verifiable | n/a | not re-probed |

## Verdict

**Technical support: partial (source).** Ledger posting, slot persistence and reputation immutability are source-verified. **Economics: not verifiable** — a fixed-seed 365-day run was not probed; no entity-profitability claim is made. Standing persistence across a real season boundary is not re-probed.

## Regression scenarios

Positive: a seeded year with one processor sale posts exactly one receivable and a second-year sale reads the persisted score. Negative: a sale posts twice or resets the score; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
