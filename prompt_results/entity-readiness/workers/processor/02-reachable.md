# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Payout uses the shared resolver | `marketsToolEntries` prices `send_to_processing` with the same resolver as other buyers (`lat.md/community-welfare.md`; `src/farmbench/tools/registry/markets.ts`) | source-verified (documented) |
| Standing moves payout | buyer standing multipliers (`src/farmbench/engine/buyer-standing.ts`) | source-verified |

## Trace

- Mutation: inventory -> finished goods, cash
- Class: source-verified

## Assessment

Pass.
