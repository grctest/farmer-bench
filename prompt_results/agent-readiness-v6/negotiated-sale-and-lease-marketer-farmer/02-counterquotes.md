# 108 Stage 2 — Counterquotes

**Stage verdict: FUNCTIONAL.** Counterquotes are bounded, seeded, and
round-driven; a caller-chosen price can only accept by crossing the hidden
reservation, never dictate the counterparty's number.

## Evidence matrix

| Gate | Evidence | Exact symbol |
|---|---|---|
| Exposed | `make_negotiation_offer` (phase `*`, domain `negotiation`). Handler schema excludes caller-decided counterparty fields; `fairPriceCents` at offer time is ignored (persisted open mark wins, echoed). | `advanced-systems.ts#makeNegotiationOfferTool` |
| Reachable | Session must exist (`UNKNOWN_SESSION`), profile must resolve, persisted fair > 0 and `priceCents > 0` (`VALIDATION_ERROR`). Quantity/unit optional, persisted on the farmer offer. | `makeNegotiationOfferTool` |
| Executed | `submitNegotiationOffer`: invalid price → `INVALID`; non-open → `REFUSED`; past expiry → `EXPIRED` (session flipped); round > maxRounds → `REFUSED`. Acceptance test is directional vs reservation (buys: offer ≥ reservation; sells: offer ≤ reservation). Otherwise counter = `counterQuoteForRound(round+1)`: opening quote (concession% × relationshipFactor ± seeded noise, signed by direction) progressing geometrically toward reservation at `per_round_concession_pct`. | `negotiation.ts#submitNegotiationOffer`, `#counterQuoteForRound`, `#openingCounterQuoteCents` |
| Effective | Counter moves monotonically toward reservation across rounds and is remembered in `offers[]` (farmer + counterparty rows, round-stamped); `nextRound` derives from persisted offers, so rounds cannot be replayed/forked by the caller. Relationship input to the counter is the frozen open value — see Stage 3. | `negotiation.ts#nextRound`; persisted `offers` |
| Observable | Response: `code ∈ ACCEPTED\|COUNTERED\|REFUSED\|EXPIRED\|INVALID`, `counterOfferCents`, public session. Public projection shows only the latest counterparty round (earlier counters readable only via round progression) — bounded disclosure by design. | `makeNegotiationOfferTool`; `publicNegotiationSessions` |
| Settled/durable | Result session replaces the stored one (same id); `lastNegotiationYear/Day` stamped. No ledger movement at offer stage. | `makeNegotiationOfferTool` state write |
| Repeatable/economical | Bounded by `max_rounds` (catalog profile); final round non-acceptance → `REFUSED` terminal. Agent can walk away and reopen fresh (Stage 5) — no sunk-cost lock-in beyond rounds spent. | `submitNegotiationOffer` round guard |

## Trace

`make_negotiation_offer` → persisted session + catalog profile →
`submitNegotiationOffer` (reservation from persisted session, counter from
seeded round path) → replaced session → public projection. Caller price
influence is exactly one bit (cross / not cross the reservation) plus the
accepted price itself if crossed — bounded downstream at settlement
(Stage 4 bands).
