# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

Runtime status: **not re-probed** (see `verification.md`).

## What the source shows

- Cash: `settle_negotiated_sale` settles through `sellSpotLot` to the `cash`
  account and reports `revenueCents`
  (`src/farmbench/tools/registry/advanced-systems.ts:742-760`, `771-780`).
- Inventory: `sellSpotLot` consumes the negotiated quantity from the lot
  (`advanced-systems.ts:742-750`).
- NAV: moves through cash and the reduced lot value.
- Receivables: none - cash only.
- Buyer standing: `recordBuyerSale` moves the counterparty's reputation after
  the sale (`advanced-systems.ts:761-766`), and standing shaped the reservation
  at open through `getBuyerStanding` (`:428-441`;
  `src/farmbench/engine/negotiation.ts:194-199`).

## What is broken or missing

- **No agreed-price receipt with terms.** The response has price and revenue but
  no session offer id, band, or standing delta (`advanced-systems.ts:771-780`).
- **The negotiation can be stranded by the band check** and the recovery
  discards the accepted offer (`:697-715`).
- **The hidden reservation can be probed across free same-day reopens** (see
  `02-reservation.md`), so a 365-day agent can learn it at no cost.
- **No receivable/credit path** for negotiated sales.

## How to fix

1. Return a settlement record: session id, offer round, agreed price, band,
   mark, revenue, ledger id and standing delta.
2. Check the band before accepting, not only at settlement.
3. Re-seed the reservation on a reopen counter and charge a reopen fee.
