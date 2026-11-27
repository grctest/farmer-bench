# Stage 7: Caller-price rejection

## Claim under audit

Is a caller-supplied spike price rejected in favour of the engine quote?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Sale settlement authority | source-verified | `sell_spot` rejects caller prices with `CALLER_PRICING_IGNORED` (`tools/registry/markets-tool-sell-spot.ts:187-199`) and quotes via `counterpartySalePriceCents` (`:206-210`). `sellSpotLot` posts inventory/ledger (`markets.ts:794+`); `recordBuyerSale` moves buyer standing (`buyer-standing.ts:139-144`). |
| `spotQuoteForLot` | source-verified | `markets.ts:721,838` caps caller prices at 2× the authoritative quote; `sell_spot` rejects any price-like argument entirely. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Rejection | price args to `sell_spot` | n/a | `CALLER_PRICING_IGNORED` | n/a | state untouched | specific code | no mint | `markets-tool-sell-spot.ts:187-199` | source-verified |

## Verdict

**Fully functional (source).** No runtime probe.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: forged spike price rejected. Negative: forged price changes cash; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
