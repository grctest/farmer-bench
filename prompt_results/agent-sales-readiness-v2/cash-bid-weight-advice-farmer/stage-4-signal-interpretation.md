# Stage 4: Signal interpretation

## Claim under audit

Can the agent combine bid and advice into a concrete sell decision for a lot?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Advice-led sale hook | source-verified | `sell_spot` accepts `signalRef` and calls `adviceSaleDecision` (`tools/registry/markets-tool-sell-spot.ts:129-151`), but that resolver consumes the advice/rumour system, not `cashBidCents`/`weightClassAdvice`. |
| Sale settlement authority | source-verified | `sell_spot` rejects caller prices with `CALLER_PRICING_IGNORED` (`tools/registry/markets-tool-sell-spot.ts:187-199`) and quotes via `counterpartySalePriceCents` (`:206-210`). `sellSpotLot` posts inventory/ledger (`markets.ts:794+`); `recordBuyerSale` moves buyer standing (`buyer-standing.ts:139-144`). |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Interpretation | `sell_spot` with `signalRef` | registry gated | adviceSaleDecision may gate the sale | evening tool | no mutation on unknown signal | specific code for unknown signal | sale settles at engine quote | `markets-tool-sell-spot.ts:129-151` | source-verified |

## Verdict

**Partially functional.** A signal-ref hook exists for a different advice source; the cash-bid/weight signals themselves are not connected to it. No runtime probe.

## Findings raised by this stage

### CB-01 — High — Cash-bid and weight-class advice have no live sale consumer

`cashBidCents` and `weightClassAdvice` are defined only in `market-rhythm.ts:137-167` and are called only by `tools/registry/market-rhythm.ts:55-96` (`manage_markets action=bid/weight`), which returns read-only data with unchanged state. Repository search found no other caller, so no accepted bid ever becomes cash, a receivable or a standing change. The signal layer is advisory-only by construction.

**Fix:** Add an executable sale route that consumes a `signalRef` from `manage_markets action=bid` (or park a limit order at the quoted bid) and settle through `sellSpotLot`/`settleLimitOrdersNight`.

**Positive regression:** A `bid` signal followed by a sell action produces cash and a standing credit at the engine close.

**Negative regression:** A `bid` signal followed by any action leaves cash unchanged; test must fail after fix.

## Regression scenarios

Positive: a bid-derived signal ref gates a sale. Negative: a `bid` result contains no consumable signal id today.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
