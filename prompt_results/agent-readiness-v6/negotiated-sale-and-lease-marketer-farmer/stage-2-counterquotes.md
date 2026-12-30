# Stage 2 — Counterquotes

## Intended loop

`submitNegotiationOffer` must return a bounded counterquote derived from persisted
session state and the counterparty relationship, not accept a caller-chosen
counterparty price or caller-selected fair mark.

## Verdict

**Source-supported with one high-severity relationship-boundary defect.** The
counterquote is deterministic from the session seed and stored fair price; the
caller cannot choose the counterparty's counter. The hidden reservation threshold
that determines final acceptance currently moves opposite to relationship quality
(NEG-05).

## Evidence matrix

| Gate | Public surface / predicate | Handler and engine mutation | Persistence / invariants | Observation / recovery | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `make_negotiation_offer`, domain `negotiation`, order 120, phase `*`; closed schema via `schemaWithExtraArgs` with `priceCents`; `get_negotiation_status` exposes the result and last counterparty counter. | `advanced-systems.ts#makeNegotiationOfferTool` → `negotiation.ts#submitNegotiationOffer`. | Appends the farmer offer and, if not accepted, a counterparty counter to `session.offers`; no ledger movement. | Response carries `code` (`ACCEPTED`/`COUNTERED`/`REFUSED`/`EXPIRED`/`INVALID`), `counterOfferCents`, and the redacted session. | None until a settlement tool is called. | `source-verified` |
| Reachable | `TOOL_REGISTRY` entry has no placeholder, no `available` predicate, and phase `*`; `availableToolsForState` admits it. | `make_negotiation_offer` finds an existing session by `sessionId`. | Unknown sessions return `UNKNOWN_SESSION`; non-positive or malformed prices are rejected (`VALIDATION_ERROR`/`INVALID`) without a valid offer. | `get_negotiation_status` can list/re-fetch the session; `reopen_negotiation` recovers lapsed sessions. | None. | `source-verified` |
| Executed | `make_negotiation_offer` reads persisted `fairPriceCents`; if absent, it falls back to the last counterparty price rather than trusting caller input. | `submitNegotiationOffer` ignores `input.fairPriceCents`, uses `session.fairPriceCents`, and computes a seeded `reservationPriceCents` when legacy state lacks one. | Session status changes only after the engine decision; `ACCEPTED` sets `status: 'accepted'` and appends the farmer offer. | The returned counterquote is reported directly; the full session is redacted. | None. | `source-verified` |
| Effective | Counterquote is bounded to the opening-to-reservation path: `counterQuoteForRound` starts at `openingCounterQuoteCents` and interpolates toward `seededReservationPriceCents` over rounds. | `openingCounterQuoteCents` and `seededReservationPriceCents` are seeded by run seed, session id, opened day, session identity, and profile. | The accepted price is derived from the farmer's last offer via `negotiationAgreedPriceCents`, not from a caller-supplied field. | `counterOfferCents` is always engine-derived; invalid caller fields are reported as ignored by handlers where applicable. | None. | `source-verified` |
| Observable and recoverable | `make_negotiation_offer` returns `counterOfferCents`; status includes offers and `expiresYearIndex/day`. | Rejections leave the state readable; expiration is persisted on `EXPIRED` and by the Night sweep. | `submitNegotiationOffer` checks `maxRounds`; a maxed session becomes `refused` and can be reopened. | `get_negotiation_status` is the read-only recovery view; `reopen_negotiation` is the lapsed-session recovery tool. | None. | `source-verified` |
| Repeatable and economical | The same seeded session produces deterministic quotes; a reopened session re-seeds from the new opening day. | `counterQuoteForRound` is a pure computation over session/profile/seed/day. | Relationship increments by +2 after each countered round; `maxRounds` bounds repetition. | The caller can read the new offers and attempt a conforming offer. | None until settlement. | `source-verified` |

## End-to-end trace

1. `make_negotiation_offer` is registered at `advanced-systems.ts:536`. Its
   handler looks up the session and the profile, reads the caller's
   `priceCents`, and reads `fairPriceCents` from the persisted session (or the
   last counterparty quote for legacy sessions), not from the caller.
2. `submitNegotiationOffer` validates a positive, finite, rounded offer
   (`negotiation.ts:467-473`), checks open status and expiry, and computes the
   round index (`negotiation.ts:474-489`).
3. The acceptance threshold is derived from the persisted or re-seeded
   reservation via `negotiationAcceptancePriceCents`, with a bounded 2% tolerance
   and a two-cent floor (`negotiation.ts:519-530`). The accepted price itself is
   the farmer's last offer (`negotiation.ts:606-612`).
4. If not accepted and rounds remain, `counterQuoteForRound` computes the next
   counterparty quote. Opening and reservation are both seeded from the session
   identity and opening day; round progression is a bounded interpolation
   (`negotiation.ts:245-372`).
5. `submitNegotiationOffer` appends the farmer offer and the counterparty counter,
   increases the session relationship score by 2, and recomputes
   `relationshipFactor` (`negotiation.ts:551-587`). The handler persists the
   replacement session.
6. `publicNegotiationSessions` exposes only the newest counterparty offer and the
   farmer offers, the agreed price when accepted, and the session's mark/band;
   it never exposes the reservation.

## Stage-specific defect

- **NEG-05 (High):** the opening quote and the reservation spread both multiply
  the same relationship factor, but the reservation formula applies it with a
  sign that makes a better relationship move the hidden acceptance threshold in
  the worse direction for the farmer. At neutral score 50, the landlord profile
  has a reservation of `0.92 × fair`; at score 85 it becomes `0.92976 × fair`.
  The visible counter again looks better while the hard threshold is harder.
- The submission path does not validate `quantity` or `unit` against the bound
  lot until sale/lease settlement. Invalid or stale quantities can be recorded
  in an accepted offer and only fail later; this is a recovery concern, not a
  caller-price bypass.

## Limits

The stage was not run through a live dispatcher. The quote arithmetic is
source-derived and seed-dependent; no particular fixed-seed counter sequence or
profitability is asserted.

