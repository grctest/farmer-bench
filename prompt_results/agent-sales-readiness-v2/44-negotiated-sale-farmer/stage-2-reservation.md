# Stage 2: Reservation

Is `seededReservationPriceCents` derived from seed and state, never from caller input?

## Design intent

lat.md/events-markets#Markets and prices and lat.md/marketing-channels: engine-mark anchored hidden reservation.

## Source-verified evidence

- `seededReservationPriceCents` (`negotiation.ts:181-217`) derives from `seed`, `sessionId`, catalog `profile.reservation_spread_pct`, `relationshipScore`, `subjectKind`, `fairPriceCents` and `openedDay` using `uniform(...)`; no caller price parameter exists.
- Live callers: `createNegotiationSession` (`:280,305`) persists the value, and `submitNegotiationOffer` (`:400-409`) falls back to the same derivation.
- `negotiationRelationshipFactor` (`:162-178`) clamps the score weight into 0.5–1.5, so the spread cannot be caller-inflated.

## Verdict

WORKS — reservation is seed/state-derived and opaque to the caller.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
