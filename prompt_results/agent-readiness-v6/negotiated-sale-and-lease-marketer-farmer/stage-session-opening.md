# Stage 1 — Session opening

The agent opens a buyer and a landlord session with a seeded reservation that is hidden from the prompt.

Verdict: **Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `open_negotiation` tool at `src/farmbench/tools/registry/advanced-systems.ts:327-465`. | source-verified |
| Reachable | Profile chosen from catalog; engine fair price required (`advanced-systems.ts:338-384`). | source-verified |
| Executed | `createNegotiationSession` seeds reservation from `seededReservationPriceCents` (`src/farmbench/engine/negotiation.ts:280-336`). | source-verified |
| Hidden | Reservation is persisted on the session but omitted from public output by `publicNegotiationSessions` (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:8-32`). | source-verified |
| Anti-forgery | Caller `fairPriceCents`, `relationshipScore`, `bidSpreadFraction`, `reserve` are ignored and reported (`advanced-systems.ts:411-425`). | source-verified |
| Standing source | Buyer standing from `getBuyerStanding`; landlord from `landlordReputationKey`/`getReputationScore` (`advanced-systems.ts:400-410`). | source-verified |

## Trace

- Tool/schema: `open_negotiation` (`advanced-systems.ts:327`).
- Handler: resolve mark → profile → session id → standing → `createNegotiationSession`.
- Engine mutation: `state.negotiation.sessions` append (`advanced-systems.ts:443-448`).
- Persisted state/invariants: session shape validated in `src/farmbench/engine/state/invariants-advanced-systems.ts:478-479`.
- Observation: public session view with offers and agreed price, reservation redacted.
- Source symbols: `negotiation.ts#createNegotiationSession`, `negotiation.ts#seededReservationPriceCents`.
- Evidence class: source-verified.
