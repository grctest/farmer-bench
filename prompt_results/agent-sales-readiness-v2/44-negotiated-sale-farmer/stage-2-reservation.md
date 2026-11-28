# Stage 2 — Reservation

**Works (source-verified).** `seededReservationPriceCents(input)` (`src/farmbench/engine/negotiation.ts:181`) derives the seller's reservation from seed and state (market mark, persisted lot value or catalog base); its live callers are inside `openNegotiation` (`:267`), a round helper (`:305`) and a status/validation path (`:402`). No tool passes a caller-supplied reservation: `open_negotiation` explicitly ignores `fairPriceCents` and reports it in `ignoredArgs` (`tools/registry/advanced-systems.ts:310,386,434`).

At seed 1 a call with `profileId:"buyer-1", kind:"counterparty"` returned `UNKNOWN_PROFILE`, showing the session opener validates against catalog profiles rather than accepting arbitrary caller identities.

**Broken / missing.** No reservation-stage defect. The suspected "seededReservation advisory-only / caller can set it" seam is **resolved** by the three live callers and schema-level ignoring.

**Fix.** None.

Grounding: `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/providers.md`.
