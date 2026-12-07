# Stages 3-4: Concessions and Offers

## Stage 3 — Concessions

Design intent: the counterparty concedes geometrically toward the hidden reservation each round.

| Field | Trace |
|---|---|
| Public tool/action & schema | `counterQuoteForRound(input)` (engine/negotiation.ts:256-276) → `openingCounterQuoteCents` (:220) and `seededReservationPriceCents` (:181). |
| Registration / availability | Internal. |
| Handler | Called inside `submitNegotiationOffer` at engine/negotiation.ts:445-454 with `round: round + 1`. |
| Engine mutation | None (pure quote). |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Quote is a function of the persisted session (seed, id, profile, fair price, relationship, opened day) and the round. |
| Observation/alert | The counter offer is appended to `session.offers` (:455-465) and returned as `counterOfferCents` (:468). |
| Ledger/NAV settlement | n/a |
| Source symbol | engine/negotiation.ts:256 |
| Evidence class | source-verified |

The schedule is geometric: `progress = 1 - (1 - min(0.95, per_round_concession_pct/100))^(round-1)` (:269-274), so the quote moves from opening toward reservation with a shrinking step. A live round uses it.

## Stage 4 — Offers

Design intent: an offer mutates the session through the dispatcher.

| Field | Trace |
|---|---|
| Public tool/action & schema | `make_negotiation_offer` (advanced-systems.ts:470-551). Args: `sessionId`, `priceCents`, optional `quantity`, `unit`. |
| Registration / availability | Negotiation tool group. |
| Handler | advanced-systems.ts:476. |
| Engine mutation | `submitNegotiationOffer` (engine/negotiation.ts:366-470) appends the farmer offer and possibly a counter, or marks accepted/refused; the handler writes the updated session back (:522-533). |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | `round = max(existing rounds)+1`, capped at `session.maxRounds` (:386-392); expired sessions return `EXPIRED` (:380-385). |
| Observation/alert | Codes `ACCEPTED`, `COUNTERED`, `REFUSED`, `EXPIRED`, `INVALID`; public session echoed. |
| Ledger/NAV settlement | n/a |
| Source symbol | engine/negotiation.ts:366; advanced-systems.ts:470 |
| Evidence class | source-verified |

Result: offers persist and mutate the session.
