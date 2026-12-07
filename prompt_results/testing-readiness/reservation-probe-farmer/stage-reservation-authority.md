# Stage: engine-seeded reservation

`seededReservationPriceCents` must derive from state and catalog, never the
caller. Docs: `lat.md/enterprise-economics.md#Options and negotiation`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `open_negotiation` (`src/farmbench/tools/registry/advanced-systems.ts:327`) |
| Reachable | pass | negotiation domain entries |
| Executed | pass | `createNegotiationSession` calls `seededReservationPriceCents` (`src/farmbench/engine/negotiation.ts:305`) |
| Effective | pass | caller `fairPriceCents`/`relationshipScore`/`reserve` ignored and echoed (`advanced-systems.ts:411-425`) |
| Observable/recoverable | pass | `ignoredArgs` names each rejected key |
| Settled/durable | pass | reservation persisted on the session (`negotiation.ts:328`) |
| Repeatable/economical | pass | same seed/session/day → same reservation (`uniform` on `negotiation` stream) |

## Per-stage trace

- Fair price base: market mark, persisted lot value or catalog base
  (`advanced-systems.ts:356-384`), never the caller number.
- Relationship: `getBuyerStanding` / `getReputationScore` (`:408-410`).
- Reservation: `fairPrice * (1 + effectiveSpread + noise)` where noise is a
  seeded draw (`negotiation.ts:198-216`).
- Direction: `negotiationDirection` (output sells, else buys) flips the spread
  sign (`:211-212`).
- Invariant validation: `invariants-advanced-systems.ts:476` checks the
  persisted reservation is a non-negative integer.

## Evidence class

source-verified. Runtime "not re-probed".
