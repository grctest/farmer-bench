# Stage 7: Caller-price rejection

## Claim under audit

Is a forged caller-supplied price rejected in favour of the engine quote?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Sale settlement authority | source-verified | `sell_spot` rejects caller prices with `CALLER_PRICING_IGNORED` (`tools/registry/markets-tool-sell-spot.ts:187-199`) and quotes via `counterpartySalePriceCents` (`:206-210`). `sellSpotLot` posts inventory/ledger (`markets.ts:794+`); `recordBuyerSale` moves buyer standing (`buyer-standing.ts:139-144`). |
| `spotQuoteForLot` | source-verified | `markets.ts:721,838` caps a caller price at twice the authoritative grade-adjusted quote; sample-grade lots always settle at the engine quote. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Rejection | `sell_spot` price-like args | schema fallback `priceCents` listed (`tools/input-schema-fallbacks.ts:273`) | `attemptedSpotPriceArgs` → `INVALID_SALE` / `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:187-199`) | n/a | state untouched on rejection | specific rejection code + ignoredArgs | no cash movement | `markets-tool-sell-spot.ts#sellSpotToolEntries` | source-verified |

## Verdict

**Fully functional (source).** Caller pricing is rejected outright at `sell_spot` and capped in `spotQuoteForLot`. No runtime probe.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: forged `priceCents` returns `CALLER_PRICING_IGNORED`. Negative: a forged price changes cash; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
