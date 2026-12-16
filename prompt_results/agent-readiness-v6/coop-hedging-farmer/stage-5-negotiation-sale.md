# Stage 5 - Negotiation and sale

Verdict: **Fully functional**, with one Low caller-quantity fallback.

Goal: hidden seeded reservation, bounded rounds/expiry, engine-mark price bands, accepted-lot consumption and caller-price rejection.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `open_negotiation`, `make_negotiation_offer`, `get_negotiation_status`, `settle_negotiated_sale` (`advanced-systems.ts`, `settleNegotiatedSaleTool` at `:591`) | source-verified |
| Session | `createNegotiationSession`, `submitNegotiationOffer`, `negotiationAcceptedOffer`, `negotiationAgreedPriceCents` (`src/farmbench/engine/negotiation.ts:305,391,511,526`) | source-verified |
| Hidden reservation | `seededReservationPriceCents` (`:206`) from seed/session/day; `publicNegotiationSessions` never publishes it | source-verified |
| Counter logic | `counterQuoteForRound` (`:281`), `openingCounterQuoteCents` (`:245`) | source-verified |
| Band | `negotiatedSaleBand`/`negotiatedSalePriceWithinBand` (`:131,147`) - accepts only 0.5x-2x the engine mark | source-verified |
| Settlement | subject lot must match (`expectedLotId`), offer unit must match lot unit, price band checked before cash (`:660-700`) | source-verified |
| Quantity | when the accepted offer persists no quantity, `numberArg(input,'quantity',lot.quantity)` supplies it (`:681-685`) - caller input, bounded by lot quantity (F21-03) | source-verified |
| Lot consumption | exact inventory consumption with cash posting | source-verified |

## Gate Results

- Exposed/reachable/executed: pass.
- Effective: pass - agreed price cannot leave the engine band and the reservation stays hidden.
- Observable/recoverable: pass - a band failure returns the session to refused so `reopen_negotiation` can recover.
- Settled/durable: pass - one lot, one posting.
- Identity: **partial** - a caller-supplied quantity can stand in for a missing offer quantity (F21-03, Low).

Finding: F21-03 (Low).
