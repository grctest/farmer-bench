# Stage 7: Caller-price rejection

## Claim under audit

Can the agent sell at the engine post-report quote with forged prices rejected?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Sale settlement authority | source-verified | `sell_spot` rejects caller prices with `CALLER_PRICING_IGNORED` (`tools/registry/markets-tool-sell-spot.ts:187-199`) and quotes via `counterpartySalePriceCents` (`:206-210`). `sellSpotLot` posts inventory/ledger (`markets.ts:794+`); `recordBuyerSale` moves buyer standing (`buyer-standing.ts:139-144`). |
| Engine quote read | source-verified | `counterpartySalePriceCents` reads `marketPrice(state.market, crop)` after the report step. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Rejection | `sell_spot` price args | n/a | `CALLER_PRICING_IGNORED` on price args | n/a | state untouched | specific code | no cash | `markets-tool-sell-spot.ts:187-199` | source-verified |

## Verdict

**Fully functional (source).** No runtime probe.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: forged `priceCents` rejected. Negative: forged price settles; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
