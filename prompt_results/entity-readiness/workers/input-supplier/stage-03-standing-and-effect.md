# Stage 3: Standing and effect

## Claim under audit

Verify `DEFAULT_REPUTATION_SCORE=50`, banding, price/terms multipliers and `reputationServiceFeeMultiplier` change real input price/availability from persisted standing.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `input-market.ts:620-628` reads `getReputationScore(state, COUNTERPARTY.inputSupplier)`, sets `supplierStandingFactor=score/100` and feeds `inputAvailability`; `:733-738` multiplies the quote by `reputationServiceFeeMultiplier(score)`. | source-verified | Both availability and price are state-derived; neutral 50 leaves the published price intact (service fee multiplier is exactly 1.0). |
| The comment at `input-market.ts:620-621` claims a neutral record yields a published 0.9 factor; the code actually yields `50/100=0.5` for availability and `1.0` for the price multiplier. | source-verified | Stale comment, not a runtime effect. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Price | no caller score argument | n/a | `unitPriceCents *= reputationServiceFeeMultiplier(supplierScore)` | sale-side n/a; order-time quote | score persists | `supplierStandingPriceMultiplier` in tool data | ledger cost uses quoted unit price | `input-market.ts#placeInputOrder`, `reputation.ts#reputationServiceFeeMultiplier` | source-verified |
| Availability | no caller stock override honoured | `options.supplierStockUnits` is listed in `ignoredArgs` | `inputAvailability(orderStock, quantity, supplierStandingFactor)` | n/a | score persists | `STOCK_OUT` with reason | no cash on stock-out | `input-market.ts:612-639` | source-verified |

## Verdict

**Fully functional (effect).** Persisted standing changes both fillable units and the unit quote source-verified. No runtime probe.

## Findings raised by this stage

### I-02 — Low — Stale availability comment claims a 0.9 neutral factor

`input-market.ts:620-621` says a neutral record yields 0.9, but `supplierScore/100` is 0.5 at neutral and `reputationServiceFeeMultiplier(50)` is 1.0. Documentation drift only.

**Fix:** Rewrite the comment at `input-market.ts:620-621` to describe the 0.5 availability factor and 1.0 price multiplier separately.

**Positive regression:** Neutral quote equals catalog base price and availability factor is 0.5.

**Negative regression:** A neutral quote is multiplied by 0.9; test must fail after fix.

## Regression scenarios

Positive: lower supplier score and observe both a lower fill and a higher quote. Negative: pass `supplierStockUnits` and confirm it is ignored.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
