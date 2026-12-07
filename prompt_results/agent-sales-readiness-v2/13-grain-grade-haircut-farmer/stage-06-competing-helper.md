# Stage 6 - Competing helper

Prove whether the second grade helper is dead code; record its live-caller chain
or its absence.

## Trace

Two candidates named by the prompt:

- `gradeDiscountFromPriceCents` (`market-sale-paths.ts:385`) - **not dead**.
  Live callers: `settlementTicketForLot` (`elevator.ts:1067`) and the logistics
  quote (`tools/registry/logistics.ts:1839`). Its alias `gradeDiscountCents`
  (`market-sale-paths.ts:394`) is a separate binding from elevator's
  `gradeDiscountCents` (`elevator.ts:348`, which is
  `gradeDiscountTableCents` and returns a *rate*, not cents).
- `settlementTicketForLot` (`elevator.ts:1034`) - **dead**. A full `src/` search
  for `settlementTicketForLot(` returns only its definition. `elevatorSettlementCents`
  calls `buildSettlementTicket` directly (`elevator.ts:305`), not this helper.

## Evidence matrix

| Helper | Callers | Verdict | Source | Evidence |
|---|---|---|---|---|
| `gradeDiscountFromPriceCents` | settlementTicketForLot; logistics.ts:1839 | live | market-sale-paths.ts:385 | source-verified |
| `gradeDiscountCents` (market-sale-paths) | alias of above | live alias | market-sale-paths.ts:394 | source-verified |
| `gradeDiscountCents` (elevator) | `gradeDiscountTableCents` | different semantics | elevator.ts:338-348 | source-verified |
| `settlementTicketForLot` | none | dead | elevator.ts:1034 | source-verified |

## Assessment

The two helpers do not disagree numerically, but the shared alias name means two
different functions, and one published ticket builder has no caller. Both are
recorded in findings (F13-1, F13-3).
