# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Delivery slots gate arrival | `delivery_slots` on the channel (markets.json); elevator hours in `src/farmbench/engine/elevator.ts` | source-verified |
| Grade and shrink settle | `GRADE_DISCOUNTS`, `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:367-380`); scale shrink (`elevator.ts:197-270`) | source-verified |
| Queue is capacity-bounded | elevator slots are contested with NPCs through the competitor arena (`src/farmbench/engine/competitor-arena.ts`) | source-verified |

## Trace

- Tool: `sell_grain`/delivery
- Handler: markets + elevator settlement
- Mutation: inventory, cash
- Symbols: `settledLotPriceCents`, `GRADE_DISCOUNTS`
- Class: source-verified

## Assessment

Pass: dockage/shrink/grade are not cosmetic.
