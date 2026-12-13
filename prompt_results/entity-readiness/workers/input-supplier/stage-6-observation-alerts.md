# Stage 6 - Observation and alerts

Question: does the status tool and `buildObservation` disclose `input_supplier`'s standing band and the next enabling tool? A hidden standing change is agent friction.

## Verdict

Partially functional. The score and band are disclosed through the generic counterparty list, `get_reputation`, and the input-market quote's standing multiplier. There is no supplier-specific observation view that ties the band to its price/availability consequence and the next tool (INS-01).

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Counterparty score/band in observation | `observe-views.ts` lines 4736-4747 map every reputation record to `{counterpartyId, score, band}`; `observe.ts` line 3879 spreads the optional `reputation` list | source-verified | Pass (generic) |
| Supplier-specific view | grep for `inputSupplier`/`input_supplier` in `observe-views.ts`, `observe.ts` and `tools/registry/*.ts`: no supplier standing view | source-verified | **Missing - INS-01** |
| Standing read tool | `community.ts` `get_reputation` (413-482) | source-verified | Pass |
| Consequence disclosed on quote | `market-input-quote.ts:185-192` (`supplierId`, `supplierStandingPriceMultiplier`) | source-verified | Pass |
| Availability consequence disclosed | Quote reports `available` and `capUnits` derived with the standing fraction (`market-input-quote.ts:144-148`) | source-verified | Pass |
| Next enabling tool | `get_input_market`/`order_input` are named in tool descriptions; no supplier-standing alert names one | source-verified | Partial |
| Standing change after order/cancel visible | `adjustReputation` stamps `lastReason`/`lastUpdateDay`; generic list shows the new score/band | source-verified | Pass |
| In-transit / shortage alerts | `input-market.ts#inputMarketObservation` (1570-1617) via `get_input_market` extras | source-verified | Pass |

## Trace

The observation tail publishes the full reputation graph when the seam exists, so an agent can see `input_supplier` and `input_supplier:<id>` scores and bands change after an order or cancellation. The quote board adds the priced consequence for each product's supplier and the available/cap quantities. What is missing is one supplier-specific readout - analogous to `regulatorStandingView` - that reports the resolved supplier key, score, band, the resulting service-fee and availability factors, and the next enabling tool (`order_input`). Without it the agent must cross-reference the generic list with the quote board and know that `input_supplier:<id>` is the operative key.

## Findings

- **INS-01 (Low)** - no supplier-specific standing view (score/band are disclosed generically). See [findings-and-fixes.md](./findings-and-fixes.md#ins-01).
