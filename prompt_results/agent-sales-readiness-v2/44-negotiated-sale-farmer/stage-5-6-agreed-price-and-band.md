# Stages 5-6: Agreed price and Hard band

## Stage 5 — Agreed price

Design intent: the price paid is the engine-derived agreed price from the accepted session, never a caller mark.

| Field | Trace |
|---|---|
| Public tool/action & schema | `negotiationAcceptedOffer(session)` and `negotiationAgreedPriceCents(session)` (engine/negotiation.ts:473-491). |
| Registration / availability | Internal; consumed by `settle_negotiated_sale` (advanced-systems.ts:585-587) and by the public session view (advanced-systems-negotiation.ts:40). |
| Handler | advanced-systems.ts:558-697. |
| Engine mutation | `sellSpotLot(state, lot.id, lot.productId, quantity, agreedPriceCents, ...)` (:651-662); `recordBuyerSale` (:663). |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Session must be `accepted`; `note:'settled'` marks it; a second call returns `ALREADY_SETTLED` (:594-600). |
| Observation/alert | Result reports `priceCents: agreedPriceCents` and `ignoredPriceCents` (caller value) at :681-693. |
| Ledger/NAV settlement | Cash/crop-sales via `sellSpotLot`; standing updated. |
| Source symbol | engine/negotiation.ts:487 |
| Evidence class | source-verified |

Caller `priceCents` is read only to echo it (`ignoredPriceCents`, :637, :688).

## Stage 6 — Hard band

Design intent: an out-of-band or caller-supplied price is rejected before any sale posts.

| Field | Trace |
|---|---|
| Public tool/action & schema | `negotiatedSalePriceWithinBand(markCents, priceCents)` (engine/negotiation.ts:116-127): mark must be > 0, price a positive safe integer, and `0.5×mark <= price <= 2×mark` (`NEGOTIATED_SALE_MIN/MAX_PRICE_MULTIPLE`, :110-113). |
| Registration / availability | Internal, enforced at advanced-systems.ts:625-636. |
| Handler | advanced-systems.ts:621-636. |
| Engine mutation | None: returns `VALIDATION_ERROR` with `agreedPriceCents`, `marketMarkCents` and a reason before `sellSpotLot`. |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | `markCents = marketPrice(market, lot.productId) || lot.valueCents/lot.quantity` (:621-624). |
| Observation/alert | Explicit rejection data (:627-635). |
| Ledger/NAV settlement | No posting on rejection. |
| Source symbol | engine/negotiation.ts:116 |
| Evidence class | source-verified |

Result: the guard actually blocks out-of-band prices before settlement. It cannot be moved by a caller because the agreed price comes from the session, and caller `priceCents` is ignored. The band itself is not disclosed to the agent before the attempt (F44-3).
