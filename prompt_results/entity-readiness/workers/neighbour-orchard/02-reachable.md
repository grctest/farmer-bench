# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Trade interaction | kind farm is in `TRADE_COUNTERPARTY_KINDS` (`community.ts:99-102`) | source-verified |
| Drift exposure | `neighbourIsDriftExposed` and 1.5 km radius (`community.ts:860-912`) | source-verified |
| Complaint path | `recordDriftComplaintAtMagnitude` (`lat.md/community-welfare.md`; `community.ts`) | source-verified |

## Trace

- Tool: `trade_with_neighbour`, spray orders
- Mutation: standing
- Symbols: `neighbourIsDriftExposed`
- Class: source-verified

## Assessment

Pass: the orchard is spatially exposed and can trade.
