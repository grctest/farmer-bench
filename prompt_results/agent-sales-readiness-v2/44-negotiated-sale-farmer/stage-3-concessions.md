# Stage 3: Concessions

Does `counterQuoteForRound` produce a geometric concession schedule a round actually uses?

## Design intent

lat.md/marketing-channels#Negotiated sale sessions: counter-quotes converge toward reservation.

## Source-verified evidence

- `counterQuoteForRound` (`negotiation.ts:256-278`) interpolates `opening + (reservation - opening) * progress`, with progress derived from round number; it calls `seededReservationPriceCents` at `:267`.
- Live caller: `submitNegotiationOffer` (`negotiation.ts:445-468`) appends the counter-offer to session state and returns `counterOfferCents`.
- `openingCounterQuoteCents` (`:220-254`) supplies the opening term from the same seed/profile inputs, so the ladder is reproducible.

## Verdict

WORKS — the concession schedule is used by a live round and persisted.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
