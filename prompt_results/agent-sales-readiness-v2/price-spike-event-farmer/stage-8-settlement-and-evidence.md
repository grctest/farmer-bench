# Stage 8 — Settlement and evidence

## Claim under audit

Does a fixed-seed 365-day year show the bumped price landing in cash, receivables, NAV or buyer standing, or is the event cosmetic?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-system.ts:264-276` | source-verified | bumped close persists in `state.market` |
| `markets-tool-sell-spot.ts:561-566,755` | source-verified | cash posted at engine quote |
| `buyer-standing.ts#recordBuyerSale:139-145` | source-verified | sale credits standing |
| `scoring.ts#scoreFarmRun` | source-verified | NAV from ledger |
| Fixed-seed 365-day terminal state | not re-probed | no dispatcher probe; economics not verifiable |
| Prior design notes | committed-artifact | dated evidence only |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | sale during spike | markets tool | cash + standing at bumped close | n/a | `state.ledger`, `state.reputation` | sale data | cash/receivable/NAV | `market-system.ts:264-276`, `markets-tool-sell-spot.ts` | source-verified |

The event is not cosmetic at code level: a bumped close reaches cash and standing. The open issues are observability/readback (PS-01) and notice disclosure (PS-03). No fixed-seed year was probed, so event-timing profit is **not verifiable**.

## Verdict

**Technical support: partial (source); Economics: not verifiable.** No entity-profitability claim.

## Regression scenarios

Positive: a `--seed 1` year shows a spike sale settling above baseline. Negative: a bumped close never reaches cash; test must fail (requires authorized probe).

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
