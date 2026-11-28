# Stage 6 — Timing decision

## Claim under audit

Can the agent observe a pulse and place a sale whose realized close is the engine quote, not a passed-in number?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `markets.ts#marketPrice:537-556`, `#marketPriceForLot:548` | source-verified | quote derived from `state.market`, grade/unit aware |
| `markets-tool-sell-spot.ts:365-368` | source-verified | `rawQuote = marketPrice(...)`, settles at engine-controlled price |
| `markets.ts#spotQuoteForLot` | source-verified | caps caller price at 2× authoritative grade-adjusted quote; sample grades always engine quote |
| `tools/registry/observe.ts#get_market_prices` | source-verified | pulse parameters and current close observable |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `sell_spot` with lot id | markets domain | cash/receivable at engine quote | n/a | `state.inventory`, `state.ledger` | sale `data` | realized proceeds | `markets-tool-sell-spot.ts:365-368,561-566` | source-verified |

The agent can sell into an observed pulse at the engine quote. The only observability limit is the missing forward path (S1-03), which forces inference from peak days rather than projected closes.

## Verdict

**Fully functional (source)** for engine-quote sale. Runtime not re-probed.

## Regression scenarios

Positive: a sale placed at a pulse settles at the pulsed engine close. Negative: a caller price overrides the close; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
