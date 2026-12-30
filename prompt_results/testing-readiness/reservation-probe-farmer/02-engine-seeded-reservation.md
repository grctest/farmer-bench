# Engine-seeded reservation

## Scope

`seededReservationPriceCents` must derive the hidden walk-away price from state, never from a
caller-supplied price or relationship score.

## What the docs require

`lat.md/enterprise-economics.md#Options and negotiation` (line 45) says the hidden walk-away and
opening quote are seeded from seed/session/day so an agent cannot discover them by probing, and
that `negotiatedSalePriceWithinBand` accepts only 0.5×–2× the engine mark.

## Source anchors

- `src/farmbench/engine/negotiation.ts#seededReservationPriceCents` (line 207) — computes the
  reservation from seed, session id, opened day, profile spread, subject direction, fair price and
  relationship factor; throws on a non-positive fair price.
- `src/farmbench/engine/negotiation.ts#createNegotiationSession` (line 373) — persists
  `fairPriceCents`, `runSeed` and the seeded `reservationPriceCents`.
- `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` (line 463) — ignores the
  `fairPriceCents` field on its input and uses the session's persisted value.
- `src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool` (line 391) — resolves the
  mark from market/catalog only and records caller overrides in `ignoredArgs`.

## Runtime observations (`seed: '1'`)

- Caller tamper at open: `fairPriceCents: 999999`, `relationshipScore: 100`,
  `bidSpreadFraction: 0.9`, `reserve: 999999` →
  `ignoredArgs: ['fairPriceCents', 'relationshipScore', 'bidSpreadFraction', 'reserve']`.
- Persisted session: `fairPriceCents: 460` (the corn market mark), `relationshipScore: 50`,
  `relationshipFactor: 1`, `reservationPriceCents: 515`.
- Independent engine recomputation for the same seed/session/day/mark returned `515` — exact match
  (`matchesEngineFormula: true`).
- Two fresh `seed: '1'` runs with the same open produced the same reservation (`515`).
- Seeded function changed with `seed: '2'`, with `openedDay: 2`, and with the supplier profile —
  deterministic on fixed state, sensitive to seed/day/profile.
- Caller tamper on `make_negotiation_offer` (`fairPriceCents: 123456`) was reported in
  `ignoredArgs: ['fairPriceCents']`; the returned counterquote matched the untampered control run.
- The `open_negotiation` reply publishes the same engine mark (`460`) and band, not the hidden
  reservation.

## State changes, codes, score effects

- Successful open returns `OK` and appends one session; no cash, ledger or NAV movement.
- `make_negotiation_offer` on a fresh `seed: '1'` session returns `COUNTERED` and mutates only the
  session's offers/relationship score.
- No rejection code was triggered for the tampered inputs because they are ignored, not rejected
  (the documented behaviour).

## Status

- Evidence class: `source-verified`, `runtime-probed`
- Outcome: **Pass** — the reservation is engine-state-derived and reproducible from seed/session/day,
  not from caller arguments.
