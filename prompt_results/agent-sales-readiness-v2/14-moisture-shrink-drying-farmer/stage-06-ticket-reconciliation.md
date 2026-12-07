# Stage 6 - Ticket reconciliation

Does `buildSettlementTicket` deduct shrink weight and drying cents from the
amount actually paid?

## Trace

`buildSettlementTicket` (`src/farmbench/engine/elevator.ts:916`) is a line-item
calculator:

- `moisture_shrink` line = `-round(shrinkBu * priceCentsPerBu)` (`:927-930`).
- `drying_charge`, `grade_discount`, `mycotoxin_dockage`, `handling_fee`,
  `freight` etc. are each negated lines (`:931-946`).
- `netCents = max(0, gross + certification premium + reputation delta + all deductions)`
  (`:984-1014`).

`elevatorSettlementCents` delegates to it for a ticket input (`:298-313`).
`settlementTicketForLot` (`:1034`) would build it from a lot, but has no caller.

The spot path does **not** use this ticket: it reduces paid bushels for shrink
and subtracts the fee from revenue (`markets.ts:950-954`). Using both at once
would double-count shrink, but no caller does.

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Shrink line | `moisture_shrink` | elevator.ts:927-930 | source-verified |
| Drying line | `drying_charge` | elevator.ts:932 | source-verified |
| Net | sum of lines, floored at 0 | elevator.ts:1004-1014 | source-verified |
| Ticket from lot | no caller | elevator.ts:1034 | source-verified |
| Spot path | separate shrink/fee application | markets.ts:950-954 | source-verified |

## Assessment

The ticket math is correct, but the lot-to-ticket bridge is unreachable (F14-3).
Spot reconciles through its own path, not the ticket.
