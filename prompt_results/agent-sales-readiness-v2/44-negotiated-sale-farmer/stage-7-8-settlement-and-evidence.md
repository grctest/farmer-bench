# Stages 7-8: Settlement and Evidence

## Stage 7 — Settlement

Design intent: settle at the agreed price and post real cash or a receivable.

| Field | Trace |
|---|---|
| Public tool/action & schema | `settle_negotiated_sale` (advanced-systems.ts:558-697), plus `inputSchema` adding an ignored `priceCents` (:564-566). |
| Registration / availability | `settleNegotiatedSaleTool` in the negotiation group (advanced-systems.ts:2558). |
| Handler | advanced-systems.ts:567. |
| Engine mutation | `sellSpotLot` (:651) posts cash/crop-sales and consumes the lot; `recordBuyerSale` (:663) updates standing; session set to `note:'settled'` (:671-679). |
| Scheduler/Night caller | n/a (synchronous). |
| Persisted state & invariants | Lot must exist with quantity, quantity ≤ lot, session `output` and `accepted`; settled once. |
| Observation/alert | `OK` data with `priceCents`, `revenueCents`, `counterpartyId`. |
| Ledger/NAV settlement | Cash debit / crop_sales credit inside `sellSpotLot` (engine/markets.ts:998-1003). |
| Source symbol | advanced-systems.ts:558 |
| Evidence class | source-verified |

Caveat F44-1: `sellSpotLot` is called **without** `priceIsStateDerived=true`, so the anti-mint clamp at engine/markets.ts:942-949 can replace the agreed price with the spot quote when the agreed price exceeds twice that quote, even though the reported `priceCents` is the agreed price.

## Stage 8 — Settlement and evidence

| Field | Trace |
|---|---|
| Full loop | open → offer(s) → accepted → settle → cash. |
| 365-day outcome | `not re-probed`. |
| Economic effect | Source-verified cash settlement at the agreed price subject to the band and the spot clamp. |
| Evidence class | source-verified wiring; committed-artifact design intent ([[lat.md/marketing-channels]], [[lat.md/community-welfare]], [[lat.md/events-markets]]); runtime not re-probed |

The mechanic is not cosmetic: cash is posted and inventory consumed. A fixed-seed 365-day economic result cannot be asserted in this audit.
