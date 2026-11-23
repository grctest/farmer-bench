# Stage 2 — Reservation

The hidden walk-away price must come from the run seed and simulation state, never from a caller, and must stay hidden after the session opens. That is substantially true: `createNegotiationSession` derives the reservation through `seededReservationPriceCents` and persists it on the session, while reads omit it. Two weaknesses remain — the seeded noise is keyed to the opening day rather than the session id, and one of its inputs (`relationshipScore`) is caller-supplied rather than state-derived.

## What works

- `createNegotiationSession` validates `openedYearIndex`/`openedDay`, calls `seededReservationPriceCents` with the run seed (`seed: input.seed`, supplied as `context?.seed ?? 'farmbench'` at `advanced-systems.ts:323`), and persists the result as `reservationPriceCents` alongside `fairPriceCents` and `runSeed` (`src/farmbench/engine/negotiation.ts:174-226`, specifically `:199-207,214-222`). [[lat.md/enterprise-economics#Options and negotiation]]
- `seededReservationPriceCents` derives its base from the engine fair price, adjusts for direction (`farmer_buys` vs `farmer_sells`) and bounded relationship factor, and adds a seeded draw from the dedicated `negotiation` stream (`negotiation.ts:92-120`; stream isolation in [[lat.md/simulation#Determinism]]). It rejects non-finite/non-positive fair prices (`:101-103`).
- Once persisted, later caller fair-price values cannot move the reservation: `submitNegotiationOffer` prefers `session.reservationPriceCents` and only recomputes from the seed when it is absent (`negotiation.ts:290-300`). The CH-12 regression shows a caller `fairPriceCents: 100_000` being ignored and an out-of-band accepted price rejected (`tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:47-65,76-108`).
- The reservation never appears in tool data: `publicNegotiationSessions` has no `reservationPriceCents` field (`advanced-systems.ts:76-96`), and both open and offer results pass sessions through that projection (`:349-355,436-442`). [[lat.md/validity-evidence#Capabilities and disclosure]]

## What is broken or missing for an AI agent

- **`sessionId` is unused in the reservation draw.** `NegotiationOpenInput`/the helper input declare `sessionId` (`negotiation.ts:14-24,92-100`), but the draw is `uniform(input.seed, 'negotiation', input.openedDay, 'reservation', 0)` (`:109-113`) — day, a constant phase string and index 0. Two sessions opened on the same day with the same seed, profile, fair price and relationship score therefore receive the *same* hidden reservation and the same opening quote (`openingCounterQuoteCents` at `:137-140` has the same issue). The purpose-built `rngPhaseCoordinate(seed, phase, entityType, entityId)` helper (`src/farmbench/core/rng.ts:108-121`) exists but is not used here.
- **`relationshipScore` is caller input.** `open_negotiation` takes it straight from `numberArg(input, 'relationshipScore', 50)` (`advanced-systems.ts:333`), and it multiplies the reservation spread (`negotiation.ts:104-108`). A caller who omits it still gets 50, but a caller who names a value can widen or narrow the hidden band by up to ±25% of the profile spread without touching the catalog.
- **The fair-price fallback is caller-touched.** If the subject has no market mark, `fairPriceCents` falls back to the caller value capped at `1_000_000` cents (`advanced-systems.ts:298-303,64-65`), and the reservation is derived from it. For any marked crop this path is inert, but for an unmarked product the "never from caller input" promise is only bounded, not absolute.

## How to fix

- Include session identity in the draw: replace the phase argument at `negotiation.ts:109-113` and `:137-140` with `rngPhaseCoordinate(openedYearIndex, 'reservation', 'negotiation', input.sessionId)` (import from `src/farmbench/core/rng.ts:108-121`), and add a seeded regression asserting that two sessions opened on the same day get different reservations/opening quotes while a replay of the same seed+session is identical.
- At `advanced-systems.ts:333`, resolve `relationshipScore` from `getReputationScore(state, counterpartyId)` for known counterparties and list a caller override in `ignoredArgs` (mirroring the `fairPriceCents` handling at `:314-317`).
- When no engine mark exists, refuse to open an output negotiation (or derive fair price from `lot.valueCents / lot.quantity` as settlement already does at `:512-515`) instead of accepting a caller fallback.

## Evidence

Source-verified: `negotiation.ts:14-24,52-69,92-120,123-147,174-226,290-300`; `advanced-systems.ts:64-65,287-317,323,333,349-355,436-442`; `rng.ts:97-121`; `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:47-108`; `tests/unit/engine/negotiation-options-marketing.test.ts:123`. [[lat.md/enterprise-economics#Options and negotiation]] [[lat.md/simulation#Determinism]]. Probe note: no runtime negotiation session was opened by the single `--seed 1` noop probe (folder README).
