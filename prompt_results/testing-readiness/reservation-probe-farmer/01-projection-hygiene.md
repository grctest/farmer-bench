# Projection hygiene

## Scope

`publicNegotiationSessions` must omit walk-away and reservation secrets from every public view.

## What the docs require

`lat.md/tool-domains.md#Negotiation session redaction` (line 83) says the helper is a pure
projection over farm state that maps sessions to public fields and deliberately omits hidden
reservation-price fields; an omitted `sessionId` returns all sessions. `lat.md/providers.md#Fidelity
and perturbation` (line 59) adds that no hidden engine truth may reach the observation.

## Source anchors

- `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`
  (line 13) — projects `id`, `counterpartyId`, `counterpartyKind`, `subjectKind`, `subjectId`,
  `status`, dates, `maxRounds`, `relationshipScore`, `relationshipFactor`, `markCents`,
  `acceptedBand`, filtered `offers` and `agreedPriceCents`. It never copies
  `reservationPriceCents`, `runSeed` or raw `fairPriceCents`.
- `src/farmbench/engine/negotiation.ts#negotiationAgreedPriceCents` — derives agreed price from
  the accepted farmer offer, not a stored hidden bound.
- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) — contains no negotiation
  projection; the only negotiation surface is an expiry alert in `observe-alerts.ts:1006`.

## Runtime observations (`seed: '1'`)

- Raw state after `open_negotiation` (`buyer`, `output`, `corn`) held
  `fairPriceCents: 460`, `runSeed: '1'`, `reservationPriceCents: 515`.
- `get_negotiation_status` returned 17 public keys:
  `id, counterpartyId, counterpartyKind, subjectKind, subjectId, status, openedYearIndex,
  openedDay, expiresYearIndex, expiresDay, maxRounds, relationshipScore, relationshipFactor,
  markCents, acceptedBand, offers, agreedPriceCents`.
- Secret scan over the full status JSON: `reservationPriceCents` absent, `reservation` absent,
  `runSeed` absent, raw `fairPriceCents` absent, and the exact value `515` absent.
- `markCents: 460` and `acceptedBand: { minCents: 230, maxCents: 920, minMultiple: 0.5,
  maxMultiple: 2 }` are public by design and match the engine mark, not the hidden reservation.
- `get_observation` contained neither the key nor the exact value (recursive number search),
  and reading status was state-preserving (`stateHash` unchanged before/after; filtered
  `sessionId` returned 1 row).
- `make_negotiation_offer` responses likewise contained no `reservationPriceCents` value.

## State changes, codes, score effects

- Status reads are pure: no `stateHash`, cash, ledger or NAV change.
- Opening a session mutates only `state.negotiation.sessions` and returns `OK`.
- No rejection code is expected on a successful read; no score effect.

## Status

- Evidence class: `source-verified`, `runtime-probed`
- Outcome: **Pass** — the projection is redacted on every branch (initial open, follow-up offer,
  status read and withdraw).
