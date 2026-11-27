# Stage 2 — Reservation

The hidden reservation must be derived from seed and state, never from caller input, and should be unique per session. It is seed/fair-price derived and caller price is rejected, but its noise coordinate ignores `sessionId` and the relationship score is caller-supplied.

## What works

- `seededReservationPriceCents` (`src/farmbench/engine/negotiation.ts:92-120`) validates a positive finite fair price (`:101-103`), clamps relationship score to `[0,100]` (`:104`) and derives spread/noise from the catalog profile and seed (`:106-119`). `openNegregationTool` reports caller `fairPriceCents` overrides in `ignoredArgs` (`src/farmbench/tools/registry/advanced-systems.ts:278-317`). [[lat.md/simulation#Determinism]]
- `createNegotiationSession` stores `reservationPriceCents`, `fairPriceCents`, `runSeed` and a bounded relationship score on the persisted session (`:174-223`), so the hidden value is stable once opened.
- `direction = negotiationDirection(subjectKind)` (`:71-76`) flips the spread for buyer-side sessions, so the helper handles both farmer-sells and farmer-buys.

## What is broken or missing for an AI agent

- The seed noise draws `uniform(input.seed,'negotiation',input.openedDay,'reservation',0)` (`:110`) and the opening quote uses `'opening'` at `:138`. `sessionId` is declared in the input (`:94,125`) but never used in the coordinate; `rngPhaseCoordinate` (`src/farmbench/core/rng.ts#rngPhaseCoordinate`) is unused here. Two sessions opened the same day with the same seed/profile/fair price/relationship get the same hidden reservation and opening quote, so opening a second session leaks the first. [[lat.md/simulation#Determinism]]
- `relationshipScore: numberArg(input,'relationshipScore',50)` (`advanced-systems.ts:324`) is caller-asserted. `getReputationScore`/`getCounterpartyReputation` and `counterpartyReputationMultipliers` (`src/farmbench/engine/reputation.ts`) are not consulted here, so a trusted or blacklisted buyer band cannot shape terms. [[lat.md/community-welfare#Counterparty reputation]]

## How to fix

- Fold `sessionId` into the phase coordinate via `rngPhaseCoordinate` in both `seededReservationPriceCents` (`:110`) and `openingCounterQuoteCents` (`:138`); add a seeded regression asserting distinct same-day reservations plus bit-identical replay.
- Derive `relationshipScore` from `getReputationScore(state, counterpartyId)` in `openNegotiationTool.invoke`, report caller overrides in `ignoredArgs`, and publish reputation price/terms multipliers through `get_negotiation_status`.

## Evidence

- `src/farmbench/engine/negotiation.ts:71-76,92-120,123-147,174-223`; `src/farmbench/tools/registry/advanced-systems.ts:278-324`; `src/farmbench/core/rng.ts#rngPhaseCoordinate`; `src/farmbench/engine/reputation.ts`. [[lat.md/community-welfare#Counterparty reputation]]
- Probe availability: `--seed 1` blocked by EIO; reservation derivation is source-verified.
