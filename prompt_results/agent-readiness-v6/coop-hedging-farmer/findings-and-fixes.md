# Findings and fixes - co-op and price-hedging farmer

Source-only audit; no runtime probe. F21-01 and F21-02 are treated as resolved per the prompt.

## F21-03 (Low) - Settled sale can take its quantity from the caller when the accepted offer has none

- Claim (source-verified): in `settleNegotiatedSaleTool` (`src/farmbench/tools/registry/advanced-systems.ts:681-685`), quantity is `acceptedOffer.quantity` only when present and positive, otherwise `numberArg(input, 'quantity', lot.quantity)` - a caller-supplied value bounded by the lot quantity. `negotiationAcceptedOffer` (`src/farmbench/engine/negotiation.ts:511`) can return an offer without a persisted quantity.
- Effect: the settled lot can be consumed at a quantity the negotiation never agreed. It cannot exceed the lot, so it is not a mint, but the sale identity is caller-shaped.
- Fix: persist the quantity on the accepted offer at `submitNegotiationOffer` (or refuse settlement with `PRECONDITION_FAILED` when the accepted offer has no quantity or unit), and drop the caller fallback.
- Positive regression: an accepted offer with quantity 500 settles exactly 500 lb.
- Negative regression: an accepted offer with no quantity refuses settlement and suggests reopening, with no inventory or cash change.
