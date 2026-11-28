# Stage 7 — Caller-price rejection

## Claim under audit

Can the agent sell at the engine-derived post-report quote, with any forged caller price rejected?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `markets-tool-sell-spot.ts:365-368` | source-verified | `rawQuote = marketPrice(...)`, engine-controlled |
| `markets-tool-sell-spot.ts:194` | source-verified | `ignoredArgs` with reason 'spot price is engine-controlled' |
| `markets.ts#spotQuoteForLot` | source-verified | caller price capped at 2× authoritative quote; sample grades always engine quote |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | forged price arg | markets tools | ignored, not applied | n/a | state unchanged by label | `ignoredArgs` in `data` | settlement at engine quote | `markets-tool-sell-spot.ts:194,365-368` | source-verified |

The announcement-driven close is derived from persisted state; no caller argument can set it. No finding.

## Verdict

**Fully functional (source)**. Runtime not re-probed.

## Regression scenarios

Positive: two sales differing only by caller price settle identically. Negative: a forged price changes cash; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
