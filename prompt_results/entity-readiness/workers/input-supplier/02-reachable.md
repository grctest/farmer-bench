# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Availability scales with standing | `inputAvailability` (`src/farmbench/engine/input-market.ts:176`) | source-verified |
| Service fee scales | `placeInputOrder` applies the published service-fee multiplier (`lat.md/community-welfare.md`) | source-verified (documented) |
| Standing credited once | `recordInputSupplierStanding` (`src/farmbench/engine/reputation.ts:390`) keyed by `inputSupplierSettlementKey` | source-verified |

## Trace

- Mutation: inventory, cash, reputation
- Class: source-verified

## Assessment

Pass: the standing loop is priced and once-keyed.
