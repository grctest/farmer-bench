# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Rent is state-derived | `derives per-acre cash rent from the catalog parcel and market state` (`src/farmbench/tools/registry/leases.ts:164-178`) | source-verified |
| Standing affects terms | reputation terms multiplier (`reputation.ts`) | source-verified |
| Notice dates persist | `noticeYearIndex` logic (`leases.ts:233-241`) | source-verified |

## Trace

- Tool: lease actions
- Handler: lease registry
- Mutation: lease agreement, cash
- Symbols: lease rent resolver
- Class: source-verified

## Assessment

Pass: a caller cannot set rent.
