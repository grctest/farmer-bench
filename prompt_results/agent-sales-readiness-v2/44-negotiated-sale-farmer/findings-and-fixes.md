# Findings and fixes — negotiated sale

Verdict **READY**: hidden reservation, geometric concessions and the hard settlement band all work as intended. Remaining items are ergonomics.

## F1 [Low] No band preview during negotiation

- **Where:** `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand`; settlement check
  `advanced-systems.ts:695-730`.
- **Why:** the settlement band is computed from the market mark at settle time, while the session's fair price was fixed at open; an agreed price can be un-settleable, forcing a reopen.
- **Fix:** publish the band at session open (or clamp counteroffers to it).
- **Evidence:** source-verified.

## F2 [Low] Caller quantity can shrink a settled deal

- **Where:** `advanced-systems.ts:685-695`.
- **Why:** quantity defaults to the accepted offer's quantity but a caller value overrides it if positive and <= lot quantity, with no equality check.
- **Fix:** require equality with the accepted offer when it exists.
- **Evidence:** source-verified.

## F3 [Low] Offer quantity/unit are not validated against the subject at offer time

- **Where:** `advanced-systems.ts:545-565`; `negotiation.ts#submitNegotiationOffer`.
- **Why:** invalid combinations are only refused at settlement.
- **Fix:** validate at offer time.
- **Evidence:** source-verified.

## F4 [Low] Reopening shifts the hidden reservation

- **Where:** `negotiation.ts#reopenNegotiationSession` (`:532-575`) using `openedDay` in the seeded noise (`:225-235`).
- **Why:** the reservation depends on `openedDay`, so reopen on a new day changes it; this is not documented.
- **Fix:** document it or key the noise to the original open day.
- **Evidence:** source-verified.

## F5 [Low] Closed-session offers are written back as a no-op

- **Where:** `advanced-systems.ts:570-590`.
- **Why:** a `REFUSED` result still persists the same session instead of returning the unchanged state with a refusal.
- **Fix:** return early on `REFUSED`/`EXPIRED` without a state write.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `seededReservationPriceCents` derives the reservation from the run seed, session id, opened day, relationship score, profile spread and seeded noise; it is persisted and never returned to the agent.
- **source-verified** `counterQuoteForRound` implements a geometric concession toward the reservation and is used by live rounds.
- **source-verified** `submitNegotiationOffer` persists offers and round state through the dispatcher.
- **source-verified** `negotiationAgreedPriceCents` is the only price the settlement pays; caller `priceCents` is ignored.
- **source-verified** `negotiatedSalePriceWithinBand` refuses an out-of-band agreed price before any posting and leaves the session recoverable.
- **source-verified** Settlement consumes the matched lot, posts cash/crop-sales and records buyer reputation.
