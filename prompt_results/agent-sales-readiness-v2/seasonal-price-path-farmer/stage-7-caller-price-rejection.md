# Stage 7 — Caller-price rejection

## Claim under audit

Does a forged caller-supplied price get rejected in favour of the engine-derived quote?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `markets-tool-sell-spot.ts:194` | source-verified | `ignoredArgs: [...ignoredPriceArgs]`, reason 'spot price is engine-controlled' |
| `markets-tool-sell-spot.ts:365-368,521` | source-verified | `rawQuote = marketPrice(...)`; no caller mark enters price |
| `markets.ts#spotQuoteForLot` | source-verified | caller price capped at 2× authoritative quote (`lat.md/events-markets#Markets and prices`) |
| `markets.ts#ignoredArgs` (`send_to_processing`) | source-verified | `:1273-1287` rejects forged grade/weight/transport |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | caller price args | markets tools | ignored, not applied | n/a | state unchanged by forged label | `ignoredArgs` in `data` | settlement uses engine quote | `markets-tool-sell-spot.ts:194,365-368` | source-verified |

All sale outlets derive price from persisted market state and inventory grade; no caller-supplied price is used as a settlement authority. No finding.

## Verdict

**Fully functional (source)**. Runtime not re-probed.

## Regression scenarios

Positive: two sales differing only by caller price settle identically. Negative: a forged price changes cash; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
