# Stage 7 — Settlement

Question: does `settle_negotiated_sale` post real cash or a receivable at the agreed price?

## What works

- **source-verified** `settle_negotiated_sale` resolves the subject lot (and refuses a caller-supplied lot different from the negotiated subject), checks the offer unit against the lot unit, caps quantity at the lot, and refuses a shortfall (`advanced-systems.ts:650-700`).
- **source-verified** It blocks a blacklisted counterparty (`buyerStandingBlock`) before the sale (`:735-750`).
- **source-verified** It settles through `sellSpotLot(state, lot.id, lot.productId, quantity, agreedPriceCents, ..., 'cash', ..., true, markCents)` and records buyer reputation (`:750-800`).
- **source-verified** It marks the session `note: 'settled'`, so a second settlement returns `ALREADY_SETTLED`.

## What is broken

- **source-verified** Settlement is cash only; no deferred/receivable variant is offered.
- **source-verified** The `quantity` used is the accepted offer's quantity or the caller quantity (default lot quantity); if the caller passes a smaller quantity than the offer, the sale is smaller than the agreed deal with no refusal.

Fix: require the settled quantity to equal the accepted offer quantity when one exists.
