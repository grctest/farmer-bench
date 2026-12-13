# Stage 5 - Agreed price

Is `negotiationAgreedPriceCents` the engine-derived price used for payment?

## What works

- `negotiationAgreedPriceCents` (`src/farmbench/engine/negotiation.ts:500-504`)
  returns the last farmer offer's price when the session status is `accepted`
  (`negotiationAcceptedOffer`, `:486-497`), else null.
- It is the price `settle_negotiated_sale` pays:
  `const agreedPriceCents = negotiationAgreedPriceCents(session)`
  (`src/farmbench/tools/registry/advanced-systems.ts:614`) is passed to
  `sellSpotLot` as the per-unit price (`:720-742`) and echoed (`:771-780`).
- A caller `priceCents` is not used for settlement; it is echoed as
  `ignoredPriceCents` (`advanced-systems.ts:716-720`, `:775-777`).
- The same helper is reused by lease settlement
  (`src/farmbench/tools/registry/leases.ts:591`).

## What is broken or missing

- **The agreed price is the farmer's ask, not a counterparty-cleared quote.**
  Acceptance only checks the hidden reservation (`negotiation.ts:422-435`), so
  any offer at or below the reservation (for a sale) becomes the agreed price,
  including one far below the counterparty's last counter. The engine does not
  pick the better of the two.
- **No agreed-price record with terms/unit/quantity is persisted** beyond the
  offer row; settlement re-reads the offer (`advanced-systems.ts:614`, `:650-670`).
- **The price is not re-bounded at acceptance** (only at settlement).

## How to fix

1. On acceptance, set the agreed price to the counterparty's counter when that
   is more favourable to the farmer (or require the farmer offer to meet the
   counter), and persist an explicit `agreed` record.
2. Bound the agreed price at acceptance with the same band used at settlement.
