# Stage 7: Caller-price rejection

## Claim under audit

Is a caller-supplied bid price rejected in favour of the engine quote?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Sale settlement authority | source-verified | `sell_spot` rejects caller prices with `CALLER_PRICING_IGNORED` (`tools/registry/markets-tool-sell-spot.ts:187-199`) and quotes via `counterpartySalePriceCents` (`:206-210`). `sellSpotLot` posts inventory/ledger (`markets.ts:794+`); `recordBuyerSale` moves buyer standing (`buyer-standing.ts:139-144`). |
| `limitCents` semantics | source-verified | `market-system.ts:1300-1322` — `amountCents` from `priceCents` is only a crossing threshold; execution price is `quoteCents` from `marketPrice`. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Rejection | `sell_spot` price args / limit threshold | n/a | engine quote always used | Night fill | state unchanged on rejection | rejection code | no mint | `market-system.ts#settleLimitOrdersNight`, `markets-tool-sell-spot.ts:187` | source-verified |

## Verdict

**Fully functional (source).** No runtime probe.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: forged high `priceCents` in a limit order cannot mint cash. Negative: a forged price sets execution price; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
