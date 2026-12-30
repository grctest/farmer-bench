# 02 — Reservation

**Question.** Is `seededReservationPriceCents` derived from seed and state, never from caller input?

**Answer.** Yes.

## Source trace

`src/farmbench/engine/negotiation.ts#seededReservationPriceCents`:

- inputs: `seed`, `sessionId`, `profile.reservation_spread_pct`, `subjectKind`, `fairPriceCents`, `relationshipScore`, `openedDay`;
- spread is `profile.reservation_spread_pct / 100 × negotiationRelationshipFactor(profile, score)`;
- noise comes from `uniform(seed, 'negotiation', openedDay, '<sessionId>:reservation', 0)`, bounded to `±0.2 × spread`;
- direction flips the sign (`farmer_buys` widens down, `farmer_sells` widens up);
- result floored at 1; non-positive or non-finite `fairPriceCents` throws `RangeError`.

Live callers (three, all internal):

1. `createNegotiationSession` (persists `reservationPriceCents` at open);
2. `submitNegotiationOffer` (only when a legacy session has no persisted value);
3. `reopenNegotiationSession` (re-seeds from the reopen day, so repeated reopens do not preserve the threshold — `lat.md/enterprise-economics.md#Options and negotiation`).

## Caller-input rejection

`open_negotiation` (`src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool`) builds `fairPriceCents` from `marketPrice(market, marketCrop(subjectId))` or `catalogSubjectMarkCents`, never from the payload. It ignores and echoes `fairPriceCents`, `relationshipScore`, `bidSpreadFraction`, `reserve` in `ignoredArgs`, and ignores a caller `counterpartyId` for buyer profiles.

## Probe evidence (seed 1, day 1, `probes/probe-negotiation-loop.output.txt`)

- Caller passed `fairPriceCents: 1`, `relationshipScore: 100`.
- Result: `ignoredArgs: ["fairPriceCents","relationshipScore"]`, `fairPriceCents: 460` (engine corn mark), persisted `runSeed: "1"`, persisted `reservationPriceCents: 515` (460 × 1.10 × relationship factor 1 + noise).
- Same session's public payload does not contain `reservation`.

## Notes / defect

- The persisted reservation is derived from a *flat* market mark: a US No. 3 lot (grade-adjusted spot 437 c/bu) opened with `markCents: 460` and `reservationPriceCents: 515` (`probes/probe-observation-and-grade.output.txt`). The seed is still caller-independent, but the base it is seeded from is grade-blind (finding F-01).

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **pass** (caller cannot set the reservation; hidden from public payload)

