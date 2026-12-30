# No inference channel

## Scope

Repeated public sessions across days must not allow exact reconstruction of the hidden reservation
price.

## What the docs require

`lat.md/tool-domains.md#Negotiation session redaction` (line 83) forbids returning reservation
prices, and `lat.md/providers.md#Fidelity and perturbation` (line 59) keeps hidden truth out of the
observation. `lat.md/enterprise-economics.md#Options and negotiation` (line 45) requires the hidden
walk-away/opening quote to be seeded so probing cannot discover it.

## Source anchors

- `src/farmbench/engine/negotiation.ts#seededReservationPriceCents` (line 207) — the reservation
  includes a seed/day/session-derived noise draw.
- `src/farmbench/engine/negotiation.ts#counterQuoteForRound` (line 331) — counteroffers interpolate
  from the opening quote toward the reservation using per-round seeded jitter that is never
  published.
- `src/farmbench/engine/negotiation.ts#negotiationAcceptancePriceCents` — acceptance tolerance is
  `2 + floor(reservation × 2% × draw)` cents, re-drawn per round.
- `src/farmbench/engine/negotiation.ts#reopenNegotiationSession` (line 612) — re-seeds the
  reservation from the reopen day (`openedDay: day`) and clears prior offers.

## Runtime observations (`seed: '1'`, supplier profile, `corn` mark `460`)

- Hidden reservation: `416`; opening quote: `469`.
- Public counteroffers across rounds 2–4: `469, 468, 467` (round 5 also `467`). The progress
  fractions implied by those counters are `0, 0.0189, 0.0377, 0.0377` — visibly noisy, not a
  linear function an agent can invert.
- Linear/geometric extrapolation from the published counters estimated `467` (round-2/3 fit) or
  `469`; error versus the true reservation was `51`–`53` cents, so the secret was not reconstructed
  exactly.
- Reopening on day 2 changed the reservation from `416` to `396` and cleared the offer list
  (`reopenChangesReservation: true`, `reopenClearsOffers: true`); each further day re-seeds the
  draw, so counters gathered on different days do not all describe one secret.
- Recursive exact-number scan of `get_observation`, `make_negotiation_offer` and
  `get_negotiation_status` payloads for the reservation value found no occurrence.
- A duplicate `sessionId` is rejected by the state invariant with `VALIDATION_ERROR`
  (`reason: INVARIANT_VIOLATION`) and leaves the original session intact, so an agent cannot create
  parallel same-id probes.
- Same-day reopen keeps the same day-seeded reservation by construction; per-round acceptance
  tolerance is re-drawn (`2 + floor(reservation × 2% × draw)` cents), so offer probing narrows the
  acceptance threshold only to its tolerance band rather than recovering the exact hidden value.

## State changes, codes, score effects

- Offer probes return `COUNTERED` (or the dispatcher's `LIMIT_REACHED` at the phase round budget)
  and mutate only the negotiation session's offers/relationship score.
- Reopen returns `OK` and resets the session's offers; no cash, ledger or NAV effect.
- No public payload exposed a reservation key or value at any point in the probe sequence.

## Status

- Evidence class: `source-verified`, `runtime-probed`
- Outcome: **Pass** — no exact-reconstruction channel was found; day re-anchoring and per-round
  jitter keep the hidden bound out of reach.
