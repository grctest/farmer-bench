# Stage 2 — Counterquotes

`submitNegotiationOffer` is supposed to return bounded counterquotes from state and relationship, not a caller-chosen price.

Verdict: **Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `make_negotiation_offer` (`advanced-systems.ts:467-553`). | source-verified |
| Reachable | Requires an open session id (`advanced-systems.ts:478-490`). | source-verified |
| Executed | `submitNegotiationOffer` (`negotiation.ts:366-470`) computes round, acceptance vs hidden reservation, and next counter via `counterQuoteForRound`. | source-verified |
| Effective | Counterquote interpolates opening → reservation by `per_round_concession_pct` (`negotiation.ts:256-276`). | source-verified |
| Anti-forgery | Registry passes the persisted fair price, ignoring caller fair price (`advanced-systems.ts:494-501, 537-541`). | source-verified |
| Bounded | Acceptance uses persisted `reservationPriceCents` when present (`negotiation.ts:400-424`). | source-verified |

## Trace

- Tool/schema: `make_negotiation_offer`.
- Handler: `submitNegotiationOffer`.
- Engine mutation: session offers append farmer + counterparty counter (`negotiation.ts:455-468`).
- Persisted state/invariants: offers, round ≤ `maxRounds`.
- Observation: `counterOfferCents` and public session (reservation redacted).
- Source symbols: `negotiation.ts#submitNegotiationOffer`, `negotiation.ts#counterQuoteForRound`, `negotiation.ts#openingCounterQuoteCents`.
- Evidence class: source-verified.
