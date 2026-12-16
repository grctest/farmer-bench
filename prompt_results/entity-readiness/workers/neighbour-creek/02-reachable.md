# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Setback gate | `waterSetbackGate` (`community.ts:916`) | source-verified |
| Buffer distance in spray planning | field water distance used when no neighbour (`src/farmbench/tools/work-order-planning.ts`; `lat.md/scheduler.md`) | source-verified (documented) |
| No trade channel | `TRADE_COUNTERPARTY_KINDS` is farm/beekeeper only (`community.ts:99-102`) | source-verified |

## Trace

- Tool: spray work order
- Mutation: application legality
- Symbols: `waterSetbackGate`
- Class: source-verified

## Assessment

Pass: the creek is a spatial constraint, not a trading partner.
