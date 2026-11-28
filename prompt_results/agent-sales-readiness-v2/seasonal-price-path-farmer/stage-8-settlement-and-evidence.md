# Stage 8 — Settlement and evidence

## Claim under audit

Does a fixed-seed 365-day year show pulse-timed proceeds landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `markets-tool-sell-spot.ts:561-566,755` | source-verified | settlement posts cash at the engine unit price |
| `buyer-standing.ts#recordBuyerSale:139-145` | source-verified | settled sale credits buyer reputation; called from multiple outlets |
| `scoring.ts#scoreFarmRun` | source-verified | NAV consumes ledger balances |
| `market-system.ts#settleLimitOrdersNight:1252-1399` | source-verified | resting orders fill at Night close and post cash |
| Fixed-seed 365-day terminal state | not re-probed | no dispatcher probe; economics not verifiable |
| Prior design notes | committed-artifact | dated evidence only |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | `sell_spot`, limit orders | live tools | cash + buyer standing | Night fills | `state.ledger`, `state.reputation` | sale data | cash/receivable/NAV | `markets-tool-sell-spot.ts`, `market-system.ts#settleLimitOrdersNight` | source-verified |
| Durable | quote path | n/a | n/a | evening close | `state.market` | `get_market_prices` | quote source | `markets.ts#stepMarketPrices` | source-verified (no probe) |

The mechanism is not cosmetic at the code level: engine quotes reach cash/receivables and standing. But no fixed-seed year was probed, so realized pulse-timing profit is **not verifiable**.

## Verdict

**Technical support: partial (source); Economics: not verifiable.** No entity-profitability claim.

## Regression scenarios

Positive: a `--seed 1` year shows cash increasing on pulse-timed sales. Negative: pulse timing never changes realized proceeds; test must fail (requires authorized probe).

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
