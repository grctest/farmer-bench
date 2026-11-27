# Stage 6: Timing decision

## Claim under audit

Can the agent observe a pulse and place a sale whose realized close is the engine quote?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Sale settlement authority | source-verified | `sell_spot` rejects caller prices with `CALLER_PRICING_IGNORED` (`tools/registry/markets-tool-sell-spot.ts:187-199`) and quotes via `counterpartySalePriceCents` (`:206-210`). `sellSpotLot` posts inventory/ledger (`markets.ts:794+`); `recordBuyerSale` moves buyer standing (`buyer-standing.ts:139-144`). |
| `counterpartySalePriceCents` | source-verified | `markets.ts:755-784` reads `getReputationScore(state,buyerId)` and `marketPrice(state.market ?? createMarketState(), crop)`; no caller price. |
| `sell_spot` | source-verified | `tools/registry/markets-tool-sell-spot.ts:103-214` uses engine quote and supports `signalRef` → `adviceSaleDecision` (`:129-151`). |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Sale | `sell_spot` (phase `E`) | provider-visible single entry | `counterpartySalePriceCents` → `sellSpotLot` | evening tool; Night limit alternative | inventory/ledger/standing persist | sale result echoes quote | cash + buyer standing | `markets.ts#counterpartySalePriceCents`, `markets-tool-sell-spot.ts` | source-verified |

## Verdict

**Fully functional (source).** Realized close is the engine quote derived from pulsed state. No runtime probe.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: a day-225 sale uses the engine close after the harvest discount. Negative: any caller price argument is rejected with `CALLER_PRICING_IGNORED`.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
