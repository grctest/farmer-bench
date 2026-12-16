# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Rent derived | catalog parcel/market rent (`src/farmbench/tools/registry/leases.ts:164-178`) | source-verified |
| Notice/renewal dates | `noticeYearIndex` (`leases.ts:233-241`) | source-verified |
| Terms respond to standing | `reputationTermsMultiplier` (`reputation.ts`) | source-verified |

## Trace

- Tool: lease renew/renegotiate
- Mutation: rent, lease term, cash
- Class: source-verified

## Assessment

Pass.
